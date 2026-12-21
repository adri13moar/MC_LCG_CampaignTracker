import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_002_SCENARIO_KEYS } from './scenarios';
import type { Campaign002MutationResult } from './mutations';

/**
 * Restores the campaign 002 defaults of one scenario before it becomes pending.
 * Scenario 5 never gains an `earnedUnits` field.
 */
function resetScenario(run: CampaignRun, key: string): void {
  const entry = run.scenarios[key];
  if (entry === undefined) return;

  delete entry.endingHp;
  delete entry.endingAspects;
  entry.headhunterDefeated = false;
  entry.healedPlayers = [];

  if (key !== 'scenario5') {
    entry.earnedUnits = 0;
    entry.eliminatedPlayers = [];
  }

  if (key === 'scenario4') {
    entry.evasionCounters = null;
    run.hasPowerGemControl = null;
  }
}

/** True when no later scenario is successful, so this one is the frontier. */
export function isLastSuccessfulCampaign002Scenario(run: CampaignRun, key: string): boolean {
  const index = CAMPAIGN_002_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return false;
  return CAMPAIGN_002_SCENARIO_KEYS.slice(index + 1).every(
    (laterKey) => run.scenarios[laterKey]?.status !== 'SUCCESSFUL',
  );
}

/** Reopens the last successful scenario, resetting any later in-progress attempt. */
export function reopenCampaign002Scenario(
  run: CampaignRun,
  key: string,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const index = CAMPAIGN_002_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }
  if (!isLastSuccessfulCampaign002Scenario(run, key)) {
    return { ok: false, error: 'NOT_LAST_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let later = index + 1; later < CAMPAIGN_002_SCENARIO_KEYS.length; later += 1) {
    const laterKey = CAMPAIGN_002_SCENARIO_KEYS[later];
    const status = next.scenarios[laterKey]?.status;
    if (status === 'CURRENT' || status === 'FAILED') {
      resetScenario(next, laterKey);
      next.scenarios[laterKey].status = 'PENDING';
    }
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}

/** Destructively resets the scenario and every later one, then replays it as current. */
export function revertCampaign002Scenario(
  run: CampaignRun,
  key: string,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const index = CAMPAIGN_002_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let current = index; current < CAMPAIGN_002_SCENARIO_KEYS.length; current += 1) {
    const currentKey = CAMPAIGN_002_SCENARIO_KEYS[current];
    const status = next.scenarios[currentKey]?.status;
    if (status === undefined || status === 'PENDING') continue;
    resetScenario(next, currentKey);
    next.scenarios[currentKey].status = 'PENDING';
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}
