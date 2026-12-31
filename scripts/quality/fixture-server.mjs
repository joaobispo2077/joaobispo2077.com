import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { parse } from 'graphql';

const fixtures = JSON.parse(
  readFileSync(new URL('./fixture-data.json', import.meta.url), 'utf8'),
);
const { slugs, locales } = fixtures;
const publishedAt = '2025-03-07T12:00:00.000Z';
const asset = { url: '/assets/icons/lightning.png' };

function markdownArticle(locale, copy) {
  const paragraphs =
    locale === 'pt-br'
      ? 'Uma verificação repetível exercita a página que o leitor realmente recebe.'
      : 'A repeatable quality check exercises the page that the reader actually receives.';
  return [
    '---',
    'title: ' + copy.guideTitle,
    'date: ' + publishedAt,
    'tags: [Cypress, Quality]',
    '---',
    paragraphs,
    '## ' + copy.guideHeading,
    '[' +
      (locale === 'pt-br' ? 'Referência de qualidade' : 'Quality reference') +
      '](' +
      fixtures.citationUrl +
      ')',
    '| Browser | Viewport | Expected result | Evidence |',
    '| --- | --- | --- | --- |',
    '| Chromium | Responsive browser viewport | All required journey assertions pass independently | GitHub Actions retains the recorded interaction |',
    ...Array.from({ length: 14 }, () => paragraphs),
  ]
    .join('\n\n')
    .replace(/\|\n\n\|/g, '|\n|');
}

function postFor(slug, locale) {
  const copy = locales[locale];
  const isGuide = slug === slugs.guide;
  const isLegacy = slug === slugs.legacy;
  const isEnglishOnly = slug === slugs.englishOnly && locale === 'en-us';
  if (!isGuide && !isLegacy && !isEnglishOnly) return null;

  const title = isGuide
    ? copy.guideTitle
    : isLegacy
    ? copy.legacyTitle
    : 'English-only article';
  const excerpt =
    locale === 'pt-br'
      ? 'Verificações reproduzíveis para revisar a experiência do site.'
      : 'Repeatable checks for reviewing the website experience.';
  return {
    __typename: 'Post',
    slug,
    title,
    excerpt,
    date: publishedAt,
    publishedAt,
    tags: ['Quality'],
    seo: { title, description: excerpt, image: asset },
    coverImage: { url: asset.url, coverImagePost: [{ coverImage: asset }] },
    author: { name: 'João Bispo', picture: asset },
    content: {
      html: isGuide
        ? markdownArticle(locale, copy)
        : (isLegacy && locale === 'en-us'
            ? '<p>--- <em>Translation in progress</em></p>'
            : '') +
          '<p>' +
          (isLegacy
            ? copy.legacyText
            : 'This article is published only in English.') +
          '</p>',
    },
  };
}

function pageFor(slug, locale) {
  if (slug === 'about' && locale === 'pt-br') return null;
  const title =
    slug === 'about'
      ? locales[locale].aboutTitle
      : locale === 'pt-br'
      ? 'Roteiro'
      : 'Roadmap';
  return {
    __typename: 'Page',
    id: slug + '-' + locale,
    title,
    subtitle:
      locale === 'pt-br'
        ? 'Próximas melhorias do site.'
        : 'Upcoming improvements to the site.',
    content: { html: '<p>Career and education fixture.</p>' },
    seo: { title, description: title + ' for João Bispo.', image: asset },
  };
}

function repositories() {
  return {
    totalCount: fixtures.repositoryCount,
    edges: [
      {
        cursor: 'fixture-cursor',
        node: {
          id: 'fixture-repository',
          name: 'quality-fixture',
          url: 'https://example.com/quality-fixture',
          description: 'A deterministic repository fixture',
          stargazerCount: 1,
          createdAt: publishedAt,
          repositoryTopics: { nodes: [] },
          languages: { nodes: [], edges: [] },
        },
      },
    ],
  };
}

function fixtureResult(endpoint, operation, variables) {
  const locale = variables.locale === 'pt_BR' ? 'pt-br' : 'en-us';
  const copy = locales[locale];
  if (endpoint === '/github') {
    if (operation === 'Repositories') {
      return {
        viewer: {
          login: 'joaobispo2077',
          name: 'João Bispo',
          repositories: repositories(),
        },
      };
    }
    if (operation === 'RepositoriesFromUser')
      return { user: { repositories: repositories() } };
    if (operation === 'Contribuitions')
      return { viewer: { contributionsCollection: null } };
  }
  if (endpoint === '/cms') {
    switch (operation) {
      case 'Page':
        return { page: pageFor(variables.slug, locale) };
      case 'GetPageWithJobs':
        return {
          page: pageFor('about', locale),
          jobs: [
            {
              company: copy.company,
              contract: 'Full-time',
              location: 'Remote',
              role: copy.role,
              startedAt: '2022-01-05',
              endedAt: '2024-01-05',
              website: fixtures.companyUrl,
            },
          ],
        };
      case 'GetPageWithTasksByStatus':
        return {
          page: pageFor('roadmap', locale),
          taskStatuses: [
            {
              id: 'todo',
              title: copy.firstColumn,
              done: false,
              tasks: [{ id: 'review', content: copy.movableCard, labels: [] }],
            },
            {
              id: 'done',
              title: copy.secondColumn,
              done: true,
              tasks: [{ id: 'publish', content: copy.otherCard, labels: [] }],
            },
          ],
        };
      case 'Posts':
        return {
          posts: [slugs.guide, slugs.legacy, slugs.englishOnly]
            .map((slug) => postFor(slug, locale))
            .filter(Boolean),
        };
      case 'Post':
        return { post: postFor(variables.slug, locale) };
      case 'PostAvailability':
        return {
          post: postFor(variables.slug, locale) ? { __typename: 'Post' } : null,
        };
    }
  }
  throw new Error('No fixture for ' + endpoint + ' operation ' + operation);
}

async function sendFixture(request, response) {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const origin = request.headers.origin;
  if (origin && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin)) {
    response.setHeader('access-control-allow-origin', origin);
    response.setHeader('access-control-allow-credentials', 'true');
    response.setHeader(
      'access-control-allow-headers',
      'authorization, content-type',
    );
    response.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }

  response.setHeader('content-type', 'application/json');
  try {
    let body = '';
    if (request.method === 'POST') {
      for await (const chunk of request) body += chunk;
    }
    const payload = body
      ? JSON.parse(body)
      : {
          query: url.searchParams.get('query'),
          operationName: url.searchParams.get('operationName'),
          variables: JSON.parse(url.searchParams.get('variables') ?? '{}'),
        };
    const operation =
      payload.operationName ??
      parse(payload.query).definitions.find(
        (definition) => definition.kind === 'OperationDefinition',
      )?.name?.value;
    response.end(
      JSON.stringify({
        data: fixtureResult(url.pathname, operation, payload.variables ?? {}),
      }),
    );
  } catch (error) {
    response
      .writeHead(400)
      .end(JSON.stringify({ errors: [{ message: error.message }] }));
  }
}

export async function startFixtureServer() {
  const server = createServer(sendFixture);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const origin = 'http://127.0.0.1:' + address.port;

  return {
    env: {
      NEXT_PUBLIC_GITHUB_URL: origin + '/github',
      NEXT_PUBLIC_BLOG_URL: origin + '/cms',
      GITHUB_ACCESS_TOKEN: 'quality-fixture',
      NEXT_TELEMETRY_DISABLED: '1',
      VERCEL_ENV: 'production',
      SITE_ENV: 'production',
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
