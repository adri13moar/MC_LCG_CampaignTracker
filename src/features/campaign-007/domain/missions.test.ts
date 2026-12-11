import { describe, expect, it } from 'vitest';

import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  CAMPAIGN_007_SCENARIO_KEYS, REGULAR_MISSION_KEYS, SIDE_MISSIONS,
} from '../data/catalogs';
import type { SideMissionKey } from '../data/catalogs';
import {
  assignMissionForScenario, setMissionAssignment, setMissionDefeated, setMissionNotDefeated,
} from './missions';
import { readMission, readMissionForScenario, unassignedMissionKeys } from './run-fields';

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
      missionKey: mission.missionKey, missionNameEs: mission.spanishName, setNumber: mission.setNumber,
      assignedScenario: null, isDefeated: false, isNotDefeated: false,
    })),
    overseers: {},
    campaignResult: null,
  });
}

type MutationResult = { ok: true; run: CampaignRun } | { ok: false; error: string };

function expectRun(result: MutationResult): CampaignRun {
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

describe('campaign 007 automatic mission assignment', () => {
  it('assigns one unassigned regular mission to the scenario without mutating the run', () => {
    const input = run007();
    const before = structuredClone(input);
    const run = expectRun(assignMissionForScenario(input, 2, () => 0));
    const mission = readMissionForScenario(run, 2);
    expect(REGULAR_MISSION_KEYS).toContain(mission?.missionKey);
    expect(mission?.assignedScenario).toBe(2);
    expect(unassignedMissionKeys(run)).not.toContain(mission?.missionKey);
    expect(input).toEqual(before);
  });

  it('always assigns Protect the Professor to scenario 5', () => {
    const run = expectRun(assignMissionForScenario(run007(), 5, () => 0.5));
    expect(readMissionForScenario(run, 5)?.missionKey).toBe('PROTECT_PROFESSOR');
    expect(readMission(run, 'PROTECT_PROFESSOR').assignedScenario).toBe(5);
  });

  it('never reassigns a mission that already belongs to a scenario', () => {
    const first = expectRun(assignMissionForScenario(run007(), 1, () => 0));
    const assignedKey = readMissionForScenario(first, 1)?.missionKey;
    const second = expectRun(assignMissionForScenario(first, 1, () => 0.99));
    expect(readMissionForScenario(second, 1)?.missionKey).toBe(assignedKey);
    expect(second).toEqual(first);
  });

  it('returns NO_MISSION_AVAILABLE when every regular mission is taken', () => {
    let run = run007();
    run = withMission(run, 'SEATTLE_CORE', 1);
    run = withMission(run, 'EVACUATE', 2);
    run = withMission(run, 'SEA_WALL', 3);
    // Duplicate keeps scenario 4 free so the regular pool, not the target, is empty.
    run = withMission(run, 'MISSING_MUTANTS', 1);
    expect(assignMissionForScenario(run, 4, () => 0)).toEqual({ ok: false, error: 'NO_MISSION_AVAILABLE' });
  });
});

describe('campaign 007 manual mission assignment', () => {
  it('reassigns a mission while its scenario is current and keeps the input intact', () => {
    const run = withMission(run007(), 'SEATTLE_CORE', 1);
    const before = structuredClone(run);
    const updated = expectRun(setMissionAssignment(run, 'SEATTLE_CORE', 2));
    expect(readMission(updated, 'SEATTLE_CORE').assignedScenario).toBe(2);
    expect(readMissionForScenario(updated, 1)).toBeUndefined();
    expect(run).toEqual(before);
  });

  it('rejects edits once the assigned scenario is no longer current', () => {
    const successful = withMission(
      run007(['SUCCESSFUL', 'PENDING', 'PENDING', 'PENDING', 'PENDING']), 'SEATTLE_CORE', 1,
    );
    expect(setMissionAssignment(successful, 'SEATTLE_CORE', 2)).toEqual({ ok: false, error: 'MISSION_LOCKED' });
    const pending = withMission(run007(), 'SEATTLE_CORE', 2);
    expect(setMissionAssignment(pending, 'SEATTLE_CORE', 3)).toEqual({ ok: false, error: 'MISSION_LOCKED' });
  });

  it('preserves the 1:1 relationship and the professor invariant', () => {
    const taken = withMission(withMission(run007(), 'SEATTLE_CORE', 1), 'EVACUATE', 2);
    expect(setMissionAssignment(taken, 'SEATTLE_CORE', 2)).toEqual({ ok: false, error: 'SCENARIO_TAKEN' });

    let professor = run007(['CURRENT', 'PENDING', 'PENDING', 'PENDING', 'CURRENT']);
    professor = withMission(professor, 'SEATTLE_CORE', 1);
    professor = withMission(professor, 'PROTECT_PROFESSOR', 5);
    expect(setMissionAssignment(professor, 'PROTECT_PROFESSOR', 4)).toEqual({ ok: false, error: 'PROFESSOR_FIXED' });
    expect(setMissionAssignment(professor, 'SEATTLE_CORE', 5)).toEqual({ ok: false, error: 'PROFESSOR_FIXED' });
  });
});

describe('campaign 007 mission results', () => {
  it('records mutually exclusive mission results', () => {
    const defeated = expectRun(
      setMissionDefeated(withMission(run007(), 'SEATTLE_CORE', 1, { isNotDefeated: true }), 'SEATTLE_CORE', true),
    );
    expect(readMission(defeated, 'SEATTLE_CORE').isDefeated).toBe(true);
    expect(readMission(defeated, 'SEATTLE_CORE').isNotDefeated).toBe(false);

    const notDefeated = expectRun(
      setMissionNotDefeated(withMission(run007(), 'SEATTLE_CORE', 1, { isDefeated: true }), 'SEATTLE_CORE', true),
    );
    expect(readMission(notDefeated, 'SEATTLE_CORE').isNotDefeated).toBe(true);
    expect(readMission(notDefeated, 'SEATTLE_CORE').isDefeated).toBe(false);
  });

  it('clears both flags when the value is false', () => {
    const defeatCleared = expectRun(
      setMissionDefeated(withMission(run007(), 'SEATTLE_CORE', 1, { isDefeated: true }), 'SEATTLE_CORE', false),
    );
    expect(readMission(defeatCleared, 'SEATTLE_CORE').isDefeated).toBe(false);
    expect(readMission(defeatCleared, 'SEATTLE_CORE').isNotDefeated).toBe(false);

    const notDefeatedCleared = expectRun(
      setMissionNotDefeated(withMission(run007(), 'SEATTLE_CORE', 1, { isNotDefeated: true }), 'SEATTLE_CORE', false),
    );
    expect(readMission(notDefeatedCleared, 'SEATTLE_CORE').isDefeated).toBe(false);
    expect(readMission(notDefeatedCleared, 'SEATTLE_CORE').isNotDefeated).toBe(false);
  });

  it('rejects result edits once the mission scenario is resolved', () => {
    const run = withMission(
      run007(['SUCCESSFUL', 'PENDING', 'PENDING', 'PENDING', 'PENDING']), 'SEATTLE_CORE', 1,
    );
    expect(setMissionDefeated(run, 'SEATTLE_CORE', true)).toEqual({ ok: false, error: 'MISSION_LOCKED' });
    expect(setMissionNotDefeated(run, 'SEATTLE_CORE', true)).toEqual({ ok: false, error: 'MISSION_LOCKED' });
  });
});
