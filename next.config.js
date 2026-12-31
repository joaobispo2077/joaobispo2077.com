const site = require('./site-discovery.json');

const nonProduction =
  process.env.SITE_ENV === 'uat' || process.env.VERCEL_ENV === 'preview';
const noindex = { key: 'X-Robots-Tag', value: 'noindex' };
const deploymentSha = process.env.VERCEL_GIT_COMMIT_SHA ?? '';
const deploymentHeader = /^[a-f0-9]{40}$/i.test(deploymentSha)
  ? [{ key: 'X-Joaobispo-Deployment-Sha', value: deploymentSha.toLowerCase() }]
  : [];

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Keep the Pages Router build within a small memory budget on high-core hosts.
  experimental: { cpus: 2 },
  webpack(config, { isServer }) {
    if (isServer) {
      // The sanitizer is CommonJS but htmlparser2 is ESM-only. Keep this
      // import in Webpack so serverless functions never call require(ESM).
      config.externals = config.externals.map((external) => {
        if (typeof external !== 'function') return external;
        return (data, callback) =>
          data.request === 'htmlparser2' ? callback() : external(data, callback);
      });
    }
    return config;
  },
  // Next's Jest transformer also uses this list.
  transpilePackages: [
    'sanitize-html',
    'parse5',
    'entities',
    'marked',
    'htmlparser2',
    'domelementtype',
    'domhandler',
    'domutils',
    'dom-serializer',
    'launder',
  ],
  i18n: {
    locales: site.locales,
    defaultLocale: site.defaultLocale,
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'github.com' }],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          ...deploymentHeader,
          ...(nonProduction ? [noindex] : []),
        ],
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: site.uatHostname.replace(/\./g, '\\.') }],
        headers: [noindex],
      },
    ];
  },
};
