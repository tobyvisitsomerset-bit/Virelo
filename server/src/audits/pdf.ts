import PDFDocument from 'pdfkit';
import type { Response } from 'express';

type Issue = { issueType: string; category: string; severity: string; pageUrl: string | null; description: string; recommendedFix: string | null };
type BrokenLink = { sourcePageUrl: string; brokenUrl: string; statusCode: number | null; linkType: string };
type Audit = {
  websiteUrl: string;
  label: string | null;
  overallScore: number | null;
  technicalScore: number | null;
  metadataScore: number | null;
  contentScore: number | null;
  accessibilityScore: number | null;
  linkHealthScore: number | null;
  pagesCrawled: number;
  criticalIssueCount: number;
  warningIssueCount: number;
  brokenLinkCount: number;
  createdAt: Date;
  auditedByName: string | null;
  issues: Issue[];
  brokenLinks: BrokenLink[];
};

const MARGIN = 50;
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

const SEVERITY_COLOR: Record<string, string> = { critical: '#dc2626', warning: '#d97706', minor: '#6b7280' };

function ensureSpace(doc: PDFKit.PDFDocument, y: number, needed: number): number {
  if (y + needed > PAGE_HEIGHT - MARGIN) {
    doc.addPage();
    return MARGIN;
  }
  return y;
}

function scoreColor(score: number | null): string {
  if (score === null) return '#6b7280';
  if (score >= 70) return '#059669';
  if (score >= 50) return '#d97706';
  return '#dc2626';
}

export function streamAuditPdf(audit: Audit, res: Response) {
  const doc = new PDFDocument({ size: 'A4', margin: 0 });
  doc.pipe(res);
  const contentWidth = PAGE_WIDTH - MARGIN * 2;

  // Header
  doc.fontSize(18).font('Helvetica-Bold').fillColor('#111111').text('Website Audit Report', MARGIN, MARGIN);
  doc.fontSize(10).font('Helvetica').fillColor('#555555').text(audit.label ? `${audit.label} — ${audit.websiteUrl}` : audit.websiteUrl, MARGIN, MARGIN + 24, { width: contentWidth });
  doc
    .fontSize(9)
    .fillColor('#888888')
    .text(
      `Run ${audit.createdAt.toLocaleDateString('en-GB')}${audit.auditedByName ? ` · Audited by ${audit.auditedByName}` : ''} · ${audit.pagesCrawled} pages crawled`,
      MARGIN,
      MARGIN + 40
    );

  // Score summary
  let y = MARGIN + 70;
  doc.fontSize(36).font('Helvetica-Bold').fillColor(scoreColor(audit.overallScore)).text(String(audit.overallScore ?? '—'), MARGIN, y);
  doc.fontSize(10).font('Helvetica').fillColor('#555555').text('/ 100 overall score', MARGIN + 70, y + 18);

  const categories: [string, number | null][] = [
    ['Technical', audit.technicalScore],
    ['Metadata', audit.metadataScore],
    ['Content', audit.contentScore],
    ['Accessibility', audit.accessibilityScore],
    ['Link health', audit.linkHealthScore],
  ];
  const colWidth = contentWidth / categories.length;
  const categoryY = y + 55;
  categories.forEach(([label, score], i) => {
    const x = MARGIN + i * colWidth;
    doc.fontSize(16).font('Helvetica-Bold').fillColor(scoreColor(score)).text(String(score ?? '—'), x, categoryY, { width: colWidth, align: 'center' });
    doc.fontSize(8).font('Helvetica').fillColor('#666666').text(label, x, categoryY + 20, { width: colWidth, align: 'center' });
  });

  y = categoryY + 45;
  doc
    .fontSize(9)
    .fillColor('#555555')
    .text(`${audit.criticalIssueCount} critical · ${audit.warningIssueCount} warning issues · ${audit.brokenLinkCount} broken links`, MARGIN, y);
  y += 24;

  // Issues, grouped by severity
  const bySeverity = { critical: audit.issues.filter((i) => i.severity === 'critical'), warning: audit.issues.filter((i) => i.severity === 'warning'), minor: audit.issues.filter((i) => i.severity === 'minor') };

  for (const [severity, list] of Object.entries(bySeverity)) {
    if (list.length === 0) continue;
    y = ensureSpace(doc, y, 24);
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor(SEVERITY_COLOR[severity] ?? '#111111')
      .text(`${severity.charAt(0).toUpperCase()}${severity.slice(1)} (${list.length})`, MARGIN, y);
    y += 18;

    for (const issue of list) {
      y = ensureSpace(doc, y, 40);
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#111111').text(issue.description, MARGIN, y, { width: contentWidth });
      y += 13;
      if (issue.pageUrl) {
        doc.fontSize(8).font('Helvetica').fillColor('#888888').text(issue.pageUrl, MARGIN, y, { width: contentWidth });
        y += 11;
      }
      if (issue.recommendedFix) {
        doc.fontSize(8).font('Helvetica').fillColor('#555555').text(`Fix: ${issue.recommendedFix}`, MARGIN, y, { width: contentWidth });
        y += 11;
      }
      y += 8;
    }
  }

  // Broken links
  if (audit.brokenLinks.length > 0) {
    y = ensureSpace(doc, y, 24);
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#111111').text(`Broken links (${audit.brokenLinks.length})`, MARGIN, y);
    y += 18;
    for (const link of audit.brokenLinks) {
      y = ensureSpace(doc, y, 24);
      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#555555')
        .text(`${link.brokenUrl} — ${link.statusCode ?? 'unreachable'} (${link.linkType}, found on ${link.sourcePageUrl})`, MARGIN, y, { width: contentWidth });
      y += 14;
    }
  }

  doc.end();
}
