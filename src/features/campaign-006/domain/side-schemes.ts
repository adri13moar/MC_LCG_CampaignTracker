import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { readPlayerSideSchemes } from './run-fields';

export type SideSchemeError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCHEME'
  | 'SCHEME_LOCKED'
  | 'SCENARIO_NOT_CURRENT'
  | 'SCHEME_NOT_ASSIGNED';

export type SideSchemeResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: SideSchemeError };

function scenarioEditable(run: CampaignRun, scenarioNumber: number | null): boolean {
  if (scenarioNumber === null) return false;
  return run.scenarios[`scenario${scenarioNumber}`]?.status === 'CURRENT';
}

export function setSideSchemeScenario(
  run: CampaignRun,
  index: number,
  scenarioNumber: number | null,
): SideSchemeResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const rows = readPlayerSideSchemes(run);
  const row = rows[index];
  if (row === undefined) return { ok: false, error: 'UNKNOWN_SCHEME' };
  if (row.isLocked) return { ok: false, error: 'SCHEME_LOCKED' };

  if (scenarioNumber === null) {
    if (row.chosenScenario !== null && !scenarioEditable(run, row.chosenScenario)) {
      return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
    }
  } else {
    if (!Number.isInteger(scenarioNumber) || scenarioNumber < 1 || scenarioNumber > 5) {
      return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
    }
    if (!scenarioEditable(run, scenarioNumber)) {
      return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
    }
    if (row.chosenScenario !== null && !scenarioEditable(run, row.chosenScenario)) {
      return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
    }
  }

  const next = structuredClone(run);
  const nextRows = readPlayerSideSchemes(next);
  nextRows[index] = {
    ...row,
    chosenScenario: scenarioNumber,
    isAchieved: scenarioNumber === null ? false : row.isAchieved,
  };
  next.playerSideSchemes = nextRows;
  return { ok: true, run: next };
}

export function setSideSchemeAchieved(
  run: CampaignRun,
  index: number,
  isAchieved: boolean,
): SideSchemeResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const rows = readPlayerSideSchemes(run);
  const row = rows[index];
  if (row === undefined) return { ok: false, error: 'UNKNOWN_SCHEME' };
  if (row.isLocked) return { ok: false, error: 'SCHEME_LOCKED' };
  if (row.chosenScenario === null) return { ok: false, error: 'SCHEME_NOT_ASSIGNED' };

  const status = run.scenarios[`scenario${row.chosenScenario}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
  }

  const next = structuredClone(run);
  const nextRows = readPlayerSideSchemes(next);
  nextRows[index] = { ...row, isAchieved };
  next.playerSideSchemes = nextRows;
  return { ok: true, run: next };
}

/**
 * Applies the BR-5 full-reversion defaults for one scenario, in place:
 * achieved schemes reset to unassigned; unachieved schemes lock with their assignment.
 */
export function resetSideSchemesForScenario(run: CampaignRun, scenarioNumber: number): void {
  const rows = readPlayerSideSchemes(run);
  for (const row of rows) {
    if (row.isLocked || row.chosenScenario !== scenarioNumber) continue;
    if (row.isAchieved) {
      row.chosenScenario = null;
      row.isAchieved = false;
    } else {
      row.isLocked = true;
      row.isAchieved = false;
    }
  }
  run.playerSideSchemes = rows;
}
