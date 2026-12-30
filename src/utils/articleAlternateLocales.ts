import { gql } from 'urql';

import { ContentManagementClient } from '@src/services/ContentManagementClient';
import { parseLocaleToGraphCmsLocale } from '@src/utils/parseLocale';
import { siteLocales, type SiteLocale } from '@src/utils/siteDiscovery';

const postAvailabilityQuery = gql`
  query PostAvailability($slug: String, $locale: Locale!) {
    post(where: { slug: $slug }, locales: [$locale]) {
      __typename
    }
  }
`;

export async function articleAlternateLocales(
  slug: string,
  current: SiteLocale,
): Promise<readonly SiteLocale[]> {
  const alternate = current === 'en-us' ? 'pt-br' : 'en-us';
  const { data } = await ContentManagementClient.query<{
    post: { __typename: string } | null;
  }>(postAvailabilityQuery, {
    slug,
    locale: parseLocaleToGraphCmsLocale(alternate),
  }).toPromise();
  return data?.post ? siteLocales : [current];
}
