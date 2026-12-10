import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { setHopeDamage, setSavedMorlocks } from './morlocks';

function run006(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '006',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'CURRENT' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 006 Morlocks and Hope Summers', () => {
  it('stores saved Morlocks 1-4 only while scenario 1 is current', () => {
    const saved = setSavedMorlocks(run006(), 3);
    expect(saved.ok).toBe(true);
    if (saved.ok) expect(saved.run.savedMorlocks).toBe(3);

    for (const value of [0, 5, 1.5]) {
      expect(setSavedMorlocks(run006(), value)).toEqual({
        ok: false,
        error: 'INVALID_MORLOCKS',
      });
    }

    const successful = run006({
      scenarios: { ...run006().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(setSavedMorlocks(successful, 2)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
  });

  it('stores Hope damage 0-3 while the scenario is current or successful', () => {
    const first = setHopeDamage(run006(), 3, 2);
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.run.hopeSummersDamageScenario3).toBe(2);

    const successful = run006({
      scenarios: { ...run006().scenarios, scenario4: { status: 'SUCCESSFUL' } },
    });
    expect(setHopeDamage(successful, 4, 1).ok).toBe(true);
    expect(setHopeDamage(run006(), 4, 4)).toEqual({ ok: false, error: 'INVALID_HOPE_DAMAGE' });

    const pending = run006({
      scenarios: { ...run006().scenarios, scenario3: { status: 'PENDING' } },
    });
    expect(setHopeDamage(pending, 3, 1)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
  });
});
