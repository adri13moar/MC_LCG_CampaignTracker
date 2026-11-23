/**
 * Typed campaign-001 scenario fields. Missing values are read as display
 * defaults without writing them back; normalization happens only on edit.
 */
import type { CampaignRun, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_001_SCENARIO_KEYS } from '../../campaign-run-detail/domain/campaign-001-scenarios';
import {
  EXPERIMENTAL_WEAPON_KEYS,
  RESCUED_ALLY_KEYS,
  type RedSkullExperimentalWeapon,
  type RedSkullRescuedAlly,
} from './run-fields';

export interface ScenarioDataView {
  experimentalWeaponsAdded: RedSkullExperimentalWeapon[];
  delayCountersOnMainScheme: number;
  rescuedAlliesCount: number;
  hydraPrisonDefeated: boolean;
  playersEndedInHeroMode: number[];
  playersEngagedWithEnemy: number[];
  alliesRemovedFromCampaign: RedSkullRescuedAlly[];
}

export const SCENARIO_DATA_DEFAULTS: ScenarioDataView = {
  experimentalWeaponsAdded: [],
  delayCountersOnMainScheme: 0,
  rescuedAlliesCount: 0,
  hydraPrisonDefeated: false,
  playersEndedInHeroMode: [],
  playersEngagedWithEnemy: [],
  alliesRemovedFromCampaign: [],
};

export type ScenarioDataPatch = Partial<ScenarioDataView>;
export type ScenarioDataResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; reason: 'UNKNOWN_SCENARIO' | 'SCENARIO_NOT_EDITABLE' | 'INVALID_FIELD' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeInteger(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.round(value));
}

function catalogArray<TKey extends string>(
  value: unknown,
  keys: readonly TKey[],
  max: number,
  fallback: TKey[],
): TKey[] {
  if (!Array.isArray(value)) return fallback;
  const result: TKey[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string' || !keys.includes(entry as TKey) || result.includes(entry as TKey)) continue;
    result.push(entry as TKey);
    if (result.length === max) break;
  }
  return result;
}

function playerNumbers(value: unknown, playerCount: number): number[] {
  if (!Array.isArray(value)) return [];
  const result: number[] = [];
  for (const entry of value) {
    if (
      !Number.isInteger(entry) ||
      (entry as number) < 1 ||
      (entry as number) > playerCount ||
      result.includes(entry as number)
    ) {
      continue;
    }
    result.push(entry as number);
  }
  return result;
}

export function readScenarioData(entry: ScenarioEntry | undefined): ScenarioDataView {
  if (!entry || !isRecord(entry)) return { ...SCENARIO_DATA_DEFAULTS };

  return {
    experimentalWeaponsAdded: catalogArray(
      entry.experimentalWeaponsAdded,
      EXPERIMENTAL_WEAPON_KEYS,
      4,
      SCENARIO_DATA_DEFAULTS.experimentalWeaponsAdded,
    ),
    delayCountersOnMainScheme: nonNegativeInteger(
      entry.delayCountersOnMainScheme,
      SCENARIO_DATA_DEFAULTS.delayCountersOnMainScheme,
    ),
    rescuedAlliesCount: nonNegativeInteger(entry.rescuedAlliesCount, SCENARIO_DATA_DEFAULTS.rescuedAlliesCount),
    hydraPrisonDefeated:
      typeof entry.hydraPrisonDefeated === 'boolean'
        ? entry.hydraPrisonDefeated
        : SCENARIO_DATA_DEFAULTS.hydraPrisonDefeated,
    playersEndedInHeroMode: Array.isArray(entry.playersEndedInHeroMode)
      ? (entry.playersEndedInHeroMode.filter((value) => Number.isInteger(value)) as number[])
      : [],
    playersEngagedWithEnemy: Array.isArray(entry.playersEngagedWithEnemy)
      ? (entry.playersEngagedWithEnemy.filter((value) => Number.isInteger(value)) as number[])
      : [],
    alliesRemovedFromCampaign: catalogArray(
      entry.alliesRemovedFromCampaign,
      RESCUED_ALLY_KEYS,
      4,
      SCENARIO_DATA_DEFAULTS.alliesRemovedFromCampaign,
    ),
  };
}

export function isScenarioDataEditable(run: CampaignRun, scenarioKey: string): boolean {
  const status = run.scenarios[scenarioKey]?.status;
  return status === 'CURRENT' || status === 'SUCCESSFUL';
}

export function updateScenarioData(
  run: CampaignRun,
  scenarioKey: string,
  patch: ScenarioDataPatch,
): ScenarioDataResult {
  if (!CAMPAIGN_001_SCENARIO_KEYS.includes(scenarioKey)) return { ok: false, reason: 'UNKNOWN_SCENARIO' };
  if (!isScenarioDataEditable(run, scenarioKey)) return { ok: false, reason: 'SCENARIO_NOT_EDITABLE' };

  const current = readScenarioData(run.scenarios[scenarioKey]);
  const prisonDefeated = patch.hydraPrisonDefeated ?? current.hydraPrisonDefeated;
  if (patch.alliesRemovedFromCampaign !== undefined && prisonDefeated) {
    return { ok: false, reason: 'SCENARIO_NOT_EDITABLE' };
  }

  const next: ScenarioDataView = {
    experimentalWeaponsAdded:
      patch.experimentalWeaponsAdded === undefined
        ? current.experimentalWeaponsAdded
        : catalogArray(patch.experimentalWeaponsAdded, EXPERIMENTAL_WEAPON_KEYS, 4, []),
    delayCountersOnMainScheme:
      patch.delayCountersOnMainScheme === undefined
        ? current.delayCountersOnMainScheme
        : nonNegativeInteger(patch.delayCountersOnMainScheme, 0),
    rescuedAlliesCount:
      patch.rescuedAlliesCount === undefined
        ? current.rescuedAlliesCount
        : nonNegativeInteger(patch.rescuedAlliesCount, 0),
    hydraPrisonDefeated:
      patch.hydraPrisonDefeated === undefined ? current.hydraPrisonDefeated : patch.hydraPrisonDefeated === true,
    playersEndedInHeroMode:
      patch.playersEndedInHeroMode === undefined
        ? current.playersEndedInHeroMode
        : playerNumbers(patch.playersEndedInHeroMode, run.playerCount),
    playersEngagedWithEnemy:
      patch.playersEngagedWithEnemy === undefined
        ? current.playersEngagedWithEnemy
        : playerNumbers(patch.playersEngagedWithEnemy, run.playerCount),
    alliesRemovedFromCampaign:
      patch.alliesRemovedFromCampaign === undefined || prisonDefeated
        ? prisonDefeated
          ? []
          : current.alliesRemovedFromCampaign
        : catalogArray(patch.alliesRemovedFromCampaign, RESCUED_ALLY_KEYS, 4, []),
  };

  const cloned = structuredClone(run);
  Object.assign(cloned.scenarios[scenarioKey], next);
  return { ok: true, run: cloned };
}

export function withdrawnAllyWarnings(run: CampaignRun): RedSkullRescuedAlly[] {
  const removed = readScenarioData(run.scenarios.scenario4).alliesRemovedFromCampaign;
  if (readScenarioData(run.scenarios.scenario4).hydraPrisonDefeated) return [];
  const held = new Set(run.players.flatMap((player) => player.rescuedAlly ?? []));
  return removed.filter((ally) => held.has(ally));
}

export function prisonDefeatedWithRemovals(run: CampaignRun): boolean {
  const data = readScenarioData(run.scenarios.scenario4);
  return data.hydraPrisonDefeated && data.alliesRemovedFromCampaign.length > 0;
}
