# Portfolio migration to Next.js 16

This migration keeps the Pages Router, English as the default locale, Brazilian Portuguese, existing URLs, static regeneration and discovery policy. The old lockfile provides the starting versions below. See [local setup](setup.md) for commands and [UI migration](ui-migration.md) for component changes and visual checks.

## Main differences

| Area | Before | Current | Impact on this project |
| --- | --- | --- | --- |
| Node.js and npm | Node 24 for quality, 20 for release | Node 26.15.1 and npm 12.2.3 | Release tooling requires Node 26.13 or newer. CI reads `.nvmrc` and installs the locked dependencies with `npm ci`. |
| Next.js | 12.3.1 | 16.5.3 | The current CLI defaults to Turbopack. Both scripts select Webpack to avoid Emotion hydration mismatches. Image hosts use `remotePatterns`. Route type generation runs before standalone TypeScript checks. |
| React and React DOM | 18.2.0 | 19.3.1 | Automatic JSX transform and current React typings. Components use the new Chakra and Motion APIs, with explicit focus restoration in interactive overlays. |
| Chakra UI and animation | Chakra 2.3.5 and Framer Motion 6.5.1 | Chakra 3.38.0 and Motion 15.0.3 | System tokens, compound controls, portal-based dialogs, `asChild` links and scoped content styles. |
| Roadmap | react-beautiful-dnd 13.1.1 | @dnd-kit/react, dom and helpers 0.5.4 | A provider handles pointer and keyboard input. Sortable cards move between column lists. Local edits revert on cancel or reload. |
| GraphQL and urql | 16.6.0 and 3.0.3 | 16.16.0 and 5.0.5 | Clients keep the cache, SSR and fetch exchanges. Modern urql handles deduplication internally. |
| GraphQL Code Generator | CLI 2.13.1 | CLI 8.0.1 | Generate operation types and urql hooks. Preserve runtime locale enum values and represent dates and URIs as strings. |
| Article processing | highlight.js 10.7.3 and parse5 7.3.0 | highlight.js 11.13.0 and parse5 8.1.1 | Sanitize CMS markup before highlighting. The code reader keeps inline examples and scrolls after 50 lines. |
| TypeScript and ESLint | 4.8.4 and 8.24.0 | 6.0.3 and 10.17.0 | Bundler module resolution, separate Cypress type scope, flat ESLint configuration and explicit lint gate. |
| Jest and jsdom | 30.3.0 and 26.1.0 | 30.5.2 and 31.3.0 | The Jest environment adapter shares jsdom with the discovery checks, including CSS layer support. |
| Cypress and axe-core | 15.13.1 and 4.4.3 | 16.7.0 and 4.14.1 | Chrome runs the browser checks. Hosted smoke reads the bypass value via `cy.env` without logging it. |
| Release | semantic-release 19.0.5 and Husky 7.0.4 | `@semantic-release/core` 1.0.0 and Husky 9.1.7 | The initial update to semantic-release 26.0.3 was followed by a switch to its core engine and explicit GitHub plugins. See [dependency audit](dependency-audit.md). |

## Upgrade-sensitive behavior

### Rendering and navigation

[Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) removed `next lint` and automatic build-time linting. The [candidate](../scripts/quality/candidate.mjs) now checks lint, TypeScript and quality evidence tests explicitly. Keep the same checks when changing CI. [Chakra's Pages Router guidance](https://chakra-ui.com/docs/get-started/frameworks/next-pages) covers the Webpack choice. Before switching bundlers, compare first paint with the hydrated UI at desktop and mobile widths.

The new Think, Uses and Feedbacks components remain disconnected from the route tree. The existing `/think` placeholder is still reachable. Check that `/uses` and `/feedbacks` return 404 and the navigation contains no links to the three drafts.

### Drag and drop

The [React dnd-kit API](https://dndkit.com/react/guides/migration/) replaces the former context and render props. The [board](../src/components/Kanban/KanbanBoard/index.tsx) saves a snapshot when dragging starts. A cancelled drag or a drop outside a valid target restores it. When Escape returns a card to its original column, React can recreate the button without a drop animation. The board looks up the new handle by ID after rendering and returns keyboard focus without scrolling. The keyboard test covers both dropping and cancelling. Reloading replaces the local draft with CMS data. This interaction does not write to the CMS.

The old mouse simulation started a new pickup while the previous drop was still animating. It also scrolled the handle into the top edge of the auto-scroll region. The Cypress scenario now waits for the inert placeholder to disappear and measures both targets in the viewport. It sends intermediate pointer positions across animation frames and checks the resulting column for each input method. The two language cases passed three consecutive runs each in Chrome with retries disabled.

Test with mouse, touch and keyboard. Focus the handle, press Space, move with the arrow keys and press Space to drop. Repeat with Escape. Verify focus, announcement language, dragging into an empty list and restoration after reload.

### Regenerating GraphQL

[Operation generation changed](https://the-guild.dev/graphql/codegen/docs/migration/operations-and-client-preset-from-5-0). Using both the old schema-wide TypeScript plugin and the new operations plugin in a single output declared `Locale` twice. The [configuration](../codegen.graphql.yml) now uses `typescript-operations` and `typescript-urql`, with native enums, `urql#gql` and explicit scalar mappings. `Locale.En` and `Locale.PtBr` are runtime values used by the locale parser.

The local quality build uses versioned GraphQL files and skips the live prebuild. To verify a schema change with authorized credentials, run `npm run codegen:graphql`, review the generated diff and run `npm run typecheck` plus the full candidate. The normal `npm run build` also runs code generation. Both generated clients now import `gql` from `urql`. Only the development tools still need `graphql-tag`.

The [first preview for PR #25](https://github.com/joaobispo2077/joaobispo2077.com/pull/25) exposed a compatibility issue with GraphQL.js 17.2.0. GitHub deprecates eight fields on implementations while the corresponding interface fields remain active, including `Project.id` on `Node`. Version 17 rejected the schema before generating any operations. Keep 16.16.0 pinned until both live schemas pass generation and type checking with a newer version. Leave schema validation enabled. The regenerated files contain only the operation types and hooks we use. The three GitHub and five CMS queries matched the previous documents after parsing and printing them with GraphQL.js.

### ESLint 10 and the native DOMException

The first migration pinned ESLint 9.39.5 while the React, accessibility and import plugins in `eslint-config-next` still required ESLint 9 or older. The [flat configuration](../eslint.config.mjs) now uses ESLint 10.17.0 with `@eslint/js` 10.0.1. It follows the [Next.js direct plugin setup](https://nextjs.org/docs/app/api-reference/config/eslint#existing-config) and the [ESLint 10 migration guide](https://eslint.org/docs/latest/use/migrate-to-10.0.0). The previous compatibility pin is gone.

| Area | Active checks |
| --- | --- |
| Next.js | `@next/eslint-plugin-next` 16.5.3 applies all 22 Core Web Vitals and recommended rules. Keep this version aligned with Next. |
| React | `@eslint-react/eslint-plugin` checks list keys, children, component state and legacy rendering APIs. Core selectors flag unescaped JSX text, string refs and `this.isMounted()`. The official Hooks plugin supplies all 16 previously enabled hook rules. |
| Accessibility | [jsx-a11y-x](https://github.com/eslint-community/eslint-plugin-jsx-a11y-x) retains all 31 previously enabled accessibility checks. The image rule also checks Next's `Image`. The reader still allows a keyboard focus target on scrollable code. |
| Imports | [import-x](https://github.com/un-ts/eslint-plugin-import-x) keeps the existing import order, grouping and anonymous default export warning, with TypeScript path resolution. |

Use both `npm run lint` and `npm run typecheck`. React rule names and coverage differ from the old preset. TypeScript catches duplicate JSX attributes, undefined components and a class render method returning nothing. Negative examples verified these diagnostics. The first ESLint 10 run also caught a redundant initialization in the Markdown file lookup. The lookup still returns `null` on a directory read failure.

GraphQL tooling pulls in `sync-fetch`, `node-fetch` and `fetch-blob`. The last package expects a default constructor under the name `node-domexception`. That name is now a **local development dependency** backed by [a private adapter](../scripts/native-domexception/index.cjs) that exports [Node's native DOMException](https://nodejs.org/api/globals.html#class-domexception). The npm override is scoped to `fetch-blob@3.2.0`. The import name remains visible in `npm ls`. Its resolved source should be `scripts/native-domexception` with no registry tarball for the deprecated package.

The [tooling tests](../scripts/quality/tooling.test.mjs) check both valid and invalid TSX, read a file-backed blob and verify that a changed file raises a native `NotReadableError`. The migration also exercised synchronous schema loading and both Codegen targets against local HTTP fixtures. All eight GraphQL operations compiled and their 152 response shape and nullability entries matched the checked-in types.

When a future fetch stack removes the old import, delete the override, local dependency and adapter together. Update the file-backed blob test for the replacement. Run a clean install, both audits and the [full verification sequence](dependency-audit.md#verification) before merging.

### Tooling limits

- Keep TypeScript at 6.0.x while the installed TypeScript ESLint parser requires a version below 6.1. Check current peer ranges and run `npm ls --all` before changing compiler versions.
- Cypress 16.7 warned during the first run that the bundled Electron test browser will be removed. The [browser configuration](https://docs.cypress.io/app/references/launching-browsers) now defaults to Chrome. A local run can set `QUALITY_CYPRESS_BROWSER` to another installed browser. CI uses Chrome.
- Check both development and production dependencies. Compare `npm audit --omit=dev` with `npm audit`. Review major downgrades and nested package replacements before accepting a proposed fix. Run the entire candidate again after any lockfile change.
- The measured bundle budget applies to `.next/static/chunks/pages/*.js` only. Shared chunks and nested routes are outside this measurement. Treat build output and browser network checks as complementary evidence.

## Validation and rollback

Both runs used local content fixtures. The post-migration run followed a clean `npm ci` on the working tree. The stricter candidate adds lint, type checking and the tooling test suite as independent gates. This suite now includes three evidence tests, three release tests, two tooling tests and two tests for hosted UAT articles and three for production article content. The browser and coverage scope changed between runs.

| Local evidence | Before | After |
| --- | --- | --- |
| Required gates | 8 / 8 | 11 / 11 |
| Jest tests passed | 18 | 33 |
| Line coverage, advisory | 82.33% | 86.19% |
| Browser journeys | 23 / 23 | 23 / 23 |
| Accessibility scans | 27 / 27 | 27 / 27 |
| Discovery checks | 198 | 198 |
| Page chunks under 300,000 B | 136,959 B | 159,851 B |
| Browser | Electron 138.0.7204.251 | Chrome 159.0.8154.113 |

The final report is generated at `reports/quality/report.md`. Local measurements describe the working tree, which may include uncommitted changes at the recorded revision. All 23 journeys passed without a retry. Remote CI and deployment results are separate.

Additional Chromium checks exercised the DEV CDK article with 14 examples, five tables and 15 section links, including keyboard navigation, wrapping, Markdown copying and fallback selection. A boundary fixture verified that a 50-line example stays inline and a 51-line example scrolls. Touch was tested through browser emulation. A separate 390 px development run checked hydration and horizontal overflow on Home, About, Roadmap and Blog.

Next flagged the Eisenhower illustration as a possible largest contentful paint element on the short Roadmap fixture. The image follows the live task board. Check the real viewport and task count before changing its loading priority.

The initial framework migration left 36 npm audit entries in development tools (four high and 32 moderate). The [dependency follow-up](dependency-audit.md) removed the bundled npm client and updated the matching libraries used by Jest, coverage and GraphQL. The subsequent full and production-only audits both reported zero entries.

An offline generation test used local schemas for five blog and three GitHub operations. All eight generated hooks and document signatures compiled against the app, including nullable fields. This covers the checked-in operation shapes. The release candidate also passed [live schema generation](#regenerating-graphql).

To roll back a deployment, redeploy the previously verified revision. For local investigation use a separate worktree, its own Node version and the matching lockfile. Keep the previous source, generated documents, tests and package versions together. Avoid carrying `.next` or `node_modules` between versions.

### Verifying a deployment

The apex domain returns HTTP 308 to [www.joaobispo2077.com](https://www.joaobispo2077.com/). Use the final origin in [site-discovery.json](../site-discovery.json) and [robots.txt](../public/robots.txt) so the sitemap, canonical URLs and language alternates point directly at the pages. The hosted checks intentionally inspect the first response. A redirect cannot prove which commit is serving the page.

After Vercel reports success, run **Hosted website smoke** on the deployed branch with the target environment and its full commit SHA. The check compares the deployment header, validates discovery rules and passes the same origin to Cypress. UAT uses the protected www.joaobispo.dev domain and must remain excluded from indexing.

### Article rendering after v1.23.0

The [first hosted production run](https://github.com/joaobispo2077/joaobispo2077.com/actions/runs/52687057028) found HTTP 500 on the two article samples. The initial build never renders the dynamic article route because it uses blocking fallback with no prebuilt paths. The Vercel function raised `ERR_REQUIRE_ESM` when `sanitize-html` 2.19.0 loaded `htmlparser2` 12.0.0 via CommonJS. The local Node runtime could load that combination.

- [Next configuration](../next.config.js) bundles the sanitizer and keeps its parser in the server bundle. The exception only applies to `htmlparser2`. Sanitization still runs before highlighting. Revisit the Webpack hook when the sanitizer changes its module format or when switching bundlers. The [Next.js compatibility option](https://nextjs.org/docs/messages/import-esm-externals) worked locally but affected module resolution across the application and emitted a warning, so it remains disabled.
- The candidate runs the built site with `--no-experimental-require-module` to reproduce that runtime constraint in CI. The English HTML fixture also starts with a translation notice. Three leading dashes followed by prose used to select a nonexistent gray-matter engine. YAML now requires opening and closing delimiter lines. The browser test verifies that the original emphasis survives rendering.
- Run **Hosted website smoke** on `release` with target `uat` and the tagged commit before merging the production PR. The protected site has no sitemap, so the check reads article links in both blog indexes and verifies the response, language, heading, body and indexing policy. After deploying `main`, run it with target `production` and the merge SHA. It checks the published articles in the sitemap instead of sampling only the first in each language.

The [first full sitemap check](https://github.com/joaobispo2077/joaobispo2077.com/actions/runs/52887833890) flagged three pages whose opening paragraph was empty. Both hosted environments now require a nonempty paragraph inside the article itself. A byline outside the article cannot satisfy the check. Titles, publication dates, authors and indexing rules are still verified separately.
