import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import test from 'node:test';
import { getLogger, resolveConfig } from '@semantic-release/core';
import config from '../../.releaserc.js';
import { releaseOptions } from '../release.mjs';
import versionPlugin from '../release-version.cjs';

test('release skips pull requests and respects local and explicit dry runs', () => {
  const ci = { isCi: true, isPr: false };
  assert.equal(releaseOptions([], { isCi: false }).dryRun, true);
  assert.deepEqual(releaseOptions([], ci), {});
  assert.deepEqual(releaseOptions(['--no-ci'], { isCi: false }), { ci: false });
  assert.equal(releaseOptions(['--dry-run'], ci).dryRun, true);
  assert.equal(releaseOptions(['-d', '--no-ci'], ci).dryRun, true);
  assert.equal(releaseOptions(['--no-ci'], { ...ci, isPr: true }), null);
  assert.throws(() => releaseOptions(['--dryrun'], ci));
});

test('release pipeline loads the real plugins and analyzes commits offline', async () => {
  const stream = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const context = {
    cwd: process.cwd(),
    env: {},
    stdout: stream,
    stderr: stream,
  };
  context.logger = getLogger(context);
  const { options, plugins } = await resolveConfig(
    context,
    { dryRun: true },
    { buildPlugins: true },
  );
  assert.deepEqual(options.branches, ['release']);
  assert.equal(options.tagFormat, 'v${version}');
  assert.ok(config.plugins.includes('@semantic-release/github'));
  assert.ok(config.plugins.includes('@semantic-release/changelog'));
  assert.equal(config.plugins.at(-2), versionPlugin);
  assert.equal(config.plugins.at(-1).path, '@semantic-release/git');
  const run = {
    ...context,
    options,
    commits: [{ message: 'fix: preserve release metadata', hash: 'abc1234' }],
    lastRelease: { version: '1.0.0', gitTag: 'v1.0.0' },
    nextRelease: { version: '1.0.1', gitTag: 'v1.0.1' },
  };
  assert.equal(await plugins.analyzeCommits(run), 'patch');
  assert.match(await plugins.generateNotes(run), /preserve release metadata/);
});

test('prepare updates both manifests without changing dependency versions', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'release-version-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const manifest = join(cwd, 'package.json');
  const lock = join(cwd, 'package-lock.json');
  const pkg = { name: 'fixture', version: '1.0.0' };
  const packages = { '': pkg, 'node_modules/other': { version: '1.0.0' } };
  await writeFile(manifest, JSON.stringify(pkg));
  await writeFile(
    lock,
    JSON.stringify({ ...pkg, lockfileVersion: 3, packages }),
  );
  const nextRelease = { version: '1.1.0' };
  await versionPlugin.prepare({}, { cwd, nextRelease });
  const updated = { ...pkg, ...nextRelease };
  assert.deepEqual(JSON.parse(await readFile(manifest)), updated);
  assert.deepEqual(JSON.parse(await readFile(lock)), {
    ...updated,
    lockfileVersion: 3,
    packages: { ...packages, '': updated },
  });
  await writeFile(lock, JSON.stringify({ name: 'another-package' }));
  await assert.rejects(
    versionPlugin.prepare({}, { cwd, nextRelease: { version: '2.0.0' } }),
  );
  assert.deepEqual(JSON.parse(await readFile(manifest)), updated);
});
