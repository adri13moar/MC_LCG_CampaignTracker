import { describe, expect, it } from 'vitest';

import type {
  CampaignRun,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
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

function run007(
  statuses: ScenarioStatus[] = INITIAL,
  healedPlayers: Readonly<Record<string, number[]>> = {},
): CampaignRun {
  const scenarios = Object.fromEntries(
    CAMPAIGN_007_SCENARIO_KEYS.map((key, index): [string, ScenarioEntry] => {
      const entry: ScenarioEntry = { status: statuses[index] };
      const healed = healedPlayers[key];
      if (healed !== undefined) entry.healedPlayers = healed;
      return [key, entry];
    }),
  );
  return makeValidRun({
    campaignId: '007',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios,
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

  it('clears healedPlayers on the reverted target and later reset scenarios in a full revert', () => {
    const run = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING'],
      { scenario1: [2], scenario2: [1], scenario3: [1, 2] },
    );
    const before = structuredClone(run);
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario2', 'PENDING'));

    expect(updated.scenarios.scenario2.status).toBe('CURRENT');
    expect(updated.scenarios.scenario2.healedPlayers).toEqual([]);
    expect(updated.scenarios.scenario3.status).toBe('PENDING');
    expect(updated.scenarios.scenario3.healedPlayers).toEqual([]);
    expect(updated.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(updated.scenarios.scenario1.healedPlayers).toEqual([2]);
    expect(run).toEqual(before);
  });

  it('clears healedPlayers on every reset scenario including scenario 5 during a full revert', () => {
    const run = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'CURRENT'],
      {
        scenario1: [1],
        scenario2: [2],
        scenario3: [1],
        scenario4: [2],
        scenario5: [1, 2],
      },
    );
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario1', 'PENDING'));

    for (const key of CAMPAIGN_007_SCENARIO_KEYS) {
      expect(updated.scenarios[key].healedPlayers, key).toEqual([]);
    }
    expect(updated.scenarios.scenario1.status).toBe('CURRENT');
    expect(updated.scenarios.scenario5.status).toBe('PENDING');
  });

  it('preserves the reopened target healedPlayers while clearing later current scenarios', () => {
    const run = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING'],
      { scenario1: [2], scenario2: [1, 2], scenario3: [1] },
    );
    const before = structuredClone(run);
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario2', 'CURRENT'));

    expect(updated.scenarios.scenario2.status).toBe('CURRENT');
    expect(updated.scenarios.scenario2.healedPlayers).toEqual([1, 2]);
    expect(updated.scenarios.scenario3.status).toBe('PENDING');
    expect(updated.scenarios.scenario3.healedPlayers).toEqual([]);
    expect(updated.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(updated.scenarios.scenario1.healedPlayers).toEqual([2]);
    expect(run).toEqual(before);
  });

  it('clears healedPlayers on later failed scenarios reset during a reopen', () => {
    const run = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'CURRENT', 'FAILED', 'PENDING'],
      { scenario2: [1, 2], scenario3: [2], scenario4: [1] },
    );
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario2', 'CURRENT'));

    expect(updated.scenarios.scenario2.status).toBe('CURRENT');
    expect(updated.scenarios.scenario2.healedPlayers).toEqual([1, 2]);
    expect(updated.scenarios.scenario3.status).toBe('PENDING');
    expect(updated.scenarios.scenario3.healedPlayers).toEqual([]);
    expect(updated.scenarios.scenario4.status).toBe('PENDING');
    expect(updated.scenarios.scenario4.healedPlayers).toEqual([]);
  });

  it('clears scenario 5 healedPlayers when reopening resets it to pending', () => {
    const run = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'CURRENT'],
      { scenario4: [1], scenario5: [2] },
    );
    const updated = expectRun(revertCampaign007Scenario(run, 'scenario4', 'CURRENT'));

    expect(updated.scenarios.scenario4.status).toBe('CURRENT');
    expect(updated.scenarios.scenario4.healedPlayers).toEqual([1]);
    expect(updated.scenarios.scenario5.status).toBe('PENDING');
    expect(updated.scenarios.scenario5.healedPlayers).toEqual([]);
  });

  it.each([
    ['SUCCESSFUL', 'COMPLETED', 'WIN', 'CURRENT'],
    ['FAILED', 'LOST', 'LOST', 'PENDING'],
  ] as const)(
    'preserves scenario 5 healedPlayers when reverting a %s scenario 5 to current',
    (scenarioStatus, runStatus, campaignResult, mode) => {
      const run = run007(
        ['SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', scenarioStatus],
        { scenario5: [1, 2] },
      );
      run.status = runStatus;
      run.campaignResult = campaignResult;
      run.endDate = TODAY;
      const before = structuredClone(run);
      const updated = expectRun(revertCampaign007Scenario(run, 'scenario5', mode));

      expect(updated.scenarios.scenario5.status).toBe('CURRENT');
      expect(updated.scenarios.scenario5.healedPlayers).toEqual([1, 2]);
      expect(run).toEqual(before);
    },
  );
});
