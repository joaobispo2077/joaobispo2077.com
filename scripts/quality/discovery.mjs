import { readFileSync } from 'node:fs';

import { JSDOM } from 'jsdom';
import {
  blocksIndexing,
  checkPage,
  readHtml,
  requestPage,
} from './discovery-page.mjs';

const site = JSON.parse(
  readFileSync(new URL('../../site-discovery.json', import.meta.url), 'utf8'),
);
const fixtures = JSON.parse(
  readFileSync(new URL('./fixture-data.json', import.meta.url), 'utf8'),
);
const xmlNamespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';

const localizedPath = (path, locale) =>
  locale === site.defaultLocale
    ? path
    : '/' + locale + (path === '/' ? '' : path);

const routeLanguage = (route) =>
  route === '/pt-br' || route.startsWith('/pt-br/')
    ? ['pt-br', 'pt-BR']
    : ['en-us', 'en-US'];

const canonicalUrl = (route) => new URL(route, site.productionOrigin).href;

function append(checks, id, route, passed, message) {
  checks.push({ id, route, passed: Boolean(passed), message });
}

function alternatives(route, inventory) {
  const [locale] = routeLanguage(route);
  const path = locale === 'pt-br' ? route.slice('/pt-br'.length) || '/' : route;
  const choices = site.locales
    .map((language) => [language, canonicalUrl(localizedPath(path, language))])
    .filter(([, url]) => inventory.has(url));
  return choices.length > 1 ? Object.fromEntries(choices) : {};
}

