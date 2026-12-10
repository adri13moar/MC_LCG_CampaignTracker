import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { readJubileeState } from './run-fields';

export interface EffectiveJubilee {
  scenario2InPlay: boolean;
  scenario3InPlay: boolean;
  scenario3Removed: boolean;
  scenario4InPlay: boolean;
  scenario4Removed: boolean;
  scenario3InPlayLocked: boolean;
  scenario3RemovedLocked: boolean;
  scenario4InPlayLocked: boolean;
  scenario4RemovedLocked: boolean;
}

export type JubileeError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_EDITABLE'
  | 'JUBILEE_LOCKED';

export type JubileeResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: JubileeError };

/**
 * Effective cascade: a removal in scenario 3 also removes Jubilee in scenario 4.
 * Stored in-play values are never overwritten; they are only masked while removed.
 */
export function readEffectiveJubilee(run: CampaignRun): EffectiveJubilee {
  const stored = readJubileeState(run);
  const removed3 = stored.scenario3Removed;
  const removed4 = stored.scenario4Removed || removed3;

  return {
    scenario2InPlay: stored.scenario2InPlay,
    scenario3InPlay: stored.scenario3InPlay && !removed3,
    scenario3Removed: removed3,
    scenario4InPlay: stored.scenario4InPlay && !removed4,
    scenario4Removed: removed4,
    scenario3InPlayLocked: removed3,
    scenario3RemovedLocked: false,
    scenario4InPlayLocked: removed4,
    scenario4RemovedLocked: removed3,
  };
}

function isScenarioEditable(run: CampaignRun, scenarioNumber: number): boolean {
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  return status === 'CURRENT' || status === 'SUCCESSFUL';
}

export function setJubileeInPlay(
  run: CampaignRun,
  scenarioNumber: 2 | 3 | 4,
  value: boolean,
): JubileeResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (![2, 3, 4].includes(scenarioNumber)) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (!isScenarioEditable(run, scenarioNumber)) {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const effective = readEffectiveJubilee(run);
  if (scenarioNumber === 3 && effective.scenario3InPlayLocked) {
    return { ok: false, error: 'JUBILEE_LOCKED' };
  }
  if (scenarioNumber === 4 && effective.scenario4InPlayLocked) {
    return { ok: false, error: 'JUBILEE_LOCKED' };
  }

  const next = structuredClone(run);
  next.jubileeState = { ...readJubileeState(next), [`scenario${scenarioNumber}InPlay`]: value };
  return { ok: true, run: next };
}

export function setJubileeRemoved(
  run: CampaignRun,
  scenarioNumber: 3 | 4,
  value: boolean,
): JubileeResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (![3, 4].includes(scenarioNumber)) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (!isScenarioEditable(run, scenarioNumber)) {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const stored = readJubileeState(run);
  if (scenarioNumber === 4 && stored.scenario3Removed) {
    return { ok: false, error: 'JUBILEE_LOCKED' };
  }

  const next = structuredClone(run);
  next.jubileeState = { ...stored, [`scenario${scenarioNumber}Removed`]: value };
  return { ok: true, run: next };
}
