import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_006_SCENARIO_KEYS } from './catalogs';
import { resetSideSchemesForScenario } from './side-schemes';

export type ReversionError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_SUCCESSFUL'
  | 'NOT_LAST_SUCCESSFUL';

export type ReversionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: ReversionError };

export function isLastSuccessful006Scenario(run: CampaignRun, key: string): boolean {
  const index = CAMPAIGN_006_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || run.scenarios[key]?.status !== 'SUCCESSFUL') return false;
  return CAMPAIGN_006_SCENARIO_KEYS.slice(index + 1).every(
    (laterKey) => run.scenarios[laterKey]?.status !== 'SUCCESSFUL',
  );
}

/** Applies the campaign 006 full-reversion defaults to one scenario, in place. */
function resetScenario(run: CampaignRun, key: string): void {
  const scenario = run.scenarios[key];
  if (scenario === undefined) return;
  const scenarioNumber = Number(key.replace('scenario', ''));
  if (scenarioNumber <= 2) run.marauderScenario2 = null;
  if (scenarioNumber === 3) run.hopeSummersDamageScenario3 = 0;
  if (scenarioNumber === 4) run.hopeSummersDamageScenario4 = 0;
  scenario.healedPlayers = [];
  resetSideSchemesForScenario(run, scenarioNumber);
}

export function reopenCampaign006Scenario(
  run: CampaignRun,
  key: string,
): ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const index = CAMPAIGN_006_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }
  if (!isLastSuccessful006Scenario(run, key)) {
    return { ok: false, error: 'NOT_LAST_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let later = index + 1; later < CAMPAIGN_006_SCENARIO_KEYS.length; later += 1) {
    const laterKey = CAMPAIGN_006_SCENARIO_KEYS[later];
    const status = next.scenarios[laterKey]?.status;
    if (status === 'CURRENT' || status === 'FAILED') {
      resetScenario(next, laterKey);
      next.scenarios[laterKey].status = 'PENDING';
    }
  }
  if (index <= 1) next.marauderScenario2 = null;
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}

export function revertCampaign006Scenario(
  run: CampaignRun,
  key: string,
): ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const index = CAMPAIGN_006_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let current = index; current < CAMPAIGN_006_SCENARIO_KEYS.length; current += 1) {
    const currentKey = CAMPAIGN_006_SCENARIO_KEYS[current];
    const status = next.scenarios[currentKey]?.status;
    if (status === undefined || status === 'PENDING') continue;
    resetScenario(next, currentKey);
    next.scenarios[currentKey].status = 'PENDING';
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}
