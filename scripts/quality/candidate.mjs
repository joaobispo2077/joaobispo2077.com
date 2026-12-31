import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { runDiscoveryChecks } from './discovery.mjs';
import { evaluateCypress } from './cypress-evidence.mjs';
import { startFixtureServer } from './fixture-server.mjs';

const require = createRequire(import.meta.url);
const directory = resolve('reports/quality');
const rawA11yPath = resolve(directory, 'accessibility.ndjson');
const rawJestPath = resolve(directory, 'jest.json');
const receiptPath = resolve(directory, 'candidate.json');
const videoRun = process.env.GITHUB_RUN_ID && process.env.GITHUB_RUN_ATTEMPT
  ? process.env.GITHUB_RUN_ID + '-' + process.env.GITHUB_RUN_ATTEMPT
  : 'local-' + Date.now();
const verdict = {
  checkout: 'Checkout provenance',
  lint: 'ESLint',
  types: 'TypeScript',
  tooling: 'Quality evidence tests',
  unit: 'Jest functional tests',
  build: 'Production build',
  size: 'Bundle size limit',
  startup: 'Candidate HTTP readiness',
  journeys: 'Cypress UI journeys',
  accessibility: 'Accessibility',
  discovery: 'SEO/AEO discovery',
};
const report = {
  schema: 1,
  revision: null,
  runId: process.env.GITHUB_RUN_ID ?? null,
  runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
  node: process.version,
  fixture: 'local GitHub and CMS fixtures',
  cypress: null,
  gates: {},
  coverage: null,
};

function message(error) {
  return error instanceof Error ? error.message : String(error);
}

function runNode(args, { env = process.env, capture = false } = {}) {
  const child = spawn(process.execPath, args, {
    env,
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  let stdout = '';
  child.stdout?.on('data', chunk => {
    stdout += String(chunk);
  });
  return once(child, 'close').then(([code]) => {
    if (stdout) process.stdout.write(stdout);
    return { code, stdout };
  });
}

function runNpm(args, options) {
  // npm supplies its own CLI path to package scripts, so no shell or npm.cmd is needed.
  if (!process.env.npm_execpath) throw new Error('Use npm run measure:code-quality to run the candidate');
  return runNode([process.env.npm_execpath, 'run', ...args], options);
}

function localCypressOverride(name, minimum, maximum) {
  const value = process.env[name];
  if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI || value === undefined) return;
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < minimum || number > maximum) {
    throw new Error(name + ' must be an integer from ' + minimum + ' through ' + maximum);
  }
  return number;
}

function setGate(id, result) {
  report.gates[id] = { name: verdict[id], ...result };
}

async function gate(id, check) {
  try {
    const result = await check();
    setGate(id, result);
    return result.passed;
  } catch (error) {
    console.error(message(error));
    setGate(id, { passed: false, issues: [message(error)] });
    return false;
  }
}

async function unusedPort() {
  const listener = createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  listener.close();
  await once(listener, 'close');
  return port;
}

async function waitUntilReady(baseUrl, app) {
  const end = Date.now() + 45_000;
  while (Date.now() < end) {
    if (app.exitCode !== null || app.signalCode !== null) {
      throw new Error('Next.js exited before it became ready');
    }
    try {
      const response = await fetch(baseUrl + '/', {
        headers: { 'Accept-Language': 'en-US' },
        redirect: 'manual',
        signal: AbortSignal.timeout(2000),
      });
      await response.body?.cancel();
      if (response.status === 200) return;
    } catch {
      // The local port might not be accepting requests yet.
    }
    await delay(250);
  }
  throw new Error('Next.js did not serve a successful homepage within 45 seconds');
}

async function runBrowserGates(baseUrl) {
  let receipts;
  try {
    const manifest = JSON.parse(await readFile('cypress/quality-cases.json', 'utf8'));
    await writeFile(rawA11yPath, '');
    process.env.QUALITY_A11Y_FILE = rawA11yPath;
    const { default: cypress } = await import('cypress');
    const retries = localCypressOverride('QUALITY_CYPRESS_RETRIES', 0, 2);
    const timeout = localCypressOverride('QUALITY_CYPRESS_COMMAND_TIMEOUT', 1, 8000);
    const browser = process.env.CI || process.env.GITHUB_ACTIONS === 'true'
      ? 'chrome'
      : process.env.QUALITY_CYPRESS_BROWSER || 'chrome';
    const result = await cypress.run({
      browser,
      config: {
        e2e: {
          baseUrl,
          pageLoadTimeout: 30000,
          defaultCommandTimeout: timeout ?? 8000,
          ...(retries === undefined ? {} : { retries: { runMode: retries, openMode: 0 } }),
        },
        video: true,
        videoCompression: true,
        videosFolder: resolve(directory, 'videos', videoRun),
        screenshotOnRunFailure: false,
      },
    });
    // Successful Cypress execution includes the resolved, top-level configuration.
    const resolvedBaseUrl = result.config?.baseUrl;
    if (Array.isArray(result.runs) && (
      typeof resolvedBaseUrl !== 'string' || new URL(resolvedBaseUrl).href !== new URL(baseUrl).href
    )) {
      throw new Error('Cypress did not confirm the exact candidate base URL ' + baseUrl);
    }
    report.cypress = {
      browser: result.browserName ?? null,
      browserVersion: result.browserVersion ?? null,
      version: result.cypressVersion ?? null,
      baseUrl: resolvedBaseUrl ?? null,
    };
    const scans = (await readFile(rawA11yPath, 'utf8'))
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line));
    receipts = evaluateCypress(manifest, result, scans);
  } catch (error) {
    console.error(message(error));
    receipts = {
      journeys: { passed: false, issues: [message(error)] },
      accessibility: { passed: false, unavailable: true, issues: ['No complete Cypress evidence'] },
    };
  } finally {
    delete process.env.QUALITY_A11Y_FILE;
  }
  setGate('journeys', receipts.journeys);
  setGate('accessibility', receipts.accessibility);
}

