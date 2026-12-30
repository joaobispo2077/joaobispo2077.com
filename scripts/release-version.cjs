const { readFile, writeFile } = require('node:fs/promises');
const { join } = require('node:path');

// This site releases to GitHub. Only the root package version needs to change.
exports.prepare = async (_, { cwd, nextRelease: { version } }) => {
  const manifestPath = join(cwd, 'package.json');
  const lockPath = join(cwd, 'package-lock.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const lock = JSON.parse(await readFile(lockPath, 'utf8'));
  const root = lock.packages?.[''];

  if (!root || root.name !== manifest.name || lock.name !== manifest.name) {
    throw new Error('The lockfile must describe the release package');
  }

  manifest.version = lock.version = root.version = version;
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(lockPath, JSON.stringify(lock, null, 2) + '\n');
};
