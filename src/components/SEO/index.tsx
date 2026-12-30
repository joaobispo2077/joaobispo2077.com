import type { FunctionComponent } from 'react';

import Head from 'next/head';
import { useRouter } from 'next/router';

import {
  getSiteLocale,
  siteLanguage,
  siteLocales,
  siteOrigin,
  siteUrl,
  type SiteLocale,
} from '@src/utils/siteDiscovery';

type SEOProps = {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  publishedTime?: string;
  modifiedTime?: string;
  type?: 'article' | 'website';
  locale?: string;
  noIndex?: boolean;
  alternateLocales?: readonly SiteLocale[];
};

export const SEO: FunctionComponent<SEOProps> = ({
  title,
  description = 'Crafting software for the web',
  image,
  url = '/',
  publishedTime,
  modifiedTime,
  type = 'website',
  locale: localeHint,
  noIndex = false,
  alternateLocales = siteLocales,
}) => {
  const { locale: routerLocale } = useRouter();
  const locale = getSiteLocale(routerLocale ?? localeHint);
  const author = 'João Bispo';
  const fullTitle = title ? title + ' | ' + author : author;
  const canonical = siteUrl(url, locale);
  const resolvedImage = image ? new URL(image, siteOrigin).href : undefined;
  const updatedTime = modifiedTime ?? publishedTime;
  const schema = {
    '@context': 'https://schema.org',
    '@type':
      type === 'article' ? 'BlogPosting' : url === '/' ? 'WebSite' : 'WebPage',
    name: fullTitle,
    headline: type === 'article' ? title ?? fullTitle : undefined,
    description,
    image: resolvedImage,
    url: canonical,
    inLanguage: siteLanguage(locale),
    datePublished: publishedTime,
    dateModified: updatedTime,
    author: { '@type': 'Person', name: author },
  };

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="author" content={author} />
      {noIndex && <meta name="robots" content="noindex,follow" />}

      <link rel="canonical" href={canonical} />
      {alternateLocales.length > 1 &&
        alternateLocales.map((language) => (
          <link
            key={language}
            rel="alternate"
            hrefLang={siteLanguage(language)}
            href={siteUrl(url, language)}
          />
        ))}
      <meta property="og:site_name" content={author} />
      <meta property="og:type" content={type} />
      <meta
        property="og:locale"
        content={siteLanguage(locale).replace('-', '_')}
      />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {resolvedImage && <meta property="og:image" content={resolvedImage} />}
      {updatedTime && <meta property="og:updated_time" content={updatedTime} />}
      {publishedTime && (
        <meta property="article:published_time" content={publishedTime} />
      )}

      <meta
        name="twitter:card"
        content={resolvedImage ? 'summary_large_image' : 'summary'}
      />
      <meta name="twitter:url" content={canonical} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {resolvedImage && <meta name="twitter:image" content={resolvedImage} />}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
        }}
      />
    </Head>
  );
};
