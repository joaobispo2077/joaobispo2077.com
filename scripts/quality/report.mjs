import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const directory = 'reports/quality';
const { env } = process;

function text(value, limit = 300) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .slice(0, limit)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;')
    .replaceAll('@', '&#64;')
    .replace(/[\\[\]_~*]/g, '\\$&');
}

function measurement(gate) {
  if (gate.unavailable) return 'Evidence unavailable';
  if (gate.counts) {
    const { passed, failed, skipped, todo } = gate.counts;
    return passed + ' passed, ' + failed + ' failed, ' + skipped + ' skipped, ' + todo + ' todo';
  }
  if (gate.cases) {
    const passing = gate.cases.filter(item => item.state === 'passed').length;
    const retried = gate.cases.filter(item => item.attempts.length > 1).length;
    return passing + ' passed of ' + gate.expected + ' planned, ' + retried + ' retried';
  }
  if (gate.expected !== undefined) return gate.checked + ' of ' + gate.expected + ' checked';
  if (gate.limits?.length > 0) {
    return gate.limits.map(({ size, sizeLimit }) => size + ' B of ' + sizeLimit + ' B allowed').join(', ');
  }
  return gate.checked === undefined ? '' : gate.checked + ' checked';
}

let candidate;
try {
  candidate = JSON.parse(await readFile(directory + '/candidate.json', 'utf8'));
} catch {
  // The report should still explain when setup failed before the runner could record its findings.
}

const inGitHub = env.GITHUB_ACTIONS === 'true';
const fresh = !inGitHub || (
  candidate?.revision === env.GITHUB_SHA
  && candidate?.runId === env.GITHUB_RUN_ID
  && candidate?.runAttempt === env.GITHUB_RUN_ATTEMPT
);
const passed = fresh && candidate?.passed === true
  && (!inGitHub || env.QUALITY_CANDIDATE_OUTCOME === 'success');
const runUrl = inGitHub
  ? env.GITHUB_SERVER_URL + '/' + env.GITHUB_REPOSITORY + '/actions/runs/' + env.GITHUB_RUN_ID
  : null;
const candidateIssues = [];
const lines = [
  '## Website quality',
  '',
  '**' + (passed ? 'PASS' : 'FAIL') + '**',
  '',
  'Tested revision ' + text(candidate?.revision || 'unavailable'),
];
if (env.QUALITY_PR_HEAD || env.QUALITY_PR_BASE) {
  lines.push('PR head ' + text(env.QUALITY_PR_HEAD) + ' · base ' + text(env.QUALITY_PR_BASE));
}
if (runUrl) {
  lines.push('[GitHub Actions run](' + runUrl + ') · attempt ' + text(env.GITHUB_RUN_ATTEMPT));
}
if (!candidate || !fresh) {
  lines.push('', 'Required evidence for this run is unavailable. Check the candidate job logs.');
} else {
  lines.push(
    '',
    'Node ' + text(candidate.node) + ' · ' + text(candidate.fixture),
    '',
    '| Required check | Result | Evidence |',
    '| --- | --- | --- |',
  );
  for (const gate of Object.values(candidate.gates)) {
    const status = gate.unavailable ? 'UNAVAILABLE' : gate.passed ? 'PASS' : 'FAIL';
    lines.push('| ' + text(gate.name) + ' | ' + status + ' | ' + text(measurement(gate)) + ' |');
    for (const issue of gate.issues ?? []) candidateIssues.push(gate.name + ' / ' + issue);
  }
  if (candidate.error) candidateIssues.unshift(candidate.error);
  if (candidateIssues.length > 0) {
    lines.push('', '**Findings**', '', ...candidateIssues.slice(0, 14).map(issue => '- ' + text(issue)));
    if (candidateIssues.length > 14) {
      lines.push('- Additional findings are in the run logs.');
    }
  }
  const linesCovered = candidate.coverage?.lines;
  lines.push(
    '',
    '**Advisory**',
    '',
    '- Jest line coverage ' + (linesCovered
      ? text(linesCovered.pct) + '% (' + text(linesCovered.covered) + '/' + text(linesCovered.total) + ')'
      : 'unavailable') + '.',
    '- Mutation testing deferred for this rollout.',
  );
}

lines.push('', '**Cypress recordings**', '');
if (candidate?.cypress?.browser) {
  lines.push(text(candidate.cypress.browser) + ' ' + text(candidate.cypress.browserVersion) + ' · Cypress ' + text(candidate.cypress.version), '');
}
if (env.QUALITY_VIDEO_URL && /^https:\/\/github\.com\/[^\s()]+$/.test(env.QUALITY_VIDEO_URL)) {
  const duration = /^\d+$/.test(env.QUALITY_VIDEO_DAYS ?? '') ? env.QUALITY_VIDEO_DAYS + ' days' : 'the configured retention period';
  lines.push('[Download low-resolution Cypress videos](' + env.QUALITY_VIDEO_URL + '). The archive expires after ' + duration + '.');
} else if (inGitHub) {
  lines.push('Recording artifact unavailable for this run. See the candidate and upload steps.');
} else {
  lines.push('Local recordings, when available, are under reports/quality/videos.');
}

const markdown = lines.join('\n') + '\n';
await mkdir(directory, { recursive: true });
await writeFile(directory + '/report.md', markdown);
if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, markdown);
if (env.GITHUB_OUTPUT) {
  const boundary = randomUUID();
  await appendFile(env.GITHUB_OUTPUT, 'report<<' + boundary + '\n' + markdown + boundary + '\n');
}
console.log(markdown);
if (!passed) process.exitCode = 1;