await mkdir(directory, { recursive: true });
await rm(receiptPath, { force: true });
await rm(rawJestPath, { force: true });
await rm(resolve('coverage/coverage-summary.json'), { force: true });

try {
  const git = spawnSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    windowsHide: true,
  });
  report.revision = git.status === 0 ? git.stdout.trim() : null;
  const expectedRevision = process.env.GITHUB_SHA;
  const checkoutPassed = !expectedRevision || report.revision === expectedRevision;
  setGate('checkout', {
    passed: checkoutPassed,
    issues: checkoutPassed ? [] : ['The checkout revision differs from the GitHub candidate'],
  });

  for (const [id, script] of [['lint', 'lint'], ['types', 'typecheck'], ['tooling', 'test:quality']]) {
    await gate(id, async () => {
      const { code } = await runNpm([script]);
      return { passed: code === 0, issues: code === 0 ? [] : ['npm run ' + script + ' failed'] };
    });
  }

  await gate('unit', async () => {
    const result = await runNpm([
      'test:coverage', '--', '--json', '--outputFile=' + rawJestPath,
    ]);
    const tests = JSON.parse(await readFile(rawJestPath, 'utf8'));
    try {
      const coverage = JSON.parse(await readFile('coverage/coverage-summary.json', 'utf8'));
      report.coverage = coverage.total ?? null;
    } catch {
      // Coverage is advisory; missing coverage remains unmeasured.
    }
    const passed = result.code === 0 && tests.success === true && tests.numPassedTests > 0;
    return {
      passed,
      checked: tests.numTotalTests,
      counts: {
        passed: tests.numPassedTests,
        failed: tests.numFailedTests,
        skipped: tests.numPendingTests,
        todo: tests.numTodoTests,
      },
      issues: passed ? [] : ['Jest failed or produced no passed tests'],
    };
  });

  if (checkoutPassed) {
    const fixture = await startFixtureServer();
    let app;
    let appClosed;
    try {
      const appEnv = { ...process.env, ...fixture.env, NEXT_TELEMETRY_DISABLED: '1' };
      const built = await gate('build', async () => {
        // The codegen outputs are versioned. Live schema generation stays in the production build.
        const { code } = await runNpm(['build', '--ignore-scripts'], { env: appEnv });
        return { passed: code === 0, issues: code === 0 ? [] : ['Next.js build failed'] };
      });
      if (built) {
        await gate('size', async () => {
          const { code, stdout } = await runNpm(['--silent', 'size-limit'], { capture: true });
          const limits = JSON.parse(stdout);
          const measurements = Array.isArray(limits)
            ? limits.filter(({ size, sizeLimit }) => Number.isFinite(size) && Number.isFinite(sizeLimit))
            : [];
          const passed = code === 0 && measurements.length > 0 && measurements.length === limits.length;
          return {
            passed,
            checked: measurements.length,
            limits: measurements,
            issues: passed ? [] : ['Bundle size limit failed or no bundle size was measured'],
          };
        });

        const port = await unusedPort();
        const baseUrl = 'http://127.0.0.1:' + port;
        const ready = await gate('startup', async () => {
          // Exercise server pages on a runtime without synchronous require(ESM).
          app = spawn(process.execPath, [
            '--no-experimental-require-module',
            require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(port),
          ], { env: appEnv, stdio: 'inherit' });
          appClosed = once(app, 'close');
          appClosed.catch(() => {});
          await Promise.race([
            waitUntilReady(baseUrl, app),
            appClosed.then(() => { throw new Error('Next.js stopped before it became ready'); }),
          ]);
          return { passed: true };
        });
        if (ready) {
          const discover = gate('discovery', async () => {
            const { passed, checks } = await runDiscoveryChecks({ baseUrl, target: 'production' });
            return {
              passed: passed === true && checks.length > 0 && checks.every(check => check.passed === true),
              checked: checks.length,
              checks,
              issues: checks.length === 0
                ? ['No discovery checks reported']
                : checks.filter(check => !check.passed)
                  .map(({ id, route, message: finding }) => id + ' ' + route + ': ' + finding),
            };
          });
          await Promise.all([runBrowserGates(baseUrl), discover]);
        }
      }
    } finally {
      if (app && app.exitCode === null && app.signalCode === null) app.kill();
      await appClosed?.catch(() => {});
      await fixture.close();
    }
  }
} catch (error) {
  console.error(message(error));
  report.error = message(error);
} finally {
  for (const [id, name] of Object.entries(verdict)) {
    if (!(id in report.gates)) {
      report.gates[id] = { name, passed: false, unavailable: true, issues: ['Required evidence unavailable'] };
    }
  }
  report.gates = Object.fromEntries(Object.keys(verdict).map(id => [id, report.gates[id]]));
  report.passed = !report.error && Object.values(report.gates).every(result => result.passed);
  await writeFile(receiptPath, JSON.stringify(report, null, 2) + '\n');
  if (!report.passed) process.exitCode = 1;
}
