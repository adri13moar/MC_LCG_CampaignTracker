import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  marketCardCost,
  purchaseMarketCard,
  removeMarketCard,
  setEarnedUnits,
} from './units';

function player(number: number): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer() };
}

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [player(1), player(2)],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
      scenario2: { status: 'SUCCESSFUL', earnedUnits: 2 },
      scenario3: { status: 'CURRENT', earnedUnits: 0 },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 002 earned units mutation', () => {
  it('edits units while the scenario is current, successful or failed', () => {
    for (const status of ['CURRENT', 'SUCCESSFUL', 'FAILED'] as const) {
      const run = run002({
        scenarios: {
          scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
          scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
          scenario3: { status, earnedUnits: 1 },
          scenario4: { status: 'PENDING' },
          scenario5: { status: 'PENDING' },
        },
      });

      const result = setEarnedUnits(run, 'scenario3', 4);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.run.scenarios.scenario3.earnedUnits).toBe(4);
        expect(result.run).not.toBe(run);
      }
    }
  });

  it('rejects pending scenarios, scenario 5 and invalid values', () => {
    const run = run002();

    expect(setEarnedUnits(run, 'scenario4', 1)).toEqual({
      ok: false,
      error: 'SCENARIO_UNITS_NOT_EDITABLE',
    });
    expect(setEarnedUnits(run, 'scenario5', 1)).toEqual({
      ok: false,
      error: 'SCENARIO_UNITS_NOT_EDITABLE',
    });
    expect(setEarnedUnits(run, 'scenario1', -1)).toEqual({
      ok: false,
      error: 'INVALID_UNITS',
    });
    expect(setEarnedUnits(run, 'scenario1', 1.5)).toEqual({
      ok: false,
      error: 'INVALID_UNITS',
    });
  });

  it('blocks a manual reduction that would leave any player negative', () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '1' }, { cardId: '5' }];

    expect(setEarnedUnits(run, 'scenario1', 0)).toEqual({
      ok: false,
      error: 'UNITS_REDUCTION_BLOCKED',
    });

    const allowed = setEarnedUnits(run, 'scenario1', 1);
    expect(allowed.ok).toBe(true);
  });

  it('allows an increase and a repeated value', () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '25' }];

    expect(setEarnedUnits(run, 'scenario1', 3).ok).toBe(true);
    expect(setEarnedUnits(run, 'scenario1', 8).ok).toBe(true);
  });

  it('rejects terminal runs', () => {
    expect(setEarnedUnits({ ...run002(), status: 'COMPLETED' }, 'scenario1', 1)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});

describe('campaign 002 market card mutations', () => {
  it('purchases an affordable card and recomputes availability', () => {
    const run = run002();

    const result = purchaseMarketCard(run, 1, '1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.players[0].purchasedMarketCards).toEqual([{ cardId: '1' }]);
    expect(marketCardCost('1')).toBe(1);
    expect(result.run.players[1].purchasedMarketCards).toBeUndefined();
  });

  it('rejects an unaffordable, unknown, duplicate or terminal purchase', () => {
    const poor = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    expect(purchaseMarketCard(poor, 1, '5')).toEqual({
      ok: false,
      error: 'INSUFFICIENT_UNITS',
    });

    expect(purchaseMarketCard(run002(), 1, '99')).toEqual({
      ok: false,
      error: 'UNKNOWN_MARKET_CARD',
    });

    const owned = run002();
    owned.players[1].purchasedMarketCards = [{ cardId: '1' }];
    expect(purchaseMarketCard(owned, 1, '1')).toEqual({
      ok: false,
      error: 'MARKET_CARD_ALREADY_OWNED',
    });

    expect(purchaseMarketCard(run002(), 9, '1')).toEqual({
      ok: false,
      error: 'UNKNOWN_PLAYER',
    });
    expect(purchaseMarketCard({ ...run002(), status: 'LOST' }, 1, '1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('removes an owned card and restores the units', () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '1' }, { cardId: '5' }];

    const result = removeMarketCard(run, 1, '1');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.run.players[0].purchasedMarketCards).toEqual([{ cardId: '5' }]);
    }

    expect(removeMarketCard(run, 1, '2')).toEqual({
      ok: false,
      error: 'MARKET_CARD_NOT_OWNED',
    });
    expect(removeMarketCard({ ...run, status: 'ABANDONED' }, 1, '1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
