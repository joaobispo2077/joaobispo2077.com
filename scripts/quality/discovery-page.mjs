import { JSDOM, VirtualConsole } from 'jsdom';

const exclusions = /\b(?:noindex|none)\b/i;

export function blocksIndexing(value) {
  return exclusions.test(value ?? '');
}

export async function requestPage(baseUrl, route, headers = {}) {
  const response = await fetch(new URL(route, baseUrl), {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
  });
  return { response, body: await response.text() };
}

export function readHtml(body) {
  return new JSDOM(body, { virtualConsole: new VirtualConsole() });
}

// Legacy articles can open with an empty paragraph or an image. Text in
// navigation or page metadata must not count as the article body.
export function hasArticleText(document) {
  return Array.from(document.querySelectorAll('main article p')).some(
    (paragraph) => paragraph.textContent.trim().length > 0,
  );
}

export function checkPage({
  response,
  body,
  route,
  canonical,
  language,
  alternates,
  guide,
}) {
  const results = [];
  const add = (id, passed, message) =>
    results.push({ id, route, passed: Boolean(passed), message });
  add(
    'http-status',
    response.status === 200,
    'Expected HTTP 200, received ' + response.status,
  );
  if (response.status !== 200) return results;

  const dom = readHtml(body);
  try {
    const { document } = dom.window;
    const links = (relation) =>
      Array.from(
        document.querySelectorAll('head link[rel="' + relation + '"]'),
      );
    const tag = (attribute, value) =>
      document
        .querySelector('head meta[' + attribute + '="' + value + '"]')
        ?.getAttribute('content') ?? '';
    const canonicalLinks = links('canonical');
    const actualCanonical = canonicalLinks[0]?.getAttribute('href') ?? '';
    const main = document.querySelector('main');
    const headline = main?.querySelector('h1');
    const schemaScripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]'),
    );
    const schemas = schemaScripts.map((script) => {
      try {
        return JSON.parse(script.textContent ?? '');
      } catch {
        return null;
      }
    });
    const schema = schemas.find((item) => item?.url === canonical);
    const indexingRules = Array.from(
      document.querySelectorAll(
        'head meta[name="robots" i], head meta[name="googlebot" i]',
      ),
    );

    add(
      'indexing-policy',
      !blocksIndexing(response.headers.get('x-robots-tag')) &&
        indexingRules.every(
          (rule) => !blocksIndexing(rule.getAttribute('content')),
        ),
      'Expected an index-eligible response',
    );
    add(
      'canonical',
      canonicalLinks.length === 1 && actualCanonical === canonical,
      'Expected ' +
        canonical +
        ', received ' +
        (actualCanonical || 'no canonical'),
    );
    add(
      'document-language',
      document.documentElement.lang.toLowerCase() === language.toLowerCase(),
      'Expected document language ' +
        language +
        ', received ' +
        document.documentElement.lang,
    );
    add(
      'metadata',
      document.title.trim() && tag('name', 'description').trim(),
      'Expected title and description',
    );
    add(
      'social-url',
      tag('property', 'og:url') === canonical &&
        tag('name', 'twitter:url') === canonical,
      'Expected canonical URLs in Open Graph and Twitter metadata',
    );
    add(
      'structured-data',
      schemas.every(Boolean) && schema?.inLanguage === language,
      'Expected parseable structured data with the canonical URL and locale',
    );

    const alternateLinks = links('alternate').filter((link) =>
      ['en-us', 'pt-br'].includes(link.getAttribute('hreflang')?.toLowerCase()),
    );
    const actualAlternates = Object.fromEntries(
      alternateLinks.map((link) => [
        link.getAttribute('hreflang')?.toLowerCase(),
        link.getAttribute('href'),
      ]),
    );
    add(
      'locale-alternates',
      alternateLinks.length === Object.keys(alternates).length &&
        Object.entries(alternates).every(
          ([lang, url]) => actualAlternates[lang] === url,
        ),
      'Expected alternate links for the published locale equivalents',
    );
    add(
      'rendered-content',
      headline?.textContent?.trim() && main?.textContent?.trim(),
      'Expected a visible page heading and article or page content in the initial HTML',
    );

    if (/\/blog\/posts\/[^/]+$/.test(route)) {
      add(
        'article-content',
        schema?.['@type'] === 'BlogPosting' &&
          schema?.author?.name &&
          Number.isFinite(Date.parse(schema.datePublished)) &&
          tag('property', 'article:published_time') === schema.datePublished &&
          schema.headline === headline?.textContent?.trim() &&
          hasArticleText(document),
        'Expected article text, title, author and publication date in the initial HTML',
      );
      if (guide) {
        add(
          'article-fragment-and-citation',
          Array.from(main?.querySelectorAll('h2[id], h3[id]') ?? []).some(
            (heading) =>
              heading.textContent?.trim() === guide.heading && heading.id,
          ) &&
            Array.from(main?.querySelectorAll('a[href]') ?? []).some(
              (link) => link.getAttribute('href') === guide.citation,
            ),
          'Expected the fixture article heading, anchor and source link in the initial HTML',
        );
      }
    }
    return results;
  } finally {
    dom.window.close();
  }
}
