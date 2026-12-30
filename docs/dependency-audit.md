# Dependency audit after the Next.js migration

The [migration](migration.md) initially left 36 development dependency entries in the npm audit. These counts include parent packages affected by a nested dependency. They do not count unique vulnerabilities. Both the original and updated checks used the public npm registry with Node 26.15.1 and npm 12.2.3.

| Project lockfile | High | Moderate | Total |
| --- | ---: | ---: | ---: |
| After the framework migration | 4 | 32 | 36 |
| After removing the bundled npm client | 0 | 20 | 20 |
| After updating file matching in Jest, coverage and GraphQL | 0 | 0 | 0 |

The production-only audit returned zero entries before and after these changes. Counts follow [npm audit](https://docs.npmjs.com/cli/v12/commands/npm-audit/) and can change as the advisory database updates. These results cover the project dependency tree. The machine's npm executable, GitHub Actions, live services and deployed artifacts are separate from that tree.

## Why four high entries disappeared together

The previous release CLI installed `@semantic-release/npm` even with `npmPublish: false`. It pulled in a second npm client and its bundled packages. This path was the only source of the four high entries.

| Reported package | Resolved version | Source of the finding |
| --- | --- | --- |
| `promzard` | 4.0.0 | [GHSA-fc4x-77cm-c82f](https://github.com/advisories/GHSA-fc4x-77cm-c82f) |
| `init-package-json` | 9.0.0 | Parent of `promzard` |
| `tar` | 7.5.22 | Multiple archive-handling advisories, including [GHSA-q375-c72j-q2hj](https://github.com/advisories/GHSA-q375-c72j-q2hj) |
| `npm` | 12.2.3 | Bundled the affected initialization and archive packages |

Removing this path also removed the affected copy of [postcss-selector-parser](https://github.com/advisories/GHSA-67xj-gfww-g738). The repository still uses npm to install dependencies and run scripts. Monitor the npm CLI separately when updating Node or the runner image.

### Release behavior

The [release entry point](../scripts/release.mjs) uses `@semantic-release/core` 1.0.0, the engine used by semantic-release 26.0.3. The [plugin list](../.releaserc.js) keeps conventional commit analysis, Angular release notes, changelog updates, GitHub releases and the release commit. The [prepare step](../scripts/release-version.cjs) writes the root version in `package.json` and the two root version fields in `package-lock.json`. It does not invoke npm version lifecycle hooks. The project had no such scripts. If those hooks or npm publication become necessary, revisit this step before enabling them.

The release workflow still runs `npm run release` on the configured `release` branch. Pull requests are skipped. Local invocation defaults to a dry run. The project wrapper accepts `--dry-run` or `-d` and the explicit `--no-ci` override. Other upstream CLI switches are rejected. Keep plugin, branch and tag settings in the configuration file. A dry run can still contact Git remotes. Use `npm run test:quality` for an offline check.

## Matching files for tests and GraphQL

The [npm overrides](https://docs.npmjs.com/cli/v12/configuring-npm/package-json/#overrides) target named parents in [package.json](../package.json). They cross major versions because the previous dependency ranges did not select the corrected releases.

| Parent | Dependency now resolved |
| --- | --- |
| `@jest/reporters`, `jest-config`, `jest-runtime` | `glob` 15.0.20 |
| `test-exclude` | `glob` 15.0.20 and `minimatch` 11.0.31 |
| `graphql-config` | `minimatch` 11.0.31 |

The affected ranges are documented in [glob matching](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [glob ignore patterns](https://github.com/advisories/GHSA-qxr8-q827-836c), [minimatch matching](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [minimatch escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4). Remove overrides one parent at a time when upstream ranges include a fixed version, regenerate the lockfile and repeat the checks.

## Deprecated dependencies

The follow-up removed the two install warnings. ESLint moved from 9.39.5 to 10.17.0. GraphQL tooling uses the native Node constructor through a local package. `npm ls node-domexception --all` still shows the requested name, resolved to the private adapter. See [migration details and removal criteria](migration.md#eslint-10-and-the-native-domexception).

## Verification

```sh
npm ci
npm ls --all
npm audit
npm audit --omit=dev
npm run test:quality
npm run measure:code-quality
npm run quality:report
```

The [release tests](../scripts/quality/release.test.mjs) exercise CI safety, plugin loading, commit analysis, release notes and version updates using local data. A separate run checked the pull request path and compared a version update on copies of both real manifests. Only the three expected fields changed.

File matching checks compared 3,232 pattern and path combinations. Both sync and async coverage selection agreed. The Jest consumers resolved Windows paths, and GraphQL configuration matched the intended documents in CommonJS and ES modules. All eight operations generated and type-checked against local schemas with the same response shapes and nullability.

After the ESLint and native DOMException update, a clean Windows install completed without deprecation warnings. The full dependency tree check and both audits passed with zero findings. All 11 quality gates passed with eight tooling tests, 33 Jest tests and 86.19% line coverage. Chrome completed all 23 Cypress journeys (0 retried). All 27 accessibility scans and 198 discovery checks passed. The page chunks measured 159,708 bytes under the 300,000-byte limit. See the generated `reports/quality/report.md` for the current run.

Those local checks used a modified checkout based on `33fbac2c3fdc1d6e35373a089903299c114b369e`. That initial run used local schema fixtures. The subsequent [release candidate](migration.md#regenerating-graphql) also exercised the live GitHub and CMS schemas.

| SHA-256 of `package-lock.json` | Digest |
| --- | --- |
| Before audit fixes | `e34a45b64b21aef96a312aa04c141a725ea98b6fde8bc02756cd0762cc22a509` |
| After audit fixes | `c7127fec066f97dd5a4cb81877520fb217eee7ed0726bb4b5d1874b1837be2f7` |
| After ESLint and native DOMException | `8afc13943294723377304640df05f022af8921d040660e4ecb65a3f193891675` |
| Release candidate with GraphQL 16.16.0 (Git LF) | `ab2681481e8b7b24fc160e74682fcaacd3be1530e4be8e41fbc2daf676dc0333` |
