import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { HEADHUNTER_ENCOUNTER_CARDS } from '../data/catalogs';
import type { HeadhunterEncounterCard } from '../data/catalogs';
import { readEvasionCounters, readHeadhunterDefeated } from './run-fields';
import type { Campaign002MutationResult } from './mutations';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;
const HEADHUNTER_SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4'] as const;

/** Defeats over scenarios 1-4; the scenario 5 value is informational only. */
export function headhunterDefeatCount(run: CampaignRun): number {
  return HEADHUNTER_SCENARIO_KEYS.reduce((total, key) => {
    const scenario = run.scenarios[key];
    return scenario !== undefined && readHeadhunterDefeated(scenario) ? total + 1 : total;
  }, 0);
}

/** Cumulative encounter set for the defeated count, in catalog order. */
export function headhunterEncounterSet(count: number): readonly HeadhunterEncounterCard[] {
  return HEADHUNTER_ENCOUNTER_CARDS.filter((card) => card.minDefeats <= count);
}

export function clampEvasionCounters(value: number): number {
  return Math.min(3, Math.max(0, value));
}

/** `3 - evasionCounters` while the Pincer Maneuver summary applies. */
export function pincerManeuverThreat(run: CampaignRun): number | null {
  if (run.scenarios.scenario5?.status !== 'CURRENT') return null;
  const scenario4 = run.scenarios.scenario4;
  if (scenario4?.status !== 'SUCCESSFUL') return null;
  const evasionCounters = readEvasionCounters(scenario4);
  return evasionCounters === null ? null : 3 - evasionCounters;
}

/** Scenario 4 cannot be marked successful until its evasion counters are recorded. */
export function isEvasionRequired(run: CampaignRun): boolean {
  const scenario4 = run.scenarios.scenario4;
  if (scenario4?.status !== 'CURRENT') return false;
  return readEvasionCounters(scenario4) === null;
}

/** Records the headhunter checkbox while its scenario is current. */
export function setHeadhunterDefeated(
  run: CampaignRun,
  key: string,
  defeated: boolean,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const entry = run.scenarios[key];
  if (!(SCENARIO_KEYS as readonly string[]).includes(key) || entry === undefined) {
    return { ok: false, error: 'UNKNOWN_SCENARIO' };
  }
  if (entry.status !== 'CURRENT') return { ok: false, error: 'SCENARIO_NOT_CURRENT' };

  const next = structuredClone(run);
  next.scenarios[key].headhunterDefeated = defeated;
  return { ok: true, run: next };
}

/** Records the evasion counters on scenario 4, clamping out-of-range integers. */
export function setEvasionCounters(
  run: CampaignRun,
  value: number | null,
  key = 'scenario4',
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (key !== 'scenario4') return { ok: false, error: 'EVASION_SCENARIO_ONLY' };

  const entry = run.scenarios.scenario4;
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (entry.status !== 'CURRENT') return { ok: false, error: 'SCENARIO_NOT_CURRENT' };
  if (value !== null && !Number.isInteger(value)) {
    return { ok: false, error: 'INVALID_EVASION_COUNTERS' };
  }

  const next = structuredClone(run);
  next.scenarios.scenario4.evasionCounters =
    value === null ? null : clampEvasionCounters(value);
  return { ok: true, run: next };
}

/** Records eliminated players for an Expert scenario while it is current. */
export function setEliminatedPlayers(
  run: CampaignRun,
  key: string,
  players: readonly number[],
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (key === 'scenario5' || !(SCENARIO_KEYS as readonly string[]).includes(key)) {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  if (run.campaignDifficulty !== 'EXPERT') {
    return { ok: false, error: 'ELIMINATED_PLAYERS_EXPERT_ONLY' };
  }

  const entry = run.scenarios[key];
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (entry.status !== 'CURRENT') return { ok: false, error: 'SCENARIO_NOT_CURRENT' };

  const valid = players.every(
    (playerNumber) =>
      Number.isInteger(playerNumber) && playerNumber >= 1 && playerNumber <= run.playerCount,
  );
  if (!valid || new Set(players).size !== players.length) {
    return { ok: false, error: 'INVALID_PLAYER_NUMBER' };
  }

  const next = structuredClone(run);
  next.scenarios[key].eliminatedPlayers = [...players];
  return { ok: true, run: next };
}

/** Blocks marking scenario 4 successful until the evasion counters are recorded. */
export function campaign002ResultGuard(
  run: CampaignRun,
  key: string,
  result: string,
): 'NO_EVASION_COUNTERS' | undefined {
  if (run.campaignId !== '002') return undefined;
  if (result !== 'SUCCESSFUL' || key !== 'scenario4') return undefined;
  return isEvasionRequired(run) ? 'NO_EVASION_COUNTERS' : undefined;
}
