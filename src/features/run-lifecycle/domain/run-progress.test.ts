import { describe, expect, it } from 'vitest';

import { formatScenarioProgress } from './run-progress';
import { cloneDeep, makeValidRun } from './test-fixtures';

describe('formatScenarioProgress', () => {
  it('formats five successful scenarios as 5/5', () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });

    expect(formatScenarioProgress(run)).toBe('5/5');
  });

  it('counts only successful scenarios as completed', () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });

    expect(formatScenarioProgress(run)).toBe('3/5');
  });

  it('does not count a failed scenario as completed', () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'FAILED' },
      },
    });

    expect(formatScenarioProgress(run)).toBe('4/5');
  });

  it('formats an empty scenario map as 0/0', () => {
    const run = makeValidRun({ scenarios: {} });

    expect(formatScenarioProgress(run)).toBe('0/0');
  });

  it('uses the number of stored scenarios as the denominator', () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
      },
    });

    expect(formatScenarioProgress(run)).toBe('2/2');
  });

  it('does not mutate the run', () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
      },
    });
    const before = cloneDeep(run);

    formatScenarioProgress(run);

    expect(run).toEqual(before);
  });
});
