import { appendFile } from 'node:fs/promises';
import site from '../../site-discovery.json' with { type: 'json' };
import { runDiscoveryChecks } from './discovery.mjs';

const origins = {
  uat: 'https://www.joaobispo.dev',
  production: site.productionOrigin,
};
const target = process.env.QUALITY_TARGET ?? process.argv[2];
const expectedSha = process.env.QUALITY_EXPECTED_DEPLOYMENT_SHA?.trim().toLowerCase();

if (!Object.hasOwn(origins, target)) {
  console.error('Set QUALITY_TARGET to uat or production');
  process.exitCode = 1;
} else if (expectedSha && !/^[a-f0-9]{40}$/.test(expectedSha)) {
  console.error('QUALITY_EXPECTED_DEPLOYMENT_SHA must be a 40-character Git commit');
  process.exitCode = 1;
} else {
  const baseUrl = origins[target];
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, 'base_url=' + baseUrl + '\n');
  }
  const bypass = target === 'uat' ? process.env.VERCEL_AUTOMATION_BYPASS_SECRET : undefined;
  const headers = bypass ? { 'x-vercel-protection-bypass': bypass } : {};
  let observedSha;
  try {
    const response = await fetch(baseUrl + '/', {
      headers: { ...headers, 'Cache-Control': 'no-cache' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    const value = response.headers.get('x-joaobispo-deployment-sha');
    if (value && /^[a-f0-9]{40}$/i.test(value)) observedSha = value.toLowerCase();
    await response.body?.cancel();
  } catch (error) {
    console.warn('Deployment identity unavailable:', error.message);
  }
  const result = await runDiscoveryChecks({ baseUrl, target, headers });
  const findings = result.checks.filter(check => !check.passed);
  const shaMatches = !expectedSha || expectedSha === observedSha;
  const passed = result.passed && result.checks.length > 0 && findings.length === 0 && shaMatches;
  const summary = [
    '## Hosted ' + target + ' discovery',
    '',
    '**' + (passed ? 'PASS' : 'FAIL') + '** · ' + result.checks.length + ' checks at ' + baseUrl,
    '',
    'Observed deployment SHA ' + (observedSha ?? 'unavailable') + '.',
    expectedSha
      ? 'Expected deployment SHA ' + expectedSha + ' · ' + (shaMatches ? 'matches' : 'unverified or different') + '.'
      : 'This run observes the hosted environment without certifying a candidate.',
    '',
    ...findings.map(({ id, route, message }) => '- ' + id + ' ' + route + ' · ' + message),
  ].join('\n') + '\n';
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
  }
  console.log(summary);
  if (!passed) process.exitCode = 1;
}
