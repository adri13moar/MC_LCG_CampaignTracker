import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type {
  Campaign002PlayerFields,
  Campaign002RunFields,
  Campaign002ScenarioFields,
  PurchasedMarketCard,
} from './run-fields';
import {
  readCardsInCollection,
  readEarnedUnits,
  readEliminatedPlayers,
  readEvasionCounters,
  readGalacticArtifacts,
  readHeadhunterDefeated,
  readHealedPlayers,
  readPowerGemControl,
  readPurchasedMarketCards,
} from './run-fields';

describe('campaign 002 additive run fields', () => {
  it('falls back to empty defaults without rewriting missing stored data', () => {
    const player: Campaign002PlayerFields = {};
    const run: Campaign002RunFields = {};
    const scenario: Campaign002ScenarioFields = {};

    expect(readPurchasedMarketCards(player)).toEqual([]);
    expect(readCardsInCollection(run)).toEqual([]);
    expect(readGalacticArtifacts(run)).toEqual([]);
    expect(readPowerGemControl({ players: [] })).toBeNull();
    expect(readEarnedUnits(scenario)).toBe(0);
    expect(readHeadhunterDefeated(scenario)).toBe(false);
    expect(readEvasionCounters(scenario)).toBeNull();
    expect(readEliminatedPlayers(scenario, 4)).toEqual([]);
    expect(readHealedPlayers(scenario, 4)).toEqual([]);

    expect(player).toEqual({});
    expect(run).toEqual({});
    expect(scenario).toEqual({});
    expect('healedPlayers' in scenario).toBe(false);
  });

  it('keeps complete campaign 002 player, run and scenario values', () => {
    const purchasedMarketCards: PurchasedMarketCard[] = [
      { cardId: 'market-card-1' },
      { cardId: 'market-card-2' },
    ];

    expect(readPurchasedMarketCards({ purchasedMarketCards })).toEqual(purchasedMarketCards);
    expect(readCardsInCollection({ cardsInCollection: ['card-1', 'card-2'] })).toEqual([
      'card-1',
      'card-2',
    ]);
    expect(readGalacticArtifacts({ galacticArtifacts: ['artifact-1'] })).toEqual(['artifact-1']);
    expect(readEarnedUnits({ earnedUnits: 7 })).toBe(7);
    expect(readHeadhunterDefeated({ headhunterDefeated: true })).toBe(true);
    expect(readEvasionCounters({ evasionCounters: 2 })).toBe(2);
    expect(readEliminatedPlayers({ eliminatedPlayers: [2, 4] }, 4)).toEqual([2, 4]);
    expect(readHealedPlayers({ healedPlayers: [1, 3] }, 4)).toEqual([1, 3]);
  });

  it('returns fresh arrays so callers cannot mutate stored data', () => {
    const player: Campaign002PlayerFields = {
      purchasedMarketCards: [{ cardId: 'market-card-1' }],
    };
    const run: Campaign002RunFields = {
      cardsInCollection: ['card-1'],
      galacticArtifacts: ['artifact-1'],
    };
    const scenario: Campaign002ScenarioFields = {
      eliminatedPlayers: [2],
      healedPlayers: [2],
    };

    readPurchasedMarketCards(player).push({ cardId: 'injected' });
    readCardsInCollection(run).push('injected');
    readGalacticArtifacts(run).push('injected');
    readEliminatedPlayers(scenario, 4).push(1);
    readHealedPlayers(scenario, 4).push(1);

    expect(player.purchasedMarketCards).toEqual([{ cardId: 'market-card-1' }]);
    expect(run.cardsInCollection).toEqual(['card-1']);
    expect(run.galacticArtifacts).toEqual(['artifact-1']);
    expect(scenario.eliminatedPlayers).toEqual([2]);
    expect(scenario.healedPlayers).toEqual([2]);
  });

  it('keeps power gem control only while that hero is still playing', () => {
    const players = [{ heroeName: 'Spider-Man' }, { heroeName: 'Capitana Marvel' }];

    expect(readPowerGemControl({ hasPowerGemControl: 'Spider-Man', players })).toBe('Spider-Man');
    expect(readPowerGemControl({ hasPowerGemControl: 'Capitana Marvel', players })).toBe(
      'Capitana Marvel',
    );
    expect(readPowerGemControl({ hasPowerGemControl: 'Nébula', players })).toBeNull();
    expect(readPowerGemControl({ hasPowerGemControl: null, players })).toBeNull();
  });

  it('drops invalid and duplicated eliminated player numbers while keeping order', () => {
    expect(
      readEliminatedPlayers({ eliminatedPlayers: [2, 2, 1, 5, 0, 1.5] }, 4),
    ).toEqual([2, 1]);
    expect(
      readEliminatedPlayers(
        { eliminatedPlayers: [Number.NaN, 3, Number.POSITIVE_INFINITY, -1, 4] },
        4,
      ),
    ).toEqual([3, 4]);
    expect(readEliminatedPlayers({ eliminatedPlayers: [1, 2, 3, 4] }, 4)).toEqual([1, 2, 3, 4]);
  });

  it('drops invalid and duplicated healed player numbers while keeping order', () => {
    expect(readHealedPlayers({ healedPlayers: [2, 2, 1, 5, 0, 1.5] }, 4)).toEqual([2, 1]);
    expect(
      readHealedPlayers(
        { healedPlayers: [Number.NaN, 3, Number.POSITIVE_INFINITY, -1, 4] },
        4,
      ),
    ).toEqual([3, 4]);
    expect(readHealedPlayers({ healedPlayers: [1, 2, 3, 4] }, 4)).toEqual([1, 2, 3, 4]);
    expect(readHealedPlayers({ healedPlayers: [1, 2, 3, 4] }, 2)).toEqual([1, 2]);
  });

  it('stores campaign 002 values additively on shared run, player and scenario records', () => {
    const run = makeValidRun({
      campaignId: '002',
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    }) as CampaignRun & Campaign002RunFields;
    const player = run.players[0] as (typeof run.players)[number] & Campaign002PlayerFields;
    const scenario = run.scenarios.scenario2 as Campaign002ScenarioFields;

    run.cardsInCollection = ['card-1', 'card-2'];
    run.galacticArtifacts = ['artifact-1'];
    run.hasPowerGemControl = run.players[0].heroeName;
    player.purchasedMarketCards = [{ cardId: 'market-card-1' }];
    scenario.earnedUnits = 5;
    scenario.headhunterDefeated = true;
    scenario.evasionCounters = 1;
    scenario.eliminatedPlayers = [2];
    scenario.healedPlayers = [2];

    expect(readCardsInCollection(run)).toEqual(['card-1', 'card-2']);
    expect(readGalacticArtifacts(run)).toEqual(['artifact-1']);
    expect(readPowerGemControl(run)).toBe(run.players[0].heroeName);
    expect(readPurchasedMarketCards(player)).toEqual([{ cardId: 'market-card-1' }]);
    expect(readEarnedUnits(scenario)).toBe(5);
    expect(readHeadhunterDefeated(scenario)).toBe(true);
    expect(readEvasionCounters(scenario)).toBe(1);
    expect(readEliminatedPlayers(scenario, 4)).toEqual([2]);
    expect(readHealedPlayers(scenario, 4)).toEqual([2]);
  });
});
