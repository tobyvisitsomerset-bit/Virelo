import PDFDocument from 'pdfkit';
import type { Response } from 'express';

type InvoiceItem = { description: string; quantity: string; unitPriceCents: number; vatRate: string };
type Invoice = {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string | null;
  reference: string | null;
  poNumber: string | null;
  status: string;
  paymentTerms: string | null;
  notes: string | null;
  subtotalCents: number;
  vatCents: number;
  totalCents: number;
  amountPaidCents: number;
  amountDueCents: number;
  items: InvoiceItem[];
};
type Contact = { businessName: string; contactName: string | null; email: string | null; address: string | null };
type CrmSettings = {
  orgName: string | null;
  invoiceAddress: string | null;
  invoiceEmail: string | null;
  vatNumber: string | null;
  bankDetails: string | null;
  companyRegistrationNumber: string | null;
};

const MARGIN = 50;
const PAGE_WIDTH = 595.28; // A4 points

function gbp(cents: number): string {
  return `£${(cents / 100).toFixed(2)}`;
}

function footerLine(doc: PDFKit.PDFDocument, settings: CrmSettings) {
  if (!settings.companyRegistrationNumber) return;
  doc
    .fontSize(8)
    .fillColor('#888888')
    .text(`${settings.orgName ?? ''} — Company registration number ${settings.companyRegistrationNumber}`, MARGIN, 780, {
      width: PAGE_WIDTH - MARGIN * 2,
      align: 'center',
    });
}

// All-caps short lines in bank_details are treated as sub-headings (bolded),
// everything else as plain detail lines — same convention the Toolkit used
// so existing free-text bank_details values render the same way.
function renderPaymentInstructions(doc: PDFKit.PDFDocument, bankDetails: string, x: number, y: number, width: number) {
  doc.fontSize(9).fillColor('#111111').text('PAYMENT INSTRUCTIONS', x, y, { width });
  let cursorY = y + 14;
  for (const line of bankDetails.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const isHeading = trimmed === trimmed.toUpperCase() && trimmed.length < 40;
    doc
      .fontSize(9)
      .font(isHeading ? 'Helvetica-Bold' : 'Helvetica')
      .fillColor('#333333')
      .text(trimmed, x, cursorY, { width });
    cursorY += 13;
  }
  doc.font('Helvetica');
  return cursorY;
}

