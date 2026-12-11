import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { PROFESSOR_MISSION_KEY } from '../data/catalogs';
import type { SideMissionKey } from '../data/catalogs';
import {
  missionEditable,
  readMission,
  readMissionForScenario,
  readSideMissions,
  unassignedMissionKeys,
} from './run-fields';

export type MissionError =
  | 'MISSION_LOCKED'
  | 'SCENARIO_TAKEN'
  | 'PROFESSOR_FIXED'
  | 'NO_MISSION_AVAILABLE';

export type MissionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: MissionError };

/** Rewrites the five-mission table with the change applied, never mutating the input. */
function updateMission(
  run: CampaignRun,
  missionKey: SideMissionKey,
  update: (mission: ReturnType<typeof readMission>) => void,
): CampaignRun {
  const next = structuredClone(run);
  const missions = readSideMissions(next);
  const mission = missions.find((entry) => entry.missionKey === missionKey);
  if (mission === undefined) throw new Error(`Unknown mission ${missionKey}`);
  update(mission);
  next.sideMissions = missions;
  return next;
}

/** Assigns a side mission to a scenario that does not hold one yet. */
export function assignMissionForScenario(
  run: CampaignRun,
  scenarioNumber: number,
  random: () => number = Math.random,
): MissionResult {
  const existing = readMissionForScenario(run, scenarioNumber);
  if (existing !== undefined) return { ok: true, run: structuredClone(run) };

  if (scenarioNumber === 5) {
    return {
      ok: true,
      run: updateMission(run, PROFESSOR_MISSION_KEY, (mission) => {
        mission.assignedScenario = 5;
      }),
    };
  }

  const available = unassignedMissionKeys(run);
  if (available.length === 0) return { ok: false, error: 'NO_MISSION_AVAILABLE' };
  const index = Math.min(available.length - 1, Math.floor(random() * available.length));
  return {
    ok: true,
    run: updateMission(run, available[index], (mission) => {
      mission.assignedScenario = scenarioNumber;
    }),
  };
}

/** Manual correction of `assignedScenario`, limited to a current mission scenario. */
export function setMissionAssignment(
  run: CampaignRun,
  missionKey: SideMissionKey,
  scenarioNumber: number,
): MissionResult {
  const mission = readMission(run, missionKey);
  if (!missionEditable(run, mission)) return { ok: false, error: 'MISSION_LOCKED' };

  if (missionKey === PROFESSOR_MISSION_KEY && scenarioNumber !== 5) {
    return { ok: false, error: 'PROFESSOR_FIXED' };
  }
  if (missionKey !== PROFESSOR_MISSION_KEY && scenarioNumber === 5) {
    return { ok: false, error: 'PROFESSOR_FIXED' };
  }
  if (mission.assignedScenario === scenarioNumber) return { ok: true, run: structuredClone(run) };

  const occupant = readMissionForScenario(run, scenarioNumber);
  if (occupant !== undefined) return { ok: false, error: 'SCENARIO_TAKEN' };

  return {
    ok: true,
    run: updateMission(run, missionKey, (entry) => {
      entry.assignedScenario = scenarioNumber;
    }),
  };
}

function setMissionResult(
  run: CampaignRun,
  missionKey: SideMissionKey,
  field: 'isDefeated' | 'isNotDefeated',
  value: boolean,
): MissionResult {
  const mission = readMission(run, missionKey);
  if (!missionEditable(run, mission)) return { ok: false, error: 'MISSION_LOCKED' };

  return {
    ok: true,
    run: updateMission(run, missionKey, (entry) => {
      entry.isDefeated = field === 'isDefeated' && value;
      entry.isNotDefeated = field === 'isNotDefeated' && value;
    }),
  };
}

export function setMissionDefeated(
  run: CampaignRun,
  missionKey: SideMissionKey,
  value: boolean,
): MissionResult {
  return setMissionResult(run, missionKey, 'isDefeated', value);
}

export function setMissionNotDefeated(
  run: CampaignRun,
  missionKey: SideMissionKey,
  value: boolean,
): MissionResult {
  return setMissionResult(run, missionKey, 'isNotDefeated', value);
}
