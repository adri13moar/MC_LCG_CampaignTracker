import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { HEADHUNTER_ENCOUNTER_CARDS } from '../data/catalogs';
import type { HeadhunterEncounterCard } from '../data/catalogs';
import { readEvasionCounters, readHeadhunterDefeated } from './run-fields';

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
