// Ported from the Toolkit's markdown-to-HTML renderer (originally inline in
// RedTeam.jsx, later extracted into its own shared file there once a
// second page needed it) — handles headings, bullet lists, pipe-syntax
// tables, bold/code inline, and horizontal rules. No external markdown
// library, deliberately, matching the source. Colors adapted to Virelo's
// ink-*/brand-* Tailwind palette.

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="rounded bg-ink-100 px-1 py-0.5 text-[13px]">$1</code>');
}

export function renderMarkdown(md: string): string {
  const lines = md.split('\n');
  let html = '';
  let i = 0;
  let inList = false;
  const closeList = () => {
    if (inList) {
      html += '</ul>';
      inList = false;
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*\|.+\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      closeList();
      const headerCells = line.trim().slice(1, -1).split('|').map((c) => c.trim());
      html +=
        '<table class="w-full border-collapse text-sm my-3"><thead><tr>' +
        headerCells.map((c) => `<th class="border border-ink-200 bg-ink-50 px-2 py-1.5 text-left">${inline(c)}</th>`).join('') +
        '</tr></thead><tbody>';
      i += 2;
      while (i < lines.length && /^\s*\|.+\|\s*$/.test(lines[i])) {
        const cells = lines[i].trim().slice(1, -1).split('|').map((c) => c.trim());
        html += '<tr>' + cells.map((c) => `<td class="border border-ink-200 px-2 py-1.5 align-top">${inline(c)}</td>`).join('') + '</tr>';
        i++;
      }
      html += '</tbody></table>';
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      closeList();
      const level = line.match(/^#{1,3}/)![0].length;
      const text = line.replace(/^#{1,3}\s+/, '');
      const sizeClass = level === 1 ? 'text-xl' : level === 2 ? 'text-lg' : 'text-base';
      html += `<h${level} class="mt-6 border-b border-ink-100 pb-1 font-semibold text-brand-600 ${sizeClass}">${inline(text)}</h${level}>`;
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      if (!inList) {
        html += '<ul class="list-disc space-y-1 pl-5">';
        inList = true;
      }
      html += `<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`;
      i++;
      continue;
    }

    if (/^-{3,}\s*$/.test(line)) {
      closeList();
      html += '<hr class="my-4 border-ink-100">';
      i++;
      continue;
    }
    if (line.trim() === '') {
      closeList();
      i++;
      continue;
    }

    closeList();
    html += `<p class="my-2">${inline(line)}</p>`;
    i++;
  }
  closeList();
  return html;
}
