import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { readReputationCalculator } from './run-fields';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  deriveReputationTrack,
  setReputationCondition,
  setVictoryPoints,
} from './reputation';

function editableRun(): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('reputation calculator mutations', () => {
  it('persists complete defaults on the first victory-point write without changing the track', () => {
    const run = editableRun();
    const result = setVictoryPoints(run, 'scenario1', 4);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1.reputationCalculator).toEqual({
      victoryPoints: 4,
      noMinionsInPlay: false,
      noSideSchemesInPlay: false,
      noMainSchemeThreat: false,
      under18AccelerationTokens: false,
      noHeroDefeated: false,
    });
    expect(deriveReputationTrack(result.run)).toBe(0);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('rejects negative, fractional and non-current victory points while keeping previous data', () => {
    const run = editableRun();
    run.scenarios.scenario1.reputationCalculator = {
      victoryPoints: 3,
      noMinionsInPlay: true,
      noSideSchemesInPlay: false,
      noMainSchemeThreat: false,
      under18AccelerationTokens: false,
      noHeroDefeated: false,
    };
    expect(setVictoryPoints(run, 'scenario1', -1)).toEqual({ ok: false, error: 'INVALID_VICTORY_POINTS' });
    expect(setVictoryPoints(run, 'scenario1', 2.5)).toEqual({ ok: false, error: 'INVALID_VICTORY_POINTS' });
    expect(setVictoryPoints(run, 'scenario2', 2)).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
    expect(setVictoryPoints(run, 'scenario5', 2)).toEqual({ ok: false, error: 'UNKNOWN_SCENARIO' });
    expect(setVictoryPoints({ ...run, status: 'COMPLETED' }, 'scenario1', 2)).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
    expect(readReputationCalculator(run.scenarios.scenario1).victoryPoints).toBe(3);
  });

  it('toggles each condition and contributes only after the scenario succeeds', () => {
    const run = editableRun();
    const conditions = [
      'noMinionsInPlay',
      'noSideSchemesInPlay',
      'noMainSchemeThreat',
      'under18AccelerationTokens',
      'noHeroDefeated',
    ] as const;
    let current = run;
    for (const condition of conditions) {
      const result = setReputationCondition(current, 'scenario1', condition, true);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      current = result.run;
    }
    expect(deriveReputationTrack(current)).toBe(0);
    current.scenarios.scenario1.status = 'SUCCESSFUL';
    expect(deriveReputationTrack(current)).toBe(5);

    const unchecked = setReputationCondition(
      { ...current, scenarios: { ...current.scenarios, scenario1: { ...current.scenarios.scenario1, status: 'CURRENT' } } },
      'scenario1',
      'noHeroDefeated',
      false,
    );
    expect(unchecked.ok).toBe(true);
    if (unchecked.ok) expect(readReputationCalculator(unchecked.run.scenarios.scenario1).noHeroDefeated).toBe(false);
  });
});
