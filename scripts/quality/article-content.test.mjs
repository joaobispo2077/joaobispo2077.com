import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPage } from './discovery-page.mjs';

const route = '/blog/posts/legacy';
const canonical = 'https://example.com' + route;
const published = '2026-01-01T12:00:00Z';

function checkArticle(html, headline = 'Legacy post') {
  const schema = {
    '@type': 'BlogPosting',
    url: canonical,
    headline,
    datePublished: published,
    author: { name: 'Author' },
    inLanguage: 'en-US',
  };
  const checks = checkPage({
    response: new Response(),
    route,
    canonical,
    language: 'en-US',
    alternates: {},
    body: `<html lang="en-US"><head>
      <meta property="article:published_time" content="${published}">
      <script type="application/ld+json">${JSON.stringify(schema)}</script>
      </head><body><main><h1>Legacy post</h1><p>Byline</p>
      <article>${html}</article></main></body></html>`,
  });
  return checks.find((check) => check.id === 'article-content').passed;
}

test('production accepts text after an empty opening paragraph', () => {
  assert.equal(checkArticle('<p></p><p><strong>First line</strong></p>'), true);
});

test('production rejects an empty article even when the page has a byline', () => {
  assert.equal(checkArticle('<p>&nbsp;</p><p><img alt="Photo"></p>'), false);
});

test('production still checks the article headline against its metadata', () => {
  assert.equal(checkArticle('<p>Body</p>', 'Different headline'), false);
});
