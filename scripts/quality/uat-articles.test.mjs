import assert from 'node:assert/strict';
import test from 'node:test';
import { runDiscoveryChecks } from './discovery.mjs';

const baseUrl = 'https://uat.example';
const headers = { 'x-vercel-protection-bypass': 'test-only' };
const article =
  '<main><h1>Title</h1><article><p></p><p>Body</p></article></main>';

async function run(t, pages) {
  const visits = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    visits.push(url.href);
    assert.equal(url.origin, baseUrl);
    assert.equal(options.redirect, 'manual');
    assert.deepEqual(options.headers, headers);
    const route = url.pathname;
    if (route === '/sitemap.xml') return new Response(null, { status: 404 });
    const lang = route.startsWith('/pt-br/') ? 'pt-BR' : 'en-US';
    const body = pages[route] ?? '<main>Page</main>';
    if (body instanceof Response) return body;
    return new Response(`<html lang="${lang}">${body}</html>`, {
      headers: { 'X-Robots-Tag': 'noindex' },
    });
  });
  const result = await runDiscoveryChecks({ baseUrl, target: 'uat', headers });
  return { ...result, visits };
}

test('UAT checks each localized PostCard once without sending headers outside its index', async (t) => {
  const { passed, visits } = await run(t, {
    '/blog/posts': `<main>
      <a href="//outside.example/blog/posts/a">External</a>
      <a href="/blog/posts/../about">Other route</a>
      <a href="/blog/posts/%2F%2Foutside.example">Encoded</a>
      <a href="/pt-br/blog/posts/wrong-locale">Other locale</a>
      <a href="/blog/posts/a">First</a><a href="/blog/posts/a">Duplicate</a>
      <a href="/blog/posts/b%20two">Second</a></main>`,
    '/pt-br/blog/posts':
      '<main><a href="/pt-br/blog/posts/c">Artigo</a></main>',
    '/blog/posts/a': article,
    '/blog/posts/b%20two': article,
    '/pt-br/blog/posts/c': article,
  });
  assert.equal(passed, true);
  assert.deepEqual(
    visits.filter((url) => url.includes('/blog/posts/')),
    [
      baseUrl + '/blog/posts/a',
      baseUrl + '/blog/posts/b%20two',
      baseUrl + '/pt-br/blog/posts/c',
    ],
  );
});

test('UAT fails on HTTP 500, missing article HTML, indexable articles or an empty locale', async (t) => {
  const { passed, checks } = await run(t, {
    '/blog/posts': `<main>
      <a href="/blog/posts/broken">Broken</a>
      <a href="/blog/posts/empty">Empty</a>
      <a href="/blog/posts/indexable">Indexable</a></main>`,
    '/blog/posts/broken': new Response(null, { status: 500 }),
    '/blog/posts/empty':
      '<main><h1>Title</h1><p>Byline</p><article><p>&nbsp;</p></article></main>',
    '/blog/posts/indexable': new Response(
      '<html lang="en-US">' + article + '</html>',
    ),
  });
  assert.equal(passed, false);
  assert.deepEqual(
    checks.filter((c) => !c.passed).map((c) => [c.id, c.route]),
    [
      ['uat-article-links', '/pt-br/blog/posts'],
      ['uat-page', '/blog/posts/broken'],
      ['uat-article-content', '/blog/posts/empty'],
      ['uat-noindex', '/blog/posts/indexable'],
    ],
  );
});
