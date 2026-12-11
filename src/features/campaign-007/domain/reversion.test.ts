import { describe, expect, it } from 'vitest';

import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import {
  TODAY, makeValidNormalPlayer, makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import {
  CAMPAIGN_007_SCENARIO_KEYS, SIDE_MISSIONS,
} from '../data/catalogs';
import type { SideMissionKey } from '../data/catalogs';
import { revertCampaign007Scenario } from './reversion';
import { readMission } from './run-fields';

const INITIAL: ScenarioStatus[] = ['CURRENT', 'PENDING', 'PENDING', 'PENDING', 'PENDING'];

function run007(statuses: ScenarioStatus[] = INITIAL): CampaignRun {
  return makeValidRun({
    campaignId: '007',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_007_SCENARIO_KEYS.map((key, index) => [key, { status: statuses[index] }]),
    ),
    sideMissions: SIDE_MISSIONS.map((mission) => ({
      missionKey: mission.missionKey,
      missionNameEs: mission.spanishName,
      setNumber: mission.setNumber,
      assignedScenario: null,
      isDefeated: false,
      isNotDefeated: false,
    })),
    overseers: {},
    campaignResult: null,
  });
}

type ReversionResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

function expectRun(result: ReversionResult): CampaignRun {
  if (!result.ok) throw new Error(result.error);
  return result.run;
}

function withMission(
  run: CampaignRun,
  key: SideMissionKey,
  scenario: number | null,
  result: { isDefeated?: boolean; isNotDefeated?: boolean } = {},
): CampaignRun {
  const next = structuredClone(run);
  const mission = next.sideMissions?.find((entry) => entry.missionKey === key);
  if (mission === undefined) throw new Error(`fixture mission ${key} missing`);
  mission.assignedScenario = scenario;
  mission.isDefeated = result.isDefeated ?? false;
  mission.isNotDefeated = result.isNotDefeated ?? false;
  return next;
}

function progressed(): CampaignRun {
  let run = run007(['SUCCESSFUL', 'SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING']);
  run = withMission(run, 'SEATTLE_CORE', 1, { isDefeated: true });
  run = withMission(run, 'EVACUATE', 2, { isNotDefeated: true });
  run = withMission(run, 'SEA_WALL', 3);
  run = withMission(run, 'PROTECT_PROFESSOR', 5);
  return run;
}

function finishedRun(status: 'COMPLETED' | 'LOST'): CampaignRun {
  const won = status === 'COMPLETED';
  let run = run007([
    'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', won ? 'SUCCESSFUL' : 'FAILED',
  ]);
  run.status = status;
  run.campaignResult = won ? 'WIN' : 'LOST';
  run.endDate = TODAY;
  run = withMission(run, 'SEATTLE_CORE', 1);
  run = withMission(run, 'EVACUATE', 2);
  run = withMission(run, 'SEA_WALL', 3);
  run = withMission(run, 'MISSING_MUTANTS', 4);
  return withMission(
    run,
    'PROTECT_PROFESSOR',
    5,
    won ? { isDefeated: true } : { isNotDefeated: true },
  );
}

describe('campaign 007 scenario reversion', () => {
  it('reverts to pending, unassigning cascaded missions and keeping earlier ones', () => {
    const run = progressed();
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario2', 'PENDING'));

    expect(updated.scenarios.scenario2.status).toBe('CURRENT');
    expect(updated.scenarios.scenario3.status).toBe('PENDING');
    expect(readMission(updated, 'SEA_WALL').assignedScenario).toBeNull();
    expect(readMission(updated, 'SEA_WALL').isDefeated).toBe(false);
    expect(readMission(updated, 'SEA_WALL').isNotDefeated).toBe(false);

    expect(updated.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(readMission(updated, 'SEATTLE_CORE').assignedScenario).toBe(1);
    expect(readMission(updated, 'SEATTLE_CORE').isDefeated).toBe(true);
    expect(updated.scenarios.scenario4.status).toBe('PENDING');
    expect(updated.scenarios.scenario5.status).toBe('PENDING');
    expect(readMission(updated, 'PROTECT_PROFESSOR').assignedScenario).toBe(5);

    expect(run.scenarios.scenario3.status).toBe('CURRENT');
    expect(readMission(run, 'SEA_WALL').assignedScenario).toBe(3);
  });

  it('reopens a successful scenario keeping its mission and results', () => {
    const updated = expectRun(revertCampaign007Scenario(progressed(), 'scenario2', 'CURRENT'));

    expect(updated.scenarios.scenario2.status).toBe('CURRENT');
    expect(readMission(updated, 'EVACUATE').assignedScenario).toBe(2);
    expect(readMission(updated, 'EVACUATE').isNotDefeated).toBe(true);
    expect(readMission(updated, 'EVACUATE').isDefeated).toBe(false);

    expect(updated.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(readMission(updated, 'SEATTLE_CORE').assignedScenario).toBe(1);
    expect(readMission(updated, 'SEATTLE_CORE').isDefeated).toBe(true);
  });

  it.each([
    ['COMPLETED', 'CURRENT'],
    ['LOST', 'PENDING'],
  ] as const)(
    'reverting a %s scenario 5 returns the run to in progress and keeps the professor result',
    (status, mode) => {
      const run = finishedRun(status);
      const before = readMission(run, 'PROTECT_PROFESSOR');
      const updated = expectRun(revertCampaign007Scenario(run, 'scenario5', mode));

      expect(updated.status).toBe('IN_PROGRESS');
      expect(updated.campaignResult).toBeNull();
      expect(updated.endDate).toBeNull();
      expect(updated.scenarios.scenario5.status).toBe('CURRENT');
      expect(updated.scenarios.scenario4.status).toBe('SUCCESSFUL');

      const professor = readMission(updated, 'PROTECT_PROFESSOR');
      expect(professor.assignedScenario).toBe(5);
      expect(professor.isDefeated).toBe(before.isDefeated);
      expect(professor.isNotDefeated).toBe(before.isNotDefeated);
    },
  );
});
