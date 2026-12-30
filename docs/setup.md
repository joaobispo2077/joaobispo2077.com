# Running the portfolio

Use the Node.js version in [`.nvmrc`](../.nvmrc) and the npm version in [`package.json`](../package.json). The release plugins require Node 26.13 or newer. The project and CI use Node 26.15.1 with npm 12.2.3.

```sh
npm ci
npm run measure:code-quality
npm run quality:report
```

Install Chrome for the browser checks. The local candidate starts temporary GitHub and CMS servers and uses the checked-in GraphQL operations. It does not need a live token. It runs lint, TypeScript for the app and Cypress, evidence, release and tooling tests, Jest with coverage, a production build, the existing 300 KB page-chunk limit, HTTP readiness, browser journeys, accessibility and discovery checks. See `reports/quality/candidate.json` for the outcome and `reports/quality/videos` for recordings. Coverage is advisory.

## Development

For real content, provide `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_BLOG_URL` and `GITHUB_ACCESS_TOKEN` in the untracked `.env.local`. Use a read-only token. Never prefix the token with `NEXT_PUBLIC_`. Set `NEXT_PUBLIC_GA_TRACKING_ID` only when analytics is needed.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). The Pages Router keeps English as the default and supports Brazilian Portuguese. Think, Uses and Feedbacks live under `src/features` and stay outside the public navigation. Keep the existing route behavior when editing the page registry.

Run `npm run codegen:graphql` after changing GraphQL operations and review both files in `src/generated`. The normal `npm run build` also regenerates the types and requires access to both schemas. Use `npm start` to serve that build.

## Upgrade notes

- [Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) removed `next lint`. Use `npm run lint` or `npm run lint:fix`. Both local and CI quality runs check lint independently of the build.
- Development and production use Webpack per [Chakra's Pages Router guide](https://chakra-ui.com/docs/get-started/frameworks/next-pages). Before changing bundlers, check Emotion hydration, the mobile menu, article navigation and the share dialog in a production browser.
- The roadmap uses [dnd-kit for React](https://dndkit.com/react/guides/migration/) with pointer and keyboard controls. Verify a move between columns, cancellation, keyboard focus and a page reload after changes.
- ESLint 10 uses the Next.js plugin directly. Run `npm run lint` and `npm run typecheck` together. The parser still requires TypeScript below 6.1.
- Keep `scripts/native-domexception` in the checkout before `npm ci`. This local dependency exposes Node's built-in constructor to the GraphQL loader. See [tooling migration](migration.md#eslint-10-and-the-native-domexception).
- Cypress runs through the local quality command. The hosted smoke workflow is separate and checks a deployed environment. See [migration notes](./migration.md) and the [testing strategy](./testing-strategy.md).
