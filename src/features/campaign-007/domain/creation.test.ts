import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_007_SCENARIO_KEYS, REGULAR_MISSION_KEYS } from '../data/catalogs';
import { initializeCampaign007Run } from './creation';
import {
  readCampaignResult, readMission, readMissionForScenario, readOverseers,
} from './run-fields';

function pendingRun(): CampaignRun {
  return makeValidRun({
    campaignId: '007',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_007_SCENARIO_KEYS.map((key, index) => [
        key,
        { status: index === 0 ? 'CURRENT' : 'PENDING' },
      ]),
    ),
  });
}

describe('campaign 007 run creation', () => {
  it('assigns a regular mission to scenario 1 and Protect the Professor to scenario 5', () => {
    const run = pendingRun();
    const initialized = initializeCampaign007Run(run, () => 0);

    const scenario1 = readMissionForScenario(initialized, 1);
    expect(REGULAR_MISSION_KEYS).toContain(scenario1?.missionKey);
    expect(scenario1?.assignedScenario).toBe(1);

    expect(readMissionForScenario(initialized, 2)).toBeUndefined();
    expect(readMissionForScenario(initialized, 3)).toBeUndefined();
    expect(readMissionForScenario(initialized, 4)).toBeUndefined();

    const professor = readMission(initialized, 'PROTECT_PROFESSOR');
    expect(professor.assignedScenario).toBe(5);
    expect(professor.setNumber).toBe(5);
    expect(professor.isDefeated).toBe(false);
    expect(professor.isNotDefeated).toBe(false);
  });

  it('starts every Overseer undefeated and without a campaign result', () => {
    const initialized = initializeCampaign007Run(pendingRun(), () => 0);

    expect(readOverseers(initialized)).toEqual({
      MISTER_SINISTER: false,
      SHADOW_KING: false,
      ABYSS: false,
      SUGAR_MAN: false,
      MIKHAIL_RASPUTIN: false,
    });
    expect(initialized.campaignResult).toBeNull();
    expect(readCampaignResult(initialized)).toBeNull();
  });

  it('does not mutate the run it initializes', () => {
    const run = pendingRun();
    const before = structuredClone(run);

    initializeCampaign007Run(run, () => 0.99);

    expect(run).toEqual(before);
  });
});
