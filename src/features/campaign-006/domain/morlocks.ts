import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';

export type MorlockError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'SCENARIO_NOT_EDITABLE'
  | 'INVALID_MORLOCKS'
  | 'INVALID_HOPE_DAMAGE';

export type MorlockResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: MorlockError };

export function setSavedMorlocks(run: CampaignRun, value: number | null): MorlockResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (run.scenarios.scenario1?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  if (value !== null && (!Number.isInteger(value) || value < 1 || value > 4)) {
    return { ok: false, error: 'INVALID_MORLOCKS' };
  }
  const next = structuredClone(run);
  next.savedMorlocks = value;
  return { ok: true, run: next };
}

export function setHopeDamage(
  run: CampaignRun,
  scenarioNumber: 3 | 4,
  value: number,
): MorlockResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!Number.isInteger(value) || value < 0 || value > 3) {
    return { ok: false, error: 'INVALID_HOPE_DAMAGE' };
  }

  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const next = structuredClone(run);
  if (scenarioNumber === 3) next.hopeSummersDamageScenario3 = value;
  else next.hopeSummersDamageScenario4 = value;
  return { ok: true, run: next };
}
