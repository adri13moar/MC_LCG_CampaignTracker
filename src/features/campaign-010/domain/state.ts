import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_010_SCENARIO_KEYS, VILLAIN_KEYS } from './catalogs';
import type { Villain } from './catalogs';
import { relockKingpin } from './kingpin';
import { assignedVillains, freeVillains, readScenario } from './run-fields';
import type { ScenarioAttemptState } from './run-fields';

export type StateError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'UNKNOWN_VILLAIN'
  | 'VILLAIN_TAKEN'
  | 'VILLAIN_FROZEN'
  | 'NO_VILLAIN'
  | 'SCENARIO_COMPLETED'
  | 'COMPLETED_BLOCKED'
  | 'NO_AVAILABLE_SCENARIOS';

export type StateResult = { ok: true; run: CampaignRun } | { ok: false; error: StateError };

function scenarioEntry(run: CampaignRun, key: string) {
  if (!CAMPAIGN_010_SCENARIO_KEYS.includes(key)) return undefined;
  return run.scenarios[key];
}

export function assignVillain(run: CampaignRun, key: string, villain: Villain): StateResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const entry = scenarioEntry(run, key);
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (!VILLAIN_KEYS.includes(villain)) return { ok: false, error: 'UNKNOWN_VILLAIN' };

  const state = readScenario(run, key);
  if (state.attemptState !== 'NONE') return { ok: false, error: 'VILLAIN_FROZEN' };
  if (state.isCompleted) return { ok: false, error: 'SCENARIO_COMPLETED' };
  if (assignedVillains(run).some((assigned) => assigned === villain && state.assignedVillain !== villain)) {
    return { ok: false, error: 'VILLAIN_TAKEN' };
  }

  const next = structuredClone(run);
  next.scenarios[key].assignedVillain = villain;
  return { ok: true, run: next };
}

export function randomizeVillain(
  run: CampaignRun,
  key: string,
  random: () => number = Math.random,
): StateResult {
  const free = freeVillains(run);
  if (free.length === 0) return { ok: false, error: 'VILLAIN_TAKEN' };
  const index = Math.min(free.length - 1, Math.floor(random() * free.length));
  return assignVillain(run, key, free[index]);
}

export function setAttemptState(
  run: CampaignRun,
  key: string,
  state: ScenarioAttemptState,
): StateResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const entry = scenarioEntry(run, key);
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };

  const current = readScenario(run, key);
  if (current.isCompleted) return { ok: false, error: 'SCENARIO_COMPLETED' };

  const next = structuredClone(run);
  next.scenarios[key].attemptState = state;
  return { ok: true, run: relockKingpin(next) };
}

export function setCompleted(run: CampaignRun, key: string, value: boolean): StateResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const entry = scenarioEntry(run, key);
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };

  const current = readScenario(run, key);
  if (value && current.assignedVillain === null) return { ok: false, error: 'NO_VILLAIN' };
  if (value && current.attemptState === 'FAILED') {
    return { ok: false, error: 'COMPLETED_BLOCKED' };
  }

  const next = structuredClone(run);
  next.scenarios[key].isCompleted = value;
  return { ok: true, run: relockKingpin(next) };
}

export function randomizerAvailable(run: CampaignRun): string[] {
  return CAMPAIGN_010_SCENARIO_KEYS.filter((key) => {
    const state = readScenario(run, key);
    return !state.isCompleted && state.attemptState !== 'FAILED';
  });
}

function advance(state: ScenarioAttemptState, steps: number): ScenarioAttemptState {
  const order: ScenarioAttemptState[] = ['NONE', 'ATTEMPT_1', 'ATTEMPT_2', 'FAILED'];
  const index = Math.min(order.length - 1, order.indexOf(state) + steps);
  return order[index];
}

export function runScenarioRandomizer(
  run: CampaignRun,
  random: () => number = Math.random,
): StateResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const available = randomizerAvailable(run);
  if (available.length === 0) return { ok: false, error: 'NO_AVAILABLE_SCENARIOS' };

  const next = structuredClone(run);
  const advanceKey = (key: string, steps: number) => {
    const state = readScenario(next, key);
    next.scenarios[key].attemptState = advance(state.attemptState, steps);
  };

  if (available.length === 1) {
    advanceKey(available[0], 2);
  } else {
    const firstIndex = Math.min(available.length - 1, Math.floor(random() * available.length));
    const first = available[firstIndex];
    const rest = available.filter((key) => key !== first);
    const second = rest[Math.min(rest.length - 1, Math.floor(random() * rest.length))];
    advanceKey(first, 1);
    advanceKey(second, 1);
  }

  return { ok: true, run: relockKingpin(next) };
}

export function suggestedOrder(run: CampaignRun): Villain | undefined {
  const free = freeVillains(run);
  if (free.length === 0 || free.length === 2) return undefined;
  return free[0];
}
