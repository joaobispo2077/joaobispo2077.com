// Preserve inline formatting. A literal pipe must be escaped even inside a GFM code span.
function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE)
    return (node.textContent ?? '').replace(/([\\*_[\]`])/g, '\\$1');
  if (!(node instanceof HTMLElement)) return '';
  if (node.tagName === 'BR') return '<br>';
  if (node.tagName === 'CODE') {
    const content = node.textContent ?? '';
    const ticks = '`'.repeat(
      1 + Math.max(0, ...(content.match(/`+/g) ?? []).map((s) => s.length)),
    );
    const space = /^`|`$/.test(content) ? ' ' : '';
    return ticks + space + content + space + ticks;
  }
  const value = Array.from(node.childNodes, inline).join('');
  switch (node.tagName) {
    case 'STRONG':
    case 'B':
      return '**' + value + '**';
    case 'EM':
    case 'I':
      return '*' + value + '*';
    case 'A':
      return '[' + value + '](' + node.getAttribute('href') + ')';
    case 'P':
      return value + (node.nextElementSibling ? '<br>' : '');
    default:
      return value;
  }
}

export function tableMarkdown(table: HTMLTableElement): string {
  const rows = Array.from(table.rows, (row) =>
    Array.from(row.cells, (cell) =>
      inline(cell)
        .trim()
        .replace(/[\r\n]+/g, ' ')
        .replace(/\|/g, '\\|'),
    ),
  );
  if (!rows.length) return '';
  const width = Math.max(...rows.map((r) => r.length));
  rows.splice(1, 0, Array(width).fill('---'));
  return rows
    .map(
      (row) =>
        '| ' +
        Array.from({ length: width }, (_, i) => row[i] ?? '').join(' | ') +
        ' |',
    )
    .join('\n');
}
