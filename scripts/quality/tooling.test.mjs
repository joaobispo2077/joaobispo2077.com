import assert from 'node:assert/strict';
import { mkdtemp, realpath, rm, utimes, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { ESLint } from 'eslint';
import { fileFrom } from 'fetch-blob/from.js';

test('the lint gate checks Next, React, Hooks, accessible images and import order', async () => {
  const eslint = new ESLint();
  const options = { filePath: 'src/pages/lint-example.tsx' };
  const [invalid] = await eslint.lintText(
    `import { useState } from 'react';
     import Image from 'next/image';
     import type { NextPage } from 'next';
     export const Example: NextPage = () => {
       if (Math.random()) useState(false);
       return <><script src="/sync.js" />{[1, 2].map(n => <Image src={String(n)} />)}</>;
     };`,
    options,
  );
  const errors = invalid.messages
    .filter((m) => m.severity === 2)
    .map((m) => m.ruleId);
  for (const rule of [
    '@next/next/no-sync-scripts',
    '@eslint-react/no-missing-key',
    'react-hooks/rules-of-hooks',
    'jsx-a11y-x/alt-text',
    'import-x/order',
  ]) {
    assert.ok(
      errors.includes(rule),
      `Expected ${rule}, got ${errors.join(', ')}`,
    );
  }

  const [legacy] = await eslint.lintText(
    `export const Legacy = () => <><span ref="one" /><span ref={'two'} /></>;`,
    options,
  );
  assert.equal(
    legacy.messages.filter((m) => m.ruleId === 'no-restricted-syntax').length,
    2,
  );

  const [valid] = await eslint.lintText(
    `export const Example = ({ name }: { name: string }) => <p>{name}</p>;`,
    options,
  );
  assert.deepEqual(valid.messages, []);
});

test('file-backed blobs report changed files with the native DOMException', async (t) => {
  const fromBlob = createRequire(import.meta.resolve('fetch-blob/from.js'));
  assert.equal(
    await realpath(fromBlob.resolve('node-domexception')),
    await realpath(
      new URL('../native-domexception/index.cjs', import.meta.url),
    ),
  );
  const dir = await mkdtemp(join(tmpdir(), 'blob-check-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'sample.txt');
  await writeFile(path, 'original');
  const file = await fileFrom(path);
  assert.equal(await file.text(), 'original');

  const later = new Date(file.lastModified + 5000);
  await utimes(path, later, later);
  await assert.rejects(
    file.text(),
    (error) =>
      error instanceof globalThis.DOMException &&
      error.name === 'NotReadableError',
  );
});
