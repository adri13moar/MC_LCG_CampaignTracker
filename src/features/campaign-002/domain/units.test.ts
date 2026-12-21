import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import {
  availableMarketCards,
  computePlayerUnits,
  marketCardCost,
} from './units';

function player(number: number, expert = false, overrides: Partial<PlayerData> = {}): PlayerData {
  const base = expert ? makeValidExpertPlayer() : makeValidNormalPlayer();
  return { playerNumber: number, ...base, ...overrides };
}

function purchased(cardIds: string[]): { cardId: string }[] {
  return cardIds.map((cardId) => ({ cardId }));
}

describe('campaign 002 derived units', () => {
  it('sums successful scenarios 1-4 and subtracts catalog card costs per player', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 2,
      players: [player(1), player(2)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2 },
        scenario3: { status: 'CURRENT', earnedUnits: 1 },
        scenario4: { status: 'PENDING', earnedUnits: 5 },
        scenario5: { status: 'PENDING' },
      },
    });
    run.players[0].purchasedMarketCards = purchased(['1', '5']);
    run.players[1].purchasedMarketCards = [];

    expect(computePlayerUnits(run)).toEqual([
      { playerNumber: 1, totalUnitsEarned: 5, unitsSpent: 3, availableUnits: 2 },
      { playerNumber: 2, totalUnitsEarned: 5, unitsSpent: 0, availableUnits: 5 },
    ]);
  });

  it('excludes a scenario from an eliminated player in Expert only', () => {
    const expert = makeValidRun({
      campaignId: '002',
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [player(1, true), player(2, true)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 4, eliminatedPlayers: [2] },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, eliminatedPlayers: [] },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    expect(computePlayerUnits(expert)).toEqual([
      { playerNumber: 1, totalUnitsEarned: 6, unitsSpent: 0, availableUnits: 6 },
      { playerNumber: 2, totalUnitsEarned: 2, unitsSpent: 0, availableUnits: 2 },
    ]);

    const normal: CampaignRun = {
      ...expert,
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: [player(1), player(2)],
    };
    expect(computePlayerUnits(normal).map((units) => units.totalUnitsEarned)).toEqual([6, 6]);
  });

  it('subtracts one unit per healed scenario and player, including scenario 5, plus card costs', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 3,
      players: [player(1), player(2), player(3)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, healedPlayers: [1] },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1, healedPlayers: [1] },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, healedPlayers: [2] },
        scenario5: { status: 'CURRENT', healedPlayers: [1] },
      },
    });
    run.players[0].purchasedMarketCards = purchased(['1', '5']);
    run.players[1].purchasedMarketCards = purchased(['9']);

    expect(computePlayerUnits(run)).toEqual([
      { playerNumber: 1, totalUnitsEarned: 7, unitsSpent: 6, availableUnits: 1 },
      { playerNumber: 2, totalUnitsEarned: 7, unitsSpent: 4, availableUnits: 3 },
      { playerNumber: 3, totalUnitsEarned: 7, unitsSpent: 0, availableUnits: 7 },
    ]);
  });

  it('ignores scenario 5 units and unknown catalog cards', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 1,
      players: [player(1)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 2 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 0 },
        scenario5: { status: 'SUCCESSFUL', earnedUnits: 99 },
      },
    });
    run.players[0].purchasedMarketCards = purchased(['99']);

    expect(computePlayerUnits(run)[0]).toEqual({
      playerNumber: 1,
      totalUnitsEarned: 5,
      unitsSpent: 0,
      availableUnits: 5,
    });
  });

  it('shows negative available units after an automatic reset', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 1,
      players: [player(1)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.players[0].purchasedMarketCards = purchased(['25']);

    expect(computePlayerUnits(run)[0]).toEqual({
      playerNumber: 1,
      totalUnitsEarned: 1,
      unitsSpent: 7,
      availableUnits: -6,
    });
  });

  it('returns units for every player in order', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 4,
      players: [player(1), player(2), player(3), player(4)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    expect(computePlayerUnits(run).map((units) => units.playerNumber)).toEqual([1, 2, 3, 4]);
  });

  it('reads market card costs from the catalog and lists unowned cards', () => {
    expect(marketCardCost('1')).toBe(1);
    expect(marketCardCost('25')).toBe(7);
    expect(marketCardCost('99')).toBeUndefined();

    const run = makeValidRun({
      campaignId: '002',
      playerCount: 2,
      players: [player(1), player(2)],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.players[0].purchasedMarketCards = purchased(['1']);
    run.players[1].purchasedMarketCards = purchased(['28']);

    const available = availableMarketCards(run);
    expect(available).toHaveLength(26);
    expect(available.map((card) => card.cardId)).not.toContain('1');
    expect(available.map((card) => card.cardId)).not.toContain('28');
    expect(available.map((card) => card.cardId)).toEqual(
      Array.from({ length: 26 }, (_, index) => String(index + 2)),
    );
  });
});
