import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign010Fields } from './validation';

type PlayerWithRec = CampaignRun['players'][number] & { heroeRec?: number };

function completeRun(): CampaignRun {
  const run = makeValidRun({
    runId: '010-VALIDATION-001',
    campaignId: '010',
    playerCount: 2,
    players: [
      { playerNumber: 1, ...makeValidNormalPlayer() },
      {
        playerNumber: 2,
        ...makeValidNormalPlayer({
          playerName: 'Tony',
          heroeId: 'IRMN',
          heroeName: 'Iron Man',
        }),
      },
    ],
    scenarios: {
      scenario205: {
        status: 'SUCCESSFUL',
        scenarioId: 205,
        isCompleted: true,
        assignedVillain: 'HAMMERHEAD',
        attemptState: 'ATTEMPT_1',
      },
      scenario206: {
        status: 'SUCCESSFUL',
        scenarioId: 206,
        isCompleted: true,
        assignedVillain: 'BULLSEYE',
        attemptState: 'ATTEMPT_2',
      },
      scenario207: {
        status: 'PENDING',
        scenarioId: 207,
        isCompleted: false,
        assignedVillain: 'ELECTRO',
        attemptState: 'FAILED',
      },
      scenario208: {
        status: 'SUCCESSFUL',
        scenarioId: 208,
        isCompleted: true,
        assignedVillain: 'PURPLE_MAN',
        attemptState: 'ATTEMPT_1',
      },
      scenario209: {
        status: 'SUCCESSFUL',
        scenarioId: 209,
        isCompleted: true,
        assignedVillain: 'TYPHOID_MARY',
        attemptState: 'ATTEMPT_1',
      },
    },
  });
  run.villainMode = 'RANDOM';
  run.kingpin = { isDefeated: false };
  run.removedCards = [{ type: 'ALLY', name: 'Rictor' }];
  run.trustEstablished = true;
  run.maryDefeated = false;
  return run;
}

describe('campaign 010 import validation', () => {
  it('accepts absent heroeRec, a complete run, partial objects and other campaigns', () => {
    expect(isValidCampaign010Fields(completeRun())).toBe(true);
    expect(isValidCampaign010Fields({ campaignId: '010' })).toBe(true);
    expect(isValidCampaign010Fields(null)).toBe(true);
    expect(isValidCampaign010Fields({ campaignId: '001', players: [{ heroeRec: 0 }] })).toBe(true);

    const otherCampaign = completeRun();
    otherCampaign.campaignId = '001';
    (otherCampaign.players[0] as PlayerWithRec).heroeRec = 0;
    expect(isValidCampaign010Fields(otherCampaign)).toBe(true);
  });

  it.each([1, 2, 5, 12])('accepts positive-integer heroeRec value %i on any player', (rec) => {
    const first = completeRun();
    (first.players[0] as PlayerWithRec).heroeRec = rec;
    expect(isValidCampaign010Fields(first)).toBe(true);

    const second = completeRun();
    (second.players[1] as PlayerWithRec).heroeRec = rec;
    expect(isValidCampaign010Fields(second)).toBe(true);

    const both = completeRun();
    (both.players[0] as PlayerWithRec).heroeRec = rec;
    (both.players[1] as PlayerWithRec).heroeRec = rec + 1;
    expect(isValidCampaign010Fields(both)).toBe(true);
  });

  it.each([
    0,
    -1,
    -5,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    '3',
    null,
    true,
    {},
  ])('rejects invalid heroeRec value %j on any player', (rec) => {
    const firstInvalid = completeRun();
    (firstInvalid.players[0] as PlayerWithRec).heroeRec = rec as never;
    expect(isValidCampaign010Fields(firstInvalid)).toBe(false);

    const secondInvalid = completeRun();
    (secondInvalid.players[1] as PlayerWithRec).heroeRec = rec as never;
    expect(isValidCampaign010Fields(secondInvalid)).toBe(false);
  });

  it('keeps existing campaign 010 validation rules intact', () => {
    const invalidMode = completeRun();
    invalidMode.villainMode = 'SEQUENTIAL' as never;
    expect(isValidCampaign010Fields(invalidMode)).toBe(false);

    const duplicateVillain = completeRun();
    duplicateVillain.scenarios.scenario206!.assignedVillain = 'HAMMERHEAD';
    expect(isValidCampaign010Fields(duplicateVillain)).toBe(false);

    const missingScenario = completeRun();
    delete missingScenario.scenarios.scenario209;
    expect(isValidCampaign010Fields(missingScenario)).toBe(false);

    const unknownScenario = completeRun();
    unknownScenario.scenarios.scenario210 = { status: 'PENDING' };
    expect(isValidCampaign010Fields(unknownScenario)).toBe(false);

    const completedWithoutVillain = completeRun();
    completedWithoutVillain.scenarios.scenario205!.assignedVillain = null;
    expect(isValidCampaign010Fields(completedWithoutVillain)).toBe(false);

    const failedAndCompleted = completeRun();
    failedAndCompleted.scenarios.scenario207!.isCompleted = true;
    expect(isValidCampaign010Fields(failedAndCompleted)).toBe(false);

    const invalidAttempt = completeRun();
    invalidAttempt.scenarios.scenario205!.attemptState = 'ATTEMPT_3' as never;
    expect(isValidCampaign010Fields(invalidAttempt)).toBe(false);

    const invalidKingpin = completeRun();
    invalidKingpin.kingpin = { isDefeated: 'yes' as never };
    expect(isValidCampaign010Fields(invalidKingpin)).toBe(false);

    const invalidMary = completeRun();
    invalidMary.maryDefeated = 1 as never;
    expect(isValidCampaign010Fields(invalidMary)).toBe(false);

    const untrimmedCard = completeRun();
    untrimmedCard.removedCards = [{ type: 'ALLY', name: ' Rictor ' }];
    expect(isValidCampaign010Fields(untrimmedCard)).toBe(false);

    const duplicateCard = completeRun();
    duplicateCard.removedCards = [
      { type: 'ALLY', name: 'Rictor' },
      { type: 'ALLY', name: 'Rictor' },
    ];
    expect(isValidCampaign010Fields(duplicateCard)).toBe(false);

    const tooLongCard = completeRun();
    tooLongCard.removedCards = [{ type: 'SUPPORT', name: 'x'.repeat(101) }];
    expect(isValidCampaign010Fields(tooLongCard)).toBe(false);

    const unknownExtra = completeRun() as CampaignRun & { extraUnknownField?: string };
    unknownExtra.extraUnknownField = 'kept';
    expect(isValidCampaign010Fields(unknownExtra)).toBe(true);
  });
});
