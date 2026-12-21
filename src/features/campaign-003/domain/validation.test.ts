import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { isValidRun } from '../../run-lifecycle/domain/backup-codec';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign003Fields } from './validation';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

type Run003 = CampaignRun & {
  scenarios: Record<string, Record<string, unknown> & { status: string }>;
};

function completeRun(): Run003 {
  return makeValidRun({
    campaignId: '003',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
      scenario2: {
        status: 'SUCCESSFUL',
        hasShawarmaBeenAdded: false,
        hasBlackSwanBeenAdded: true,
        isAvengersTowerDamaged: false,
      },
      scenario3: {
        status: 'CURRENT',
        hasZapBeenAdded: true,
        isInfinityGauntlet1BCompleted: false,
      },
      scenario4: {
        status: 'PENDING',
        hasNornStoneBeenAdded: false,
        hasOdinBeenAdded: true,
      },
      scenario5: { status: 'PENDING' },
    },
  }) as Run003;
}

describe('campaign 003 import validation', () => {
  it('accepts absent flags, explicit booleans and a minimal run', () => {
    expect(isValidCampaign003Fields(makeValidRun({ campaignId: '003' }))).toBe(true);
    expect(isValidCampaign003Fields(completeRun())).toBe(true);
    expect(isValidCampaign003Fields({ campaignId: '003' })).toBe(true);
  });

  it('ignores other campaigns and tolerates unknown fields', () => {
    const other = makeValidRun({ campaignId: '001' }) as Run003;
    other.scenarios.scenario1.hasCosmoBeenAdded = 'yes';
    expect(isValidCampaign003Fields(other)).toBe(true);

    const extra = completeRun();
    extra.scenarios.scenario1.extraUnknownFlag = 'kept';
    expect(isValidCampaign003Fields(extra)).toBe(true);
  });

  it('rejects non-boolean narrative flags', () => {
    for (const value of ['yes', 1, null, 0]) {
      const run = completeRun();
      run.scenarios.scenario1.hasCosmoBeenAdded = value;
      expect(isValidCampaign003Fields(run)).toBe(false);
    }
  });

  it('validates every flag in its own scenario', () => {
    const fields = [
      ['scenario1', 'hasSecurityBreachBeenAdded'],
      ['scenario2', 'hasShawarmaBeenAdded'],
      ['scenario2', 'hasBlackSwanBeenAdded'],
      ['scenario2', 'isAvengersTowerDamaged'],
      ['scenario3', 'hasZapBeenAdded'],
      ['scenario3', 'isInfinityGauntlet1BCompleted'],
      ['scenario4', 'hasNornStoneBeenAdded'],
      ['scenario4', 'hasOdinBeenAdded'],
    ] as const;

    for (const [scenarioKey, field] of fields) {
      const run = completeRun();
      run.scenarios[scenarioKey][field] = 'invalid';
      expect(isValidCampaign003Fields(run)).toBe(false);
    }
  });

  it('accepts valid unique healedPlayers lists in every scenario entry', () => {
    for (const healedPlayers of [[], [1], [1, 2, 3, 4], [2, 4]]) {
      for (const key of SCENARIO_KEYS) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign003Fields(run)).toBe(true);
      }
    }
  });

  it('rejects invalid, out-of-range or duplicated healedPlayers lists in every scenario', () => {
    for (const healedPlayers of [
      '1',
      42,
      {},
      null,
      [0],
      [5],
      [1.5],
      ['1'],
      [Number.NaN],
      [Number.POSITIVE_INFINITY],
      [1, 1],
      [1, 2, 2],
    ]) {
      for (const key of SCENARIO_KEYS) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign003Fields(run)).toBe(false);
      }
    }
  });

  it('causes a 003 run with invalid healedPlayers to fail shared run validation', () => {
    expect(isValidRun(completeRun())).toBe(true);

    for (const key of SCENARIO_KEYS) {
      const run = completeRun();
      run.scenarios[key].healedPlayers = [1, 1];
      expect(isValidRun(run)).toBe(false);
    }
  });

  it('does not require any scenario entry or flag', () => {
    expect(isValidCampaign003Fields({ campaignId: '003', scenarios: {} })).toBe(true);
  });
});
