import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign002Fields } from './validation';

type Run002 = CampaignRun & {
  cardsInCollection?: unknown;
  galacticArtifacts?: unknown;
  hasPowerGemControl?: unknown;
};

function completeRun(): Run002 {
  const run = makeValidRun({
    runId: '002-SMPP-LEADERSHIP-001',
    campaignId: '002',
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        earnedUnits: 3,
        headhunterDefeated: true,
        eliminatedPlayers: [1],
      },
      scenario2: { status: 'CURRENT', earnedUnits: 0, evasionCounters: null },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING', headhunterDefeated: true },
    },
  });
  const extended = run as Run002;
  extended.cardsInCollection = ['Carta A'];
  extended.galacticArtifacts = ['6', '9'];
  extended.hasPowerGemControl = 'Spider-Man';
  extended.players[0].purchasedMarketCards = [{ cardId: '1' }];
  return extended;
}

describe('campaign 002 import validation', () => {
  it('accepts missing optional fields and a complete valid run', () => {
    expect(isValidCampaign002Fields(makeValidRun({ campaignId: '002' }))).toBe(true);
    expect(isValidCampaign002Fields(completeRun())).toBe(true);
    expect(isValidCampaign002Fields({ campaignId: '002' })).toBe(true);
  });

  it('ignores other campaigns so their own validators remain authoritative', () => {
    const other = makeValidRun({ campaignId: '001' }) as Run002;
    other.cardsInCollection = 'not-an-array' as never;
    other.galacticArtifacts = ['99'];
    other.hasPowerGemControl = 42 as never;
    other.players[0].purchasedMarketCards = 'not-an-array' as never;

    expect(isValidCampaign002Fields(other)).toBe(true);
  });

  it('rejects invalid earned units', () => {
    for (const earnedUnits of [-1, 1.5, '2', Number.NaN]) {
      const run = completeRun();
      run.scenarios.scenario1.earnedUnits = earnedUnits;
      expect(isValidCampaign002Fields(run)).toBe(false);
    }
  });

  it('rejects invalid headhunter and evasion values', () => {
    const headhunter = completeRun();
    headhunter.scenarios.scenario1.headhunterDefeated = 'yes';
    expect(isValidCampaign002Fields(headhunter)).toBe(false);

    for (const evasionCounters of [4, -1, 1.5, '2', Number.NaN]) {
      const run = completeRun();
      run.scenarios.scenario2.evasionCounters = evasionCounters;
      expect(isValidCampaign002Fields(run)).toBe(false);
    }

    for (const evasionCounters of [0, 1, 2, 3, null]) {
      const run = completeRun();
      run.scenarios.scenario2.evasionCounters = evasionCounters;
      expect(isValidCampaign002Fields(run)).toBe(true);
    }
  });

  it('rejects invalid eliminated player numbers', () => {
    for (const eliminatedPlayers of [[0], [5], [1.5], [1, 1], ['1']]) {
      const run = completeRun();
      run.scenarios.scenario1.eliminatedPlayers = eliminatedPlayers;
      expect(isValidCampaign002Fields(run)).toBe(false);
    }
  });

  it('accepts valid unique healedPlayers lists in scenario entries', () => {
    for (const healedPlayers of [[1], [1, 2, 3, 4], [2, 4]]) {
      for (const key of ['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign002Fields(run)).toBe(true);
      }
    }
  });

  it('rejects invalid or duplicated healedPlayers lists', () => {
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
      for (const key of ['scenario2', 'scenario5'] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign002Fields(run)).toBe(false);
      }
    }
  });

  it('rejects purchased market cards with unknown catalog ids or duplicates across players', () => {
    const unknown = completeRun();
    unknown.players[0].purchasedMarketCards = [{ cardId: '99' }];
    expect(isValidCampaign002Fields(unknown)).toBe(false);

    const malformed = completeRun();
    malformed.players[0].purchasedMarketCards = [{}] as never;
    expect(isValidCampaign002Fields(malformed)).toBe(false);

    const notAnArray = completeRun();
    notAnArray.players[0].purchasedMarketCards = 'card' as never;
    expect(isValidCampaign002Fields(notAnArray)).toBe(false);

    const duplicated = completeRun();
    duplicated.players = [
      { ...duplicated.players[0], playerNumber: 1, purchasedMarketCards: [{ cardId: '1' }] },
      { ...duplicated.players[0], playerNumber: 2, playerName: 'Luis', purchasedMarketCards: [{ cardId: '1' }] },
    ];
    expect(isValidCampaign002Fields(duplicated)).toBe(false);
  });

  it('rejects invalid collection and artifact entries', () => {
    for (const cardsInCollection of [[''], ['   '], [42], 'Carta']) {
      const run = completeRun();
      run.cardsInCollection = cardsInCollection as never;
      expect(isValidCampaign002Fields(run)).toBe(false);
    }

    for (const galacticArtifacts of [['1'], ['99'], ['6', '6'], ['6', 42]]) {
      const run = completeRun();
      run.galacticArtifacts = galacticArtifacts as never;
      expect(isValidCampaign002Fields(run)).toBe(false);
    }
  });

  it('rejects invalid power gem values but accepts an absent hero', () => {
    const invalid = completeRun();
    invalid.hasPowerGemControl = 42 as never;
    expect(isValidCampaign002Fields(invalid)).toBe(false);

    const absentHero = completeRun();
    absentHero.hasPowerGemControl = 'Nadie';
    expect(isValidCampaign002Fields(absentHero)).toBe(true);
  });

  it('tolerates unknown extra fields', () => {
    const run = completeRun();
    (run as CampaignRun & Record<string, unknown>).extraUnknownField = 'kept';

    expect(isValidCampaign002Fields(run)).toBe(true);
  });
});
