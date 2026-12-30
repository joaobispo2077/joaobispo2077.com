import discovery from '../../site-discovery.json';

export type SiteLocale = 'en-us' | 'pt-br';

export const siteOrigin = discovery.productionOrigin;
export const siteLocales: readonly SiteLocale[] = ['en-us', 'pt-br'];

export function getSiteLocale(locale?: string): SiteLocale {
  return locale?.replace('_', '-').toLowerCase() === 'pt-br'
    ? 'pt-br'
    : 'en-us';
}

export function siteUrl(path: string, locale: SiteLocale): string {
  const pathname = '/' + path.replace(/^\/+|\/+$/g, '');
  const localized =
    locale === discovery.defaultLocale
      ? pathname
      : '/' + locale + (pathname === '/' ? '' : pathname);
  return new URL(localized, siteOrigin).href;
}

export function siteLanguage(locale: SiteLocale): 'en-US' | 'pt-BR' {
  return locale === 'pt-br' ? 'pt-BR' : 'en-US';
}

export function isNonProductionSite(host?: string): boolean {
  return (
    host?.split(':')[0].toLowerCase() === discovery.uatHostname ||
    process.env.SITE_ENV === 'uat' ||
    process.env.VERCEL_ENV === 'preview'
  );
}