function renderInvoicePage(doc: PDFKit.PDFDocument, invoice: Invoice, contact: Contact, settings: CrmSettings) {
  const contentWidth = PAGE_WIDTH - MARGIN * 2;

  // Org block, top-left
  doc.fontSize(16).font('Helvetica-Bold').fillColor('#111111').text(settings.orgName ?? 'Your business', MARGIN, MARGIN);
  doc.fontSize(9).font('Helvetica').fillColor('#555555');
  let orgY = MARGIN + 22;
  if (settings.invoiceAddress) {
    doc.text(settings.invoiceAddress, MARGIN, orgY, { width: 260 });
    orgY += settings.invoiceAddress.split('\n').length * 12 + 2;
  }
  if (settings.vatNumber) {
    doc.text(`VAT number: ${settings.vatNumber}`, MARGIN, orgY);
    orgY += 12;
  }
  if (settings.invoiceEmail) doc.text(settings.invoiceEmail, MARGIN, orgY);

  // Invoice meta, top-right
  const metaX = MARGIN + 300;
  doc.fontSize(18).font('Helvetica-Bold').fillColor('#111111').text('INVOICE', metaX, MARGIN, { width: contentWidth - 300, align: 'right' });
  doc.fontSize(9).font('Helvetica').fillColor('#555555');
  const metaLines = [
    `Invoice #: ${invoice.invoiceNumber}`,
    `Date: ${invoice.invoiceDate}`,
    invoice.dueDate ? `Due date: ${invoice.dueDate}` : null,
    invoice.reference ? `Reference: ${invoice.reference}` : null,
    invoice.poNumber ? `PO number: ${invoice.poNumber}` : null,
    `Status: ${invoice.status.toUpperCase()}`,
  ].filter(Boolean) as string[];
  let metaY = MARGIN + 26;
  for (const line of metaLines) {
    doc.text(line, metaX, metaY, { width: contentWidth - 300, align: 'right' });
    metaY += 13;
  }

  // Bill to
  let y = MARGIN + 110;
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#111111').text('BILL TO', MARGIN, y);
  y += 14;
  doc.fontSize(10).font('Helvetica').fillColor('#333333');
  doc.text(contact.businessName, MARGIN, y);
  y += 13;
  if (contact.contactName) {
    doc.text(contact.contactName, MARGIN, y);
    y += 13;
  }
  if (contact.email) {
    doc.text(contact.email, MARGIN, y);
    y += 13;
  }
  if (contact.address) {
    doc.text(contact.address, MARGIN, y, { width: 260 });
    y += contact.address.split('\n').length * 12;
  }

  // Line items table
  y += 16;
  const colDescription = MARGIN;
  const colQty = MARGIN + 260;
  const colUnitPrice = MARGIN + 320;
  const colVat = MARGIN + 400;
  const colTotal = MARGIN + 450;

  doc
    .fontSize(9)
    .font('Helvetica-Bold')
    .fillColor('#111111')
    .text('Description', colDescription, y)
    .text('Qty', colQty, y)
    .text('Unit price', colUnitPrice, y)
    .text('VAT %', colVat, y)
    .text('Line total', colTotal, y, { width: PAGE_WIDTH - MARGIN - colTotal, align: 'right' });
  y += 14;
  doc.moveTo(MARGIN, y).lineTo(PAGE_WIDTH - MARGIN, y).strokeColor('#dddddd').stroke();
  y += 8;

  doc.font('Helvetica').fillColor('#333333');
  for (const item of invoice.items) {
    const quantity = Number(item.quantity);
    const lineTotal = Math.round(quantity * item.unitPriceCents * (1 + Number(item.vatRate) / 100));
    doc
      .fontSize(9)
      .text(item.description, colDescription, y, { width: colQty - colDescription - 8 })
      .text(item.quantity, colQty, y)
      .text(gbp(item.unitPriceCents), colUnitPrice, y)
      .text(`${item.vatRate}%`, colVat, y)
      .text(gbp(lineTotal), colTotal, y, { width: PAGE_WIDTH - MARGIN - colTotal, align: 'right' });
    y += 18;
  }

  y += 8;
  doc.moveTo(MARGIN, y).lineTo(PAGE_WIDTH - MARGIN, y).strokeColor('#dddddd').stroke();
  y += 10;

  // Totals block, right-aligned
  const totalsX = MARGIN + 350;
  const totalsWidth = PAGE_WIDTH - MARGIN - totalsX;
  doc.fontSize(9).font('Helvetica').fillColor('#555555');
  doc.text('Subtotal', totalsX, y, { width: totalsWidth - 80 }).text(gbp(invoice.subtotalCents), totalsX + totalsWidth - 80, y, { width: 80, align: 'right' });
  y += 14;
  doc.text('VAT', totalsX, y, { width: totalsWidth - 80 }).text(gbp(invoice.vatCents), totalsX + totalsWidth - 80, y, { width: 80, align: 'right' });
  y += 14;
  doc
    .font('Helvetica-Bold')
    .fillColor('#111111')
    .text('TOTAL', totalsX, y, { width: totalsWidth - 80 })
    .text(gbp(invoice.totalCents), totalsX + totalsWidth - 80, y, { width: 80, align: 'right' });
  y += 16;

  if (invoice.amountPaidCents > 0) {
    doc
      .font('Helvetica')
      .fillColor('#555555')
      .text('Less amount paid', totalsX, y, { width: totalsWidth - 80 })
      .text(`-${gbp(invoice.amountPaidCents)}`, totalsX + totalsWidth - 80, y, { width: 80, align: 'right' });
    y += 14;
    doc
      .font('Helvetica-Bold')
      .fillColor('#111111')
      .text('AMOUNT DUE', totalsX, y, { width: totalsWidth - 80 })
      .text(gbp(invoice.amountDueCents), totalsX + totalsWidth - 80, y, { width: 80, align: 'right' });
    y += 16;
  }

  y += 14;
  if (invoice.paymentTerms) {
    doc.fontSize(9).font('Helvetica').fillColor('#555555').text(`Payment terms: ${invoice.paymentTerms}`, MARGIN, y);
    y += 16;
  }

  if (settings.bankDetails) {
    y = renderPaymentInstructions(doc, settings.bankDetails, MARGIN, y, contentWidth);
    y += 10;
  }

  if (invoice.notes) {
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#111111').text('Notes', MARGIN, y);
    y += 12;
    doc.font('Helvetica').fillColor('#555555').text(invoice.notes, MARGIN, y, { width: contentWidth });
  }

  footerLine(doc, settings);
}

function renderRemittanceSlip(doc: PDFKit.PDFDocument, invoice: Invoice, contact: Contact, settings: CrmSettings) {
  doc.addPage();
  const contentWidth = PAGE_WIDTH - MARGIN * 2;

  doc
    .rect(MARGIN, MARGIN, contentWidth, 240)
    .dash(4, { space: 4 })
    .strokeColor('#999999')
    .stroke()
    .undash();

  doc.fontSize(14).font('Helvetica-Bold').fillColor('#111111').text('PAYMENT ADVICE', MARGIN + 20, MARGIN + 20);

  let y = MARGIN + 50;
  const rows: [string, string][] = [
    ['Customer', contact.businessName],
    ['Invoice number', invoice.invoiceNumber],
    ['Amount due', gbp(invoice.amountDueCents)],
    ['Due date', invoice.dueDate ?? '—'],
  ];
  for (const [label, value] of rows) {
    doc.fontSize(10).font('Helvetica').fillColor('#555555').text(label, MARGIN + 20, y);
    doc.font('Helvetica-Bold').fillColor('#111111').text(value, MARGIN + 180, y);
    y += 22;
  }

  y += 20;
  doc.fontSize(10).font('Helvetica').fillColor('#555555').text('Amount enclosed: £_______________', MARGIN + 20, y);
}

export function streamInvoicePdf(invoice: Invoice, contact: Contact, settings: CrmSettings, res: Response) {
  const doc = new PDFDocument({ size: 'A4', margin: 0 });
  doc.pipe(res);
  renderInvoicePage(doc, invoice, contact, settings);
  renderRemittanceSlip(doc, invoice, contact, settings);
  doc.end();
}
