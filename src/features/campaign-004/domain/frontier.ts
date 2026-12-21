import type { CampaignRun, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import {
  initializeCurrentScenarioHp,
  retryFailedScenario,
} from '../../campaign-run-detail/domain/scenario-progress';
import { CAMPAIGN_004_SCENARIO_KEYS } from './scenarios';
import { createDefaultReputationCalculator } from './run-fields';
import { applyReputationTransition } from './reputation';
import type {
  Campaign004MutationError,
  ReputationMilestoneEvent,
} from './reputation';
import type { ProgressError } from '../../campaign-run-detail/domain/scenario-progress';

function sharedProgressError(error: ProgressError): Campaign004MutationError {
  switch (error) {
    case 'INVALID_ASPECT':
    case 'INVALID_NOTES':
      return 'UNKNOWN_SCENARIO';
    default:
      return error;
  }
}

export type Campaign004FrontierResult =
  | { ok: true; run: CampaignRun; events: ReputationMilestoneEvent[] }
  | { ok: false; error: Campaign004MutationError };

function transition(previous: CampaignRun, next: CampaignRun): Campaign004FrontierResult {
  const result = applyReputationTransition(previous, next);
  return { ok: true, run: result.run, events: result.events };
}

function lastSuccessfulIndex(run: CampaignRun): number {
  let last = -1;
  CAMPAIGN_004_SCENARIO_KEYS.forEach((key, index) => {
    if (run.scenarios[key]?.status === 'SUCCESSFUL') last = index;
  });
  return last;
}

export function canResetScenario(run: CampaignRun, scenarioKey: string): boolean {
  if (run.status !== 'IN_PROGRESS') return false;
  const index = lastSuccessfulIndex(run);
  return index >= 0 && CAMPAIGN_004_SCENARIO_KEYS[index] === scenarioKey;
}

function clearScenario004Data(
  entry: ScenarioEntry,
  scenarioKey: string,
  clearEndingHp: boolean,
): void {
  if (['scenario1', 'scenario2', 'scenario3', 'scenario4'].includes(scenarioKey)) {
    entry.reputationCalculator = createDefaultReputationCalculator();
    delete entry.communityServiceCard;
  }
  if (scenarioKey === 'scenario3') entry.wakingNightmareCount = 0;
  if (scenarioKey === 'scenario4') entry.lastOnesStanding = [];
  if (scenarioKey === 'scenario5') delete entry.finalReputationScore;
  entry.healedPlayers = [];
  if (clearEndingHp) {
    delete entry.endingHp;
    delete entry.endingAspects;
  }
}

export function resetLastSuccessfulScenario(run: CampaignRun): Campaign004FrontierResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const index = lastSuccessfulIndex(run);
  if (index < 0) return { ok: false, error: 'NO_SCENARIO_TO_RESET' };

  const cloned = structuredClone(run);
  for (let position = index; position < CAMPAIGN_004_SCENARIO_KEYS.length; position += 1) {
    const key = CAMPAIGN_004_SCENARIO_KEYS[position];
    const entry = cloned.scenarios[key];
    if (entry === undefined || (position !== index && entry.status !== 'CURRENT')) continue;
    entry.status = 'PENDING';
    clearScenario004Data(entry, key, true);
  }
  return transition(run, cloned);
}

export function startFirstPendingScenario(run: CampaignRun): Campaign004FrontierResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (CAMPAIGN_004_SCENARIO_KEYS.some((key) => run.scenarios[key]?.status === 'CURRENT')) {
    return { ok: false, error: 'SCENARIO_ALREADY_CURRENT' };
  }
  const key = CAMPAIGN_004_SCENARIO_KEYS.find(
    (candidate) => run.scenarios[candidate]?.status === 'PENDING',
  );
  if (key === undefined) return { ok: false, error: 'NO_SCENARIO_TO_START' };

  const cloned = structuredClone(run);
  cloned.scenarios[key].status = 'CURRENT';
  const initialized = initializeCurrentScenarioHp(cloned, key);
  if (!initialized.ok) return { ok: false, error: sharedProgressError(initialized.error) };
  return transition(run, initialized.run);
}

export function retryCampaign004Scenario(
  run: CampaignRun,
  scenarioKey: string,
): Campaign004FrontierResult {
  const cloned = structuredClone(run);
  const entry = cloned.scenarios[scenarioKey];
  if (entry !== undefined) clearScenario004Data(entry, scenarioKey, false);
  const retried = retryFailedScenario(cloned, scenarioKey);
  if (!retried.ok) return { ok: false, error: sharedProgressError(retried.error) };
  return transition(run, retried.run);
}