function robotsGroups(robots) {
  const groups = [];
  let group;
  for (const line of robots.split(/\r?\n/)) {
    const match = line.replace(/#.*$/, '').match(/^\s*([^:]+):\s*(.*?)\s*$/);
    if (!match) continue;
    const key = match[1].trim().toLowerCase();
    const value = match[2];
    if (key === 'user-agent') {
      if (!group || group.rules.length) {
        group = { agents: [], rules: [] };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
    } else if (group && (key === 'allow' || key === 'disallow')) {
      group.rules.push({ key, value });
    }
  }
  return groups;
}

function crawlAllowed(groups, route) {
  const specific = groups.filter((group) => group.agents.includes('googlebot'));
  const applicable = specific.length
    ? specific
    : groups.filter((group) => group.agents.includes('*'));
  const matches = applicable
    .flatMap((group) => group.rules)
    .filter(({ value }) => {
      if (!value) return false;
      const anchored = value.endsWith('$');
      const pattern = (anchored ? value.slice(0, -1) : value)
        .split('*')
        .map((part) => part.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&'))
        .join('.*');
      return new RegExp('^' + pattern + (anchored ? '$' : '')).test(route);
    });
  matches.sort(
    (a, b) =>
      b.value.length - a.value.length ||
      Number(b.key === 'allow') - Number(a.key === 'allow'),
  );
  return matches[0]?.key !== 'disallow';
}

function readSitemap(body) {
  const dom = new JSDOM(body, { contentType: 'text/xml' });
  try {
    const root = dom.window.document.documentElement;
    if (root.localName !== 'urlset' || root.namespaceURI !== xmlNamespace) {
      throw new Error('Expected a sitemap urlset');
    }
    return [...root.getElementsByTagNameNS(xmlNamespace, 'loc')].map((node) =>
      node.textContent.trim(),
    );
  } finally {
    dom.window.close();
  }
}

function isIndexableEntry(entry) {
  try {
    const url = new URL(entry);
    return (
      url.origin === site.productionOrigin &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

async function sitemapInventory(baseUrl, checks, headers) {
  try {
    const { response, body } = await requestPage(
      baseUrl,
      '/sitemap.xml',
      headers,
    );
    if (response.status !== 200)
      throw new Error('Received HTTP ' + response.status);
    const entries = readSitemap(body);
    const inventory = new Set(entries);
    append(
      checks,
      'sitemap-origin',
      '/sitemap.xml',
      entries.length &&
        inventory.size === entries.length &&
        entries.every(isIndexableEntry),
      'Expected a sitemap with unique canonical production URLs',
    );
    return inventory;
  } catch (error) {
    append(checks, 'sitemap-origin', '/sitemap.xml', false, error.message);
    return new Set();
  }
}

async function verifyUat(baseUrl, checks, headers) {
  const routes = site.pages.flatMap((path) =>
    site.locales.map((locale) => localizedPath(path, locale)),
  );
  for (const route of routes) {
    try {
      const { response, body } = await requestPage(baseUrl, route, headers);
      if (response.status !== 200) {
        append(
          checks,
          'uat-page',
          route,
          false,
          'Expected authorized UAT content, received HTTP ' + response.status,
        );
        continue;
      }
      const dom = readHtml(body);
      try {
        const { document } = dom.window;
        if (route.endsWith('/blog/posts')) {
          // Only queue direct, root-relative PostCard links for this locale.
          // Never forward the UAT headers to an origin supplied by the page.
          const prefix = route + '/';
          const posts = new Set();
          for (const link of document.querySelectorAll('main a[href]')) {
            const href = link.getAttribute('href');
            if (
              href.startsWith(prefix) &&
              /^(?:[a-z0-9_-]|%20)+$/i.test(href.slice(prefix.length))
            ) {
              posts.add(href);
            }
          }
          append(
            checks,
            'uat-article-links',
            route,
            posts.size,
            'Expected at least one local article link in the blog index',
          );
          routes.push(...posts);
        } else if (route.includes('/blog/posts/')) {
          append(
            checks,
            'uat-article-content',
            route,
            document.documentElement.lang.toLowerCase() ===
              routeLanguage(route)[0] &&
              document.querySelector('main h1')?.textContent.trim() &&
              document.querySelector('main article')?.textContent.trim(),
            'Expected a localized article title and body in the initial HTML',
          );
        }

        const meta = document
          .querySelector('head meta[name="robots" i]')
          ?.getAttribute('content');
        append(
          checks,
          'uat-noindex',
          route,
          blocksIndexing(response.headers.get('x-robots-tag')) ||
            blocksIndexing(meta),
          'Expected a non-indexing directive on the UAT response',
        );
      } finally {
        dom.window.close();
      }
    } catch (error) {
      append(checks, 'uat-page', route, false, error.message);
    }
  }
  const { response } = await requestPage(baseUrl, '/sitemap.xml', headers);
  append(
    checks,
    'uat-sitemap',
    '/sitemap.xml',
    response.status === 404,
    'Expected HTTP 404 for the UAT sitemap',
  );
}

async function verifyProduction(baseUrl, checks, headers, isFixture) {
  const inventory = await sitemapInventory(baseUrl, checks, headers);
  const routes = site.pages.flatMap((path) =>
    site.locales.map((locale) => localizedPath(path, locale)),
  );
  if (isFixture) {
    const sharedArticles = [fixtures.slugs.guide, fixtures.slugs.legacy];
    for (const slug of sharedArticles) {
      for (const locale of site.locales)
        routes.push(localizedPath('/blog/posts/' + slug, locale));
    }
    routes.push('/blog/posts/' + fixtures.slugs.englishOnly);
  } else {
    const publishedArticles = Array.from(inventory)
      .filter(isIndexableEntry)
      .map((url) => new URL(url).pathname)
      .filter((path) => /^\/(?:pt-br\/)?blog\/posts\/[^/]+$/.test(path));
    routes.push(...publishedArticles);
    for (const locale of site.locales) {
      append(
        checks,
        'published-articles',
        localizedPath('/blog/posts', locale),
        publishedArticles.some((path) => routeLanguage(path)[0] === locale),
        'Expected at least one published article for this locale in the sitemap',
      );
    }
  }

  let groups = [];
  try {
    const { response, body } = await requestPage(
      baseUrl,
      '/robots.txt',
      headers,
    );
    groups = robotsGroups(body);
    append(
      checks,
      'robots-sitemap',
      '/robots.txt',
      response.status === 200 &&
        body
          .split(/\r?\n/)
          .some(
            (line) =>
              line.trim() === 'Sitemap: ' + canonicalUrl('/sitemap.xml'),
          ),
      'Expected robots.txt to advertise the canonical production sitemap',
    );
  } catch (error) {
    append(checks, 'robots-sitemap', '/robots.txt', false, error.message);
  }

  for (const route of routes) {
    const canonical = canonicalUrl(route);
    append(
      checks,
      'sitemap-membership',
      route,
      inventory.has(canonical),
      'Expected the canonical URL in the sitemap',
    );
    append(
      checks,
      'robots-crawl',
      route,
      crawlAllowed(groups, route),
      'Expected Googlebot to be allowed to fetch the route',
    );
    try {
      const page = await requestPage(baseUrl, route, headers);
      const [locale, language] = routeLanguage(route);
      const guide =
        isFixture && route.endsWith('/' + fixtures.slugs.guide)
          ? {
              heading: fixtures.locales[locale].guideHeading,
              citation: fixtures.citationUrl,
            }
          : null;
      checks.push(
        ...checkPage({
          ...page,
          route,
          canonical,
          language,
          alternates: alternatives(route, inventory),
          guide,
        }),
      );
    } catch (error) {
      append(checks, 'response', route, false, error.message);
    }
  }

  if (isFixture) {
    for (const route of [
      '/blog/posts/' + fixtures.slugs.missing,
      '/pt-br/blog/posts/' + fixtures.slugs.englishOnly,
    ]) {
      try {
        const { response } = await requestPage(baseUrl, route, headers);
        append(
          checks,
          'article-not-found',
          route,
          response.status === 404 && !inventory.has(canonicalUrl(route)),
          'Expected an HTTP 404 absent from the sitemap',
        );
      } catch (error) {
        append(checks, 'article-not-found', route, false, error.message);
      }
    }
  }
}

export async function runDiscoveryChecks({
  baseUrl,
  target = 'production',
  headers = {},
}) {
  const checks = [];
  const isFixture = ['localhost', '127.0.0.1'].includes(
    new URL(baseUrl).hostname,
  );
  try {
    if (target === 'uat') await verifyUat(baseUrl, checks, headers);
    else await verifyProduction(baseUrl, checks, headers, isFixture);
  } catch (error) {
    append(checks, 'discovery-run', '/', false, error.message);
  }
  return {
    passed: Boolean(checks.length) && checks.every((check) => check.passed),
    checks,
  };
}
