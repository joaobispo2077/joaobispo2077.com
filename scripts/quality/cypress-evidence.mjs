const caseTitle = /^\[([A-Z]+-\d+)\]\[([a-z-]+)\]\[(desktop|mobile)\] /;

function variantKey({ id, locale, viewport }) {
  return [id, locale, viewport].join('/');
}

export function evaluateCypress(manifest, result, scans) {
  const planned = new Map();
  const cases = new Map();
  const issues = [];
  const scanIssues = [];

  for (const entry of manifest.cases) {
    for (const variant of entry.variants) {
      const key = variantKey({ id: entry.id, ...variant });
      if (planned.has(key)) {
        issues.push('Test plan repeats ' + key);
      }
      planned.set(key, variant);
    }
  }

  if (planned.size === 0) issues.push('Test plan has no journey variants');
  if (!result || !Array.isArray(result.runs) || result.runs.length === 0) {
    issues.push(result?.message || 'No Cypress specs produced results');
  } else if (result.totalFailed > 0) {
    issues.push(result.totalFailed + ' Cypress tests failed');
  }

  for (const run of result?.runs ?? []) {
    if (run.error) {
      issues.push((run.spec?.relative || 'Spec') + ': ' + run.error);
    }
    for (const test of run.tests ?? []) {
      const title = test.title?.at(-1);
      const match = caseTitle.exec(title);
      if (!match) {
        issues.push('Missing planned case ID in test title: ' + title);
        continue;
      }
      const [, id, locale, viewport] = match;
      const key = variantKey({ id, locale, viewport });
      if (!planned.has(key)) issues.push('Unplanned journey variant: ' + key);
      if (cases.has(key)) issues.push('Duplicate test result: ' + key);
      const attempts = (test.attempts ?? []).map(attempt => attempt.state);
      if (test.state === 'passed' && attempts.at(-1) !== 'passed') {
        issues.push('Missing successful execution attempt: ' + key);
      }
      cases.set(key, { key, state: test.state, attempts });
    }
  }

  const finalScans = new Map();
  for (const scan of scans) {
    const variant = variantKey(scan);
    const lastAttempt = (cases.get(variant)?.attempts.length ?? 0) - 1;
    if (scan.attempt !== lastAttempt) continue;
    const key = variant + '/' + scan.state;
    if (finalScans.has(key)) scanIssues.push('Duplicate accessibility scan: ' + key);
    finalScans.set(key, scan);
  }

  const testCases = [];
  const accessibility = [];
  for (const [key, variant] of planned) {
    const test = cases.get(key) ?? { key, state: 'missing', attempts: [] };
    testCases.push(test);
    if (test.state !== 'passed') issues.push(key + ': ' + test.state);

    for (const state of variant.a11y ?? []) {
      const scanKey = key + '/' + state;
      const observed = finalScans.get(scanKey);
      if (!observed || !Array.isArray(observed.violations)) {
        scanIssues.push('Missing accessibility scan: ' + scanKey);
      } else {
        accessibility.push({ ...observed, key: scanKey });
        if (observed.violations.length > 0) {
          scanIssues.push(scanKey + ': ' + observed.violations.map(finding => finding.id).join(', '));
        }
      }
    }
  }

  const expectedScans = Array.from(planned.values())
    .reduce((total, variant) => total + (variant.a11y?.length ?? 0), 0);
  if (expectedScans === 0) scanIssues.push('Test plan has no accessibility scan states');

  return {
    journeys: {
      passed: issues.length === 0,
      expected: planned.size,
      checked: testCases.filter(test => test.state !== 'missing').length,
      cases: testCases,
      issues,
    },
    accessibility: {
      passed: scanIssues.length === 0,
      expected: expectedScans,
      checked: accessibility.length,
      scans: accessibility,
      issues: scanIssues,
    },
  };
}
