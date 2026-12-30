import { cacheExchange, createClient, fetchExchange } from 'urql';

import { config } from '@src/configs';

import { serverSideCache } from '../ServerSideCache';

const { github } = config.apis;

const GithubClient = createClient({
  url: github.url,
  fetchOptions: {
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${github.accessToken}`,
    },
  },
  exchanges: [cacheExchange, serverSideCache, fetchExchange],
});

export { GithubClient };
