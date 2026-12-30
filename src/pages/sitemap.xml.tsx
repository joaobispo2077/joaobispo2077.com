import type { GetServerSideProps } from 'next';

import { PostsDocument } from '@src/generated/graphql.blog';
import { ContentManagementClient } from '@src/services/ContentManagementClient';
import { parseLocaleToGraphCmsLocale } from '@src/utils/parseLocale';
import {
  isNonProductionSite,
  siteLocales,
  siteUrl,
} from '@src/utils/siteDiscovery';

import discovery from '../../site-discovery.json';

const escapeXml = (url: string) => url.replace(/&/g, '&amp;');

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  if (isNonProductionSite(req.headers.host)) return { notFound: true };

  const results = await Promise.all(
    siteLocales.map(async (locale) => {
      const response = await ContentManagementClient.query(
        PostsDocument,
        { locale: parseLocaleToGraphCmsLocale(locale) },
        { requestPolicy: 'network-only' },
      ).toPromise();
      return { locale, response };
    }),
  );

  if (results.some(({ response }) => response.error || !response.data?.posts)) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Sitemap temporarily unavailable');
    return { props: {} };
  }

  const pages = new Set<string>();
  for (const { locale, response } of results) {
    for (const path of discovery.pages) pages.add(siteUrl(path, locale));
    for (const post of response.data?.posts ?? []) {
      pages.add(
        siteUrl('/blog/posts/' + encodeURIComponent(post.slug), locale),
      );
    }
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400',
  );
  res.end(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...Array.from(pages)
        .sort()
        .map((url) => '  <url><loc>' + escapeXml(url) + '</loc></url>'),
      '</urlset>',
    ].join('\n'),
  );
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
