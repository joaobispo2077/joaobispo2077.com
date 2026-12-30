import sanitizeHtml from 'sanitize-html';

// Only CMS content reaches this boundary. Highlighting runs afterwards on escaped source.
export function sanitizeContent(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      'img',
      'del',
      'ins',
      'details',
      'summary',
    ],
    allowedAttributes: {
      '*': ['lang', 'dir', 'aria-label'],
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'title', 'loading'],
      pre: ['class', 'data-filename'],
      code: ['class', 'data-filename'],
      div: ['class'],
      th: ['scope', 'rowspan', 'colspan', 'align'],
      td: ['rowspan', 'colspan', 'align'],
      ...Object.fromEntries(
        ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'].map((tag) => [tag, ['id']]),
      ),
    },
    allowedClasses: {
      a: ['reference-link'],
      code: ['language-*', 'lang-*'],
      pre: ['language-*', 'lang-*'],
      div: [
        'centralize',
        'half-block',
        'half-image',
        'vertical-block',
        'markdown-table-wrapper',
      ],
    },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https', 'http'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs:
          attribs.target === '_blank'
            ? { ...attribs, rel: 'noopener noreferrer' }
            : attribs,
      }),
    },
  });
}
