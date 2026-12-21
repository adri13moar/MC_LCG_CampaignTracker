import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign005Fields } from './validation';

type Run005 = CampaignRun & Record<string, unknown>;

function completeRun(): Run005 {
  const run = makeValidRun({
    campaignId: '005',
    playerCount: 2,
    players: [
      { playerNumber: 1, ...makeValidNormalPlayer() },
      { playerNumber: 2, ...makeValidNormalPlayer({ heroeName: 'Iron Man' }) },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  }) as Run005;
  run.players[0].role = 'BRAWLER';
  run.players[0].roleAspects = ['Aggression', 'Protection'];
  run.players[0].roleUpgradesUsed = { 1: [176, 177] };
  run.players[1].role = 'DEFENDER';
  run.players[1].roleAspects = ['Justice', 'Protection'];
  run.scenarioDefeats = { scaredPoliceDefeated: true };
  run.futurePastEncounterDeck = { 1: ['NIMROD'], 2: ['BASTION'] };
  run.futurePastVictoryDisplay = { nimrodInVictoryDisplay: true };
  run.jubileeState = { scenario2InPlay: true, scenario3Removed: true };
  run.capturedAllies = { scenario2CapturedAllies: ['RICTOR'], scenario3RemovedAllies: 'Aliado' };
  run.scenarios.scenario2.healedPlayers = [1];
  return run;
}

describe('campaign 005 import validation', () => {
  it('accepts absent fields, a complete run and other campaigns', () => {
    expect(isValidCampaign005Fields(makeValidRun({ campaignId: '005' }))).toBe(true);
    expect(isValidCampaign005Fields(completeRun())).toBe(true);
    expect(isValidCampaign005Fields({ campaignId: '005' })).toBe(true);

    const other = makeValidRun({ campaignId: '001' }) as Run005;
    other.players[0].role = 'UNKNOWN' as never;
    other.futurePastEncounterDeck = { 1: 'UNKNOWN' as never };
    expect(isValidCampaign005Fields(other)).toBe(true);
  });

  it('rejects unknown and duplicate roles and invalid aspects', () => {
    const unknown = completeRun();
    unknown.players[0].role = 'UNKNOWN' as never;
    expect(isValidCampaign005Fields(unknown)).toBe(false);

    const duplicate = completeRun();
    duplicate.players[1].role = 'BRAWLER';
    expect(isValidCampaign005Fields(duplicate)).toBe(false);

    const aspects = completeRun();
    aspects.players[0].roleAspects = ['Unknown'];
    expect(isValidCampaign005Fields(aspects)).toBe(false);
  });

  it('rejects upgrade cards outside the role, duplicates, more than five and invalid scenario keys', () => {
    const outside = completeRun();
    outside.players[0].roleUpgradesUsed = { 1: [190] };
    expect(isValidCampaign005Fields(outside)).toBe(false);

    const duplicate = completeRun();
    duplicate.players[0].roleUpgradesUsed = { 1: [176, 176] };
    expect(isValidCampaign005Fields(duplicate)).toBe(false);

    const tooMany = completeRun();
    tooMany.players[0].roleUpgradesUsed = { 1: [176, 177, 178, 179, 180, 181] };
    expect(isValidCampaign005Fields(tooMany)).toBe(false);

    const key = completeRun();
    key.players[0].roleUpgradesUsed = { 6: [176] };
    expect(isValidCampaign005Fields(key)).toBe(false);
  });

  it('accepts multiple cards per scenario and legacy single-card values', () => {
    const multiple = completeRun();
    multiple.futurePastEncounterDeck = { 1: ['NIMROD', 'BASTION'] };
    expect(isValidCampaign005Fields(multiple)).toBe(true);

    const sameAcrossScenarios = completeRun();
    sameAcrossScenarios.futurePastEncounterDeck = { 1: ['NIMROD'], 2: ['NIMROD'] };
    expect(isValidCampaign005Fields(sameAcrossScenarios)).toBe(true);

    const legacy = completeRun();
    legacy.futurePastEncounterDeck = { 1: 'NIMROD' };
    expect(isValidCampaign005Fields(legacy)).toBe(true);
  });

  it('rejects invalid Future Past assignments', () => {
    const unknown = completeRun();
    unknown.futurePastEncounterDeck = { 1: ['UNKNOWN' as never] };
    expect(isValidCampaign005Fields(unknown)).toBe(false);

    const duplicate = completeRun();
    duplicate.futurePastEncounterDeck = { 1: ['NIMROD', 'NIMROD'] };
    expect(isValidCampaign005Fields(duplicate)).toBe(false);

    const key = completeRun();
    key.futurePastEncounterDeck = { 6: ['NIMROD'] };
    expect(isValidCampaign005Fields(key)).toBe(false);
  });

  it('rejects invalid boolean flags, allies and notes', () => {
    const defeat = completeRun();
    defeat.scenarioDefeats = { scaredPoliceDefeated: 'yes' as never };
    expect(isValidCampaign005Fields(defeat)).toBe(false);

    const jubilee = completeRun();
    jubilee.jubileeState = { scenario3Removed: 1 as never };
    expect(isValidCampaign005Fields(jubilee)).toBe(false);

    const ally = completeRun();
    ally.capturedAllies = { scenario2CapturedAllies: ['UNKNOWN' as never] };
    expect(isValidCampaign005Fields(ally)).toBe(false);

    const duplicateAlly = completeRun();
    duplicateAlly.capturedAllies = { scenario2CapturedAllies: ['RICTOR', 'RICTOR'] };
    expect(isValidCampaign005Fields(duplicateAlly)).toBe(false);

    const note = completeRun();
    note.capturedAllies = { scenario3RemovedAllies: 42 as never };
    expect(isValidCampaign005Fields(note)).toBe(false);
  });

  it('accepts valid unique healedPlayers lists on every scenario entry', () => {
    for (const healedPlayers of [[], [1], [1, 2, 3, 4], [2, 4]]) {
      for (const key of [
        'scenario1',
        'scenario2',
        'scenario3',
        'scenario4',
        'scenario5',
      ] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign005Fields(run)).toBe(true);
      }
    }
  });

  it('rejects invalid or duplicated healedPlayers lists on every scenario entry', () => {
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
      for (const key of [
        'scenario1',
        'scenario2',
        'scenario3',
        'scenario4',
        'scenario5',
      ] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign005Fields(run)).toBe(false);
      }
    }
  });

  it('tolerates unknown extra fields', () => {
    const run = completeRun();
    run.extraUnknownField = 'kept';
    expect(isValidCampaign005Fields(run)).toBe(true);
  });
});
