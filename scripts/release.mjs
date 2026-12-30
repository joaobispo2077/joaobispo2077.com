import { parseArgs } from 'node:util';
import release, {
  getLogger,
  resolveConfig,
  resolveEnvCi,
} from '@semantic-release/core';

// The core engine leaves the CLI's CI policy to its caller.
export function releaseOptions(args, { isCi, isPr }) {
  const { values } = parseArgs({
    args,
    options: {
      'dry-run': { type: 'boolean', short: 'd' },
      'no-ci': { type: 'boolean' },
    },
  });
  if (isPr) return null;
  const options = {};
  if (values['dry-run'] || (!isCi && !values['no-ci'])) options.dryRun = true;
  if (values['no-ci']) options.ci = false;
  return options;
}

async function main() {
  const { env, stdout, stderr } = process;
  const cwd = process.cwd();
  const envCi = resolveEnvCi({ cwd, env });
  const options = releaseOptions(process.argv.slice(2), envCi);
  if (!options) {
    console.log('Skipping release for a pull request.');
    return;
  }

  const context = { cwd, env, stdout, stderr, envCi };
  context.logger = getLogger(context);
  const config = await resolveConfig(context, options, { buildPlugins: true });
  await release({
    context: { ...context, options: config.options },
    plugins: config.plugins,
  });
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    // The engine logs masked diagnostics. Do not print raw Git URLs or tokens.
    console.error('Release failed.', error.code ?? '');
    process.exitCode = 1;
  }
}
