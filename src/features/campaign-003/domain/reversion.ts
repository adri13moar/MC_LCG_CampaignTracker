import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { resetCampaign003HealedPlayers } from './expert-heal';
import { resetCampaign003Flags } from './flags';
import { CAMPAIGN_003_SCENARIO_KEYS } from './scenarios';

export type Campaign003ReversionError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_SUCCESSFUL'
  | 'NOT_LAST_SUCCESSFUL';

export type Campaign003ReversionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: Campaign003ReversionError };

/** True when no later scenario is successful, so this one is the frontier. */
export function isLastSuccessfulCampaign003Scenario(run: CampaignRun, key: string): boolean {
  const index = CAMPAIGN_003_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || run.scenarios[key]?.status !== 'SUCCESSFUL') return false;
  return CAMPAIGN_003_SCENARIO_KEYS.slice(index + 1).every(
    (laterKey) => run.scenarios[laterKey]?.status !== 'SUCCESSFUL',
  );
}

/** Reopens the last successful scenario, resetting any later in-progress attempt. */
export function reopenCampaign003Scenario(
  run: CampaignRun,
  key: string,
): Campaign003ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const index = CAMPAIGN_003_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }
  if (!isLastSuccessfulCampaign003Scenario(run, key)) {
    return { ok: false, error: 'NOT_LAST_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let later = index + 1; later < CAMPAIGN_003_SCENARIO_KEYS.length; later += 1) {
    const laterKey = CAMPAIGN_003_SCENARIO_KEYS[later];
    const status = next.scenarios[laterKey]?.status;
    if (status === 'CURRENT' || status === 'FAILED') {
      resetCampaign003Flags(next, laterKey);
      resetCampaign003HealedPlayers(next, laterKey);
      next.scenarios[laterKey].status = 'PENDING';
    }
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}

/** Destructively resets the scenario and every later one, then replays it as current. */
export function revertCampaign003Scenario(
  run: CampaignRun,
  key: string,
): Campaign003ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const index = CAMPAIGN_003_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let current = index; current < CAMPAIGN_003_SCENARIO_KEYS.length; current += 1) {
    const currentKey = CAMPAIGN_003_SCENARIO_KEYS[current];
    const status = next.scenarios[currentKey]?.status;
    if (status === undefined || status === 'PENDING') continue;
    resetCampaign003Flags(next, currentKey);
    resetCampaign003HealedPlayers(next, currentKey);
    next.scenarios[currentKey].status = 'PENDING';
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}
