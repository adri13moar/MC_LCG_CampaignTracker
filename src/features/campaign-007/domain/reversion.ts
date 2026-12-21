import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_007_SCENARIO_KEYS, PROFESSOR_MISSION_KEY } from '../data/catalogs';
import { readSideMissions } from './run-fields';

export type ReversionMode = 'PENDING' | 'CURRENT';

export type ReversionError =
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_RESOLVED'
  | 'NOT_LAST_SUCCESSFUL';

export type ReversionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: ReversionError };

export function isLastSuccessful007Scenario(run: CampaignRun, key: string): boolean {
  const index = CAMPAIGN_007_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return false;
  return CAMPAIGN_007_SCENARIO_KEYS.slice(index + 1).every(
    (laterKey) => run.scenarios[laterKey]?.status !== 'SUCCESSFUL',
  );
}

/** Clears the mission of a scenario; the professor mission always stays on scenario 5. */
function resetMissionForScenario(
  run: CampaignRun,
  scenarioNumber: number,
  keepAssignment: boolean,
): void {
  const missions = readSideMissions(run);
  const mission = missions.find((entry) => entry.assignedScenario === scenarioNumber);
  if (mission === undefined) return;
  if (!keepAssignment && mission.missionKey !== PROFESSOR_MISSION_KEY) {
    mission.assignedScenario = null;
  }
  mission.isDefeated = false;
  mission.isNotDefeated = false;
  run.sideMissions = missions;
}

function clearCampaignOutcome(run: CampaignRun): void {
  run.status = 'IN_PROGRESS';
  run.campaignResult = null;
  run.endDate = null;
}

export function revertCampaign007Scenario(
  run: CampaignRun,
  key: string,
  mode: ReversionMode,
): ReversionResult {
  const index = CAMPAIGN_007_SCENARIO_KEYS.indexOf(key);
  const entry = index < 0 ? undefined : run.scenarios[key];
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };

  if (key === 'scenario5') {
    if (entry.status !== 'SUCCESSFUL' && entry.status !== 'FAILED') {
      return { ok: false, error: 'SCENARIO_NOT_RESOLVED' };
    }
    const next = structuredClone(run);
    next.scenarios[key].status = 'CURRENT';
    clearCampaignOutcome(next);
    return { ok: true, run: next };
  }

  if (entry.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_RESOLVED' };
  }
  if (mode === 'CURRENT' && !isLastSuccessful007Scenario(run, key)) {
    return { ok: false, error: 'NOT_LAST_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  const first = mode === 'PENDING' ? index : index + 1;
  for (let position = first; position < CAMPAIGN_007_SCENARIO_KEYS.length; position += 1) {
    const currentKey = CAMPAIGN_007_SCENARIO_KEYS[position];
    const current = next.scenarios[currentKey];
    if (current === undefined) continue;

    if (position === index) {
      // The replayed scenario keeps its mission but resets the recorded result.
      if (mode === 'PENDING') current.healedPlayers = [];
      resetMissionForScenario(next, position + 1, true);
      continue;
    }

    if (mode === 'CURRENT') {
      if (current.status !== 'CURRENT' && current.status !== 'FAILED') continue;
    } else if (current.status === 'PENDING') {
      continue;
    }

    current.healedPlayers = [];
    resetMissionForScenario(next, position + 1, false);
    current.status = 'PENDING';
    if (currentKey === 'scenario5') clearCampaignOutcome(next);
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}
