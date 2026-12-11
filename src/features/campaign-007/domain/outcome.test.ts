import { describe, expect, it } from 'vitest';

import type { CampaignRun, Difficulty, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import {
  TODAY, makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_007_SCENARIO_KEYS, SIDE_MISSIONS } from '../data/catalogs';
import { applyCampaign007Outcome, scenario5ResultOptions } from './outcome';
import { readMission } from './run-fields';

const INITIAL: ScenarioStatus[] = ['SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'CURRENT'];

function run007(
  professor: { isDefeated?: boolean; isNotDefeated?: boolean } = {},
  difficulty: Difficulty = 'NORMAL',
  statuses: ScenarioStatus[] = INITIAL,
): CampaignRun {
  return makeValidRun({
    campaignId: '007',
    playerCount: 1,
    players: [
      {
        playerNumber: 1,
        ...(difficulty === 'EXPERT' ? makeValidExpertPlayer() : makeValidNormalPlayer()),
      },
    ],
    campaignDifficulty: difficulty,
    scenarios: Object.fromEntries(
      CAMPAIGN_007_SCENARIO_KEYS.map((key, index) => [key, { status: statuses[index] }]),
    ),
    sideMissions: SIDE_MISSIONS.map((mission) => ({
      missionKey: mission.missionKey,
      missionNameEs: mission.spanishName,
      setNumber: mission.setNumber,
      assignedScenario: mission.missionKey === 'PROTECT_PROFESSOR' ? 5 : null,
      isDefeated: mission.missionKey === 'PROTECT_PROFESSOR' && professor.isDefeated === true,
      isNotDefeated:
        mission.missionKey === 'PROTECT_PROFESSOR' && professor.isNotDefeated === true,
    })),
    overseers: {},
    campaignResult: null,
  });
}

describe('campaign 007 scenario 5 result gate', () => {
  it('offers SUCCESSFUL when Protect the Professor was defeated', () => {
    expect(scenario5ResultOptions(run007({ isDefeated: true }))).toEqual(['SUCCESSFUL']);
  });

  it('offers FAILED when Protect the Professor was not defeated', () => {
    expect(scenario5ResultOptions(run007({ isNotDefeated: true }))).toEqual(['FAILED']);
  });

  it('offers no result while Protect the Professor has no result recorded', () => {
    expect(scenario5ResultOptions(run007())).toEqual([]);
  });
});

describe('campaign 007 campaign outcome', () => {
  it('marks the campaign completed after a successful scenario 5', () => {
    const run = run007({ isDefeated: true });
    const updated = applyCampaign007Outcome(run, 'scenario5', 'SUCCESSFUL', TODAY);

    expect(updated.status).toBe('COMPLETED');
    expect(updated.campaignResult).toBe('WIN');
    expect(updated.endDate).toBe(TODAY);
    expect(run.status).toBe('IN_PROGRESS');
    expect(run.campaignResult).toBeNull();
    expect(run.endDate).toBeNull();
  });

  it.each(['NORMAL', 'EXPERT'] as const)(
    'marks the campaign lost after a failed scenario 5 in %s difficulty',
    (difficulty) => {
      const run = run007({ isNotDefeated: true }, difficulty);
      const updated = applyCampaign007Outcome(run, 'scenario5', 'FAILED', TODAY);

      expect(updated.status).toBe('LOST');
      expect(updated.campaignResult).toBe('LOST');
      expect(updated.endDate).toBe(TODAY);
      expect(readMission(updated, 'PROTECT_PROFESSOR').isNotDefeated).toBe(true);
    },
  );

  it('leaves the run unchanged for scenarios 1 to 4', () => {
    const run = run007({ isDefeated: true });
    expect(applyCampaign007Outcome(run, 'scenario1', 'SUCCESSFUL', TODAY)).toEqual(run);
    expect(applyCampaign007Outcome(run, 'scenario4', 'FAILED', TODAY)).toEqual(run);
  });
});
