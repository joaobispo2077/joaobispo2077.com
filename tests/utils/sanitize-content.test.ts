import { sanitizeContent } from '@src/utils/sanitizeContent';

it('retains portfolio formatting, links, media and inert code', () => {
  const html = sanitizeContent(
    '<div class="half-image"><img src="/photo.webp" alt="City"></div><a href="#source" class="reference-link">Source</a><pre><code class="language-ts">&lt;example&gt;</code></pre>',
  );
  const page = new DOMParser().parseFromString(html, 'text/html');
  expect(page.querySelector('.half-image img')?.getAttribute('alt')).toBe(
    'City',
  );
  expect(page.querySelector('.reference-link')?.getAttribute('href')).toBe(
    '#source',
  );
  expect(page.querySelector('pre .language-ts')?.textContent).toBe('<example>');
});

it('discards active markup and unsupported attributes before server rendering', () => {
  const clean = sanitizeContent(
    '<p onclick="ignored">Read</p><script type="text/plain">ignored</script><iframe title="unused"></iframe><a href="javascript:void(0)">No URL</a>',
  );
  expect(clean).toBe('<p>Read</p><a>No URL</a>');
});
