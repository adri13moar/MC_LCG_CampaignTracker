import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  CAPTURED_ALLIES,
  setCapturedAlly,
  setRemovedAlliesNote,
  setScenarioDefeat,
} from './captured-allies';

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'CURRENT' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'CURRENT' },
    },
    ...overrides,
  });
}

describe('campaign 005 captured allies and defeats', () => {
  it('transcribes the four captured allies', () => {
    expect(CAPTURED_ALLIES.map((ally) => [ally.ally, ally.spanishName])).toEqual([
      ['CANNONBALL', 'Bala de cañón'],
      ['BOOM_BOOM', 'Bum bum'],
      ['RICTOR', 'Rictor'],
      ['WOLFSBANE', 'Loba venenosa'],
    ]);
  });

  it('toggles captured allies uniquely and gates them by scenario 2', () => {
    const run = run005();
    const added = setCapturedAlly(run, 'RICTOR', true);
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.run.capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);

    const removed = setCapturedAlly(added.run, 'RICTOR', false);
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.capturedAllies?.scenario2CapturedAllies).toEqual([]);

    const pending = run005({
      scenarios: { ...run005().scenarios, scenario2: { status: 'PENDING' } },
    });
    expect(setCapturedAlly(pending, 'RICTOR', true)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
  });

  it('trims the scenario 3 note and gates it by scenario 3', () => {
    const run = run005();
    const noted = setRemovedAlliesNote(run, '  Rictor, Loba venenosa  ');
    expect(noted.ok).toBe(true);
    if (noted.ok) {
      expect(noted.run.capturedAllies?.scenario3RemovedAllies).toBe('Rictor, Loba venenosa');
    }

    const failed = run005({
      scenarios: { ...run005().scenarios, scenario3: { status: 'FAILED' } },
    });
    expect(setRemovedAlliesNote(failed, 'Rictor')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
  });

  it('gates defeat flags by scenario, with Magneto current-only', () => {
    const run = run005();
    const first = setScenarioDefeat(run, 'scaredPoliceDefeated', true);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.run.scenarioDefeats?.scaredPoliceDefeated).toBe(true);
    expect(first.run.scenarioDefeats?.enemyOfMyEnemyDefeated).toBeUndefined();

    const magnetoSuccessful = run005({
      scenarios: { ...run005().scenarios, scenario5: { status: 'SUCCESSFUL' } },
    });
    expect(setScenarioDefeat(magnetoSuccessful, 'magnetoFortressDefeated', true)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });

    const firstSuccessful = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(setScenarioDefeat(firstSuccessful, 'scaredPoliceDefeated', true).ok).toBe(true);

    expect(setScenarioDefeat({ ...run005(), status: 'LOST' }, 'scaredPoliceDefeated', true)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
