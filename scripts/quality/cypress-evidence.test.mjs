import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateCypress } from './cypress-evidence.mjs';

const variant = { id: 'NAV-01', locale: 'en-us', viewport: 'desktop' };
const title = ['Navigation', '[NAV-01][en-us][desktop] Opens home'];
const manifest = { cases: [{
  id: variant.id,
  variants: [{ locale: variant.locale, viewport: variant.viewport, a11y: ['home'] }],
}] };
const scan = (attempt, violations = []) => ({ ...variant, attempt, state: 'home', violations });
const run = (...attempts) => ({
  totalFailed: attempts.at(-1) === 'failed' ? 1 : 0,
  runs: [{
    tests: [{ title, state: attempts.at(-1), attempts: attempts.map(state => ({ state })) }],
  }],
});

test('accepts a passing planned journey with a clean scan and preserves retry outcomes', () => {
  const result = evaluateCypress(manifest, run('failed', 'passed'), [
    scan(0, [{ id: 'link-name' }]),
    scan(1),
  ]);
  assert.equal(result.journeys.passed, true);
  assert.deepEqual(result.journeys.cases[0].attempts, ['failed', 'passed']);
  assert.equal(result.accessibility.passed, true);
});

test('rejects skipped or missing journeys and an accessibility scan on a prior attempt', () => {
  assert.equal(evaluateCypress(manifest, run('skipped'), [scan(0)]).journeys.passed, false);
  assert.equal(evaluateCypress(manifest, run('failed', 'passed'), [scan(0)]).accessibility.passed, false);
  assert.equal(evaluateCypress(manifest, { runs: [{ tests: [] }] }, []).journeys.passed, false);
});

test('rejects an accessibility violation on the final attempt', () => {
  const result = evaluateCypress(manifest, run('passed'), [scan(0, [{ id: 'link-name' }])]);
  assert.equal(result.accessibility.passed, false);
  assert.ok(result.accessibility.issues[0].includes('link-name'));
});
