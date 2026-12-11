import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  OVERSEERS,
  OVERSEER_KEYS,
  PROFESSOR_MISSION_KEY,
  REGULAR_MISSION_KEYS,
  SIDE_MISSIONS,
  SIDE_MISSION_KEYS,
} from '../data/catalogs';
import type { OverseerKey, SideMissionKey } from '../data/catalogs';

export type CampaignResult = 'WIN' | 'LOST' | null;

export interface SideMissionProgress {
  missionKey: SideMissionKey;
  missionNameEs: string;
  setNumber: number;
  assignedScenario: number | null;
  isDefeated: boolean;
  isNotDefeated: boolean;
}

export interface Campaign007RunFields {
  campaignResult?: CampaignResult;
  sideMissions?: SideMissionProgress[];
  overseers?: Partial<Record<OverseerKey, boolean>>;
}

type RunFields = Campaign007RunFields & { scenarios?: CampaignRun['scenarios'] };

/** The five missions in source order, defaulting every missing field. */
export function readSideMissions(run: Campaign007RunFields): SideMissionProgress[] {
  const stored = Array.isArray(run.sideMissions) ? run.sideMissions : [];
  return SIDE_MISSIONS.map((definition) => {
    const entry = stored.find((mission) => mission?.missionKey === definition.missionKey);
    return {
      missionKey: definition.missionKey,
      missionNameEs: definition.spanishName,
      setNumber: definition.setNumber,
      assignedScenario:
        typeof entry?.assignedScenario === 'number' ? entry.assignedScenario : null,
      isDefeated: entry?.isDefeated === true,
      isNotDefeated: entry?.isNotDefeated === true,
    };
  });
}

export function readMission(
  run: Campaign007RunFields,
  missionKey: SideMissionKey,
): SideMissionProgress {
  const mission = readSideMissions(run).find((entry) => entry.missionKey === missionKey);
  if (mission === undefined) throw new Error(`Unknown mission ${missionKey}`);
  return mission;
}

export function readCampaignResult(run: Campaign007RunFields): CampaignResult {
  return run.campaignResult === 'WIN' || run.campaignResult === 'LOST' ? run.campaignResult : null;
}

export function readOverseers(run: Campaign007RunFields): Record<OverseerKey, boolean> {
  const stored = run.overseers ?? {};
  return Object.fromEntries(
    OVERSEER_KEYS.map((key) => [key, stored[key] === true]),
  ) as Record<OverseerKey, boolean>;
}

export function readOverseerDefeated(run: Campaign007RunFields, key: OverseerKey): boolean {
  return readOverseers(run)[key];
}

/** The mission assigned to a scenario number, if any. */
export function readMissionForScenario(
  run: Campaign007RunFields,
  scenarioNumber: number,
): SideMissionProgress | undefined {
  return readSideMissions(run).find((mission) => mission.assignedScenario === scenarioNumber);
}

/** Regular missions still available for assignment. */
export function unassignedMissionKeys(run: Campaign007RunFields): SideMissionKey[] {
  const missions = readSideMissions(run);
  return REGULAR_MISSION_KEYS.filter(
    (key) => missions.find((mission) => mission.missionKey === key)?.assignedScenario == null,
  );
}

/** Scenario numbers that currently hold a mission. */
export function assignedScenarioNumbers(run: Campaign007RunFields): number[] {
  return readSideMissions(run)
    .map((mission) => mission.assignedScenario)
    .filter((value): value is number => typeof value === 'number');
}

/** The scenario status for a mission's assigned scenario. */
export function missionScenarioStatus(
  run: RunFields,
  mission: SideMissionProgress,
): CampaignRun['scenarios'][string]['status'] | undefined {
  if (mission.assignedScenario === null) return undefined;
  return run.scenarios?.[`scenario${mission.assignedScenario}`]?.status;
}

/** True when the mission's own scenario is the current one. */
export function missionEditable(run: RunFields, mission: SideMissionProgress): boolean {
  return missionScenarioStatus(run, mission) === 'CURRENT';
}

export function professorMission(run: Campaign007RunFields): SideMissionProgress {
  return readMission(run, PROFESSOR_MISSION_KEY);
}

export { SIDE_MISSION_KEYS, OVERSEERS };
