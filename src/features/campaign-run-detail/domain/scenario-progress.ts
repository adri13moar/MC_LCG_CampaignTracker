import type { CampaignRun, HeroAspect, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { getHeroByHeroeId } from '../data/hero-catalog';
import type { HeroCatalogEntry } from '../data/hero-catalog';
import {
  CAMPAIGN_001_SCENARIO_KEYS,
  isCampaign001ScenarioKey,
  nextCampaign001ScenarioKey,
} from './campaign-001-scenarios';

export type HeroLookup = (heroeId: string) => HeroCatalogEntry | undefined;

export type ProgressError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_CURRENT'
  | 'FAILED_NOT_ALLOWED'
  | 'INVALID_HP'
  | 'UNKNOWN_HERO'
  | 'INVALID_ASPECT'
  | 'INVALID_NOTES';

export type ProgressResult = { ok: true; run: CampaignRun } | { ok: false; error: ProgressError };

export type ScenarioResultValue = 'SUCCESSFUL' | 'FAILED';

const HERO_ASPECTS: readonly HeroAspect[] = [
  'LEADERSHIP',
  'JUSTICE',
  'AGGRESSION',
  'PROTECTION',
  'POOL',
];
const MAX_NOTES_LENGTH = 2000;

function success(run: CampaignRun): ProgressResult {
  return { ok: true, run };
}

function failure(error: ProgressError): ProgressResult {
  return { ok: false, error };
}

function findPlayer(run: CampaignRun, playerNumber: number): PlayerData | undefined {
  return run.players.find((player) => player.playerNumber === playerNumber);
}

function capHp(value: number, printedHp: number): number {
  return Math.min(Math.max(value, 0), printedHp);
}

export function setPlayerHp(
  run: CampaignRun,
  playerNumber: number,
  value: number | null,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  if (run.campaignDifficulty !== 'EXPERT') return failure('INVALID_HP');
  if (value === null || !Number.isInteger(value)) return failure('INVALID_HP');

  const cloned = structuredClone(run);
  const player = findPlayer(cloned, playerNumber);
  if (player === undefined) return failure('INVALID_HP');

  const hero = lookup(player.heroeId);
  if (hero === undefined) return failure('UNKNOWN_HERO');

  player.currentHp = capHp(value, hero.heroePrintedHp);
  return success(cloned);
}

export function setPlayerAspect(
  run: CampaignRun,
  playerNumber: number,
  aspect: HeroAspect,
): ProgressResult {
  if (!HERO_ASPECTS.some((candidate) => candidate === aspect)) return failure('INVALID_ASPECT');

  const cloned = structuredClone(run);
  const player = findPlayer(cloned, playerNumber);
  if (player === undefined) return failure('INVALID_ASPECT');

  player.aspect = aspect;
  return success(cloned);
}

export function setCampaignNotes(run: CampaignRun, notes: string): ProgressResult {
  if (notes.length > MAX_NOTES_LENGTH) return failure('INVALID_NOTES');

  const cloned = structuredClone(run);
  cloned.notes = notes;
  return success(cloned);
}

function captureExpertHp(
  run: CampaignRun,
  lookup: HeroLookup,
): { endingHp: Record<number, number> } | { error: ProgressError } {
  const endingHp: Record<number, number> = {};

  for (const player of run.players) {
    const currentHp = player.currentHp;
    if (currentHp === null || !Number.isInteger(currentHp) || currentHp < 0) {
      return { error: 'INVALID_HP' };
    }
    const hero = lookup(player.heroeId);
    if (hero === undefined) return { error: 'UNKNOWN_HERO' };

    const capped = capHp(currentHp, hero.heroePrintedHp);
    player.currentHp = capped;
    endingHp[player.playerNumber] = capped;
  }

  return { endingHp };
}

export function recordScenarioResult(
  run: CampaignRun,
  scenarioKey: string,
  result: ScenarioResultValue,
  today: string,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  if (run.status !== 'IN_PROGRESS') return failure('RUN_NOT_IN_PROGRESS');
  if (!isCampaign001ScenarioKey(scenarioKey)) return failure('UNKNOWN_SCENARIO');

  const cloned = structuredClone(run);
  const entry = cloned.scenarios[scenarioKey];
  if (entry === undefined || entry.status !== 'CURRENT') return failure('SCENARIO_NOT_CURRENT');

  const isExpert = cloned.campaignDifficulty === 'EXPERT';
  const isFinalScenario = scenarioKey === CAMPAIGN_001_SCENARIO_KEYS[CAMPAIGN_001_SCENARIO_KEYS.length - 1];

  if (result === 'FAILED') {
    if (!isExpert || !isFinalScenario) return failure('FAILED_NOT_ALLOWED');
    entry.status = 'FAILED';
    cloned.status = 'LOST';
    cloned.endDate = today;
    return success(cloned);
  }

  let endingHp: Record<number, number> | undefined;
  if (isExpert) {
    const captured = captureExpertHp(cloned, lookup);
    if ('error' in captured) return failure(captured.error);
    endingHp = captured.endingHp;
    entry.endingHp = endingHp;
  } else {
    delete entry.endingHp;
  }

  entry.status = 'SUCCESSFUL';
  const nextKey = nextCampaign001ScenarioKey(scenarioKey);

  if (nextKey === undefined) {
    cloned.status = 'COMPLETED';
    cloned.endDate = today;
    return success(cloned);
  }

  const nextEntry = cloned.scenarios[nextKey];
  if (nextEntry === undefined) return failure('UNKNOWN_SCENARIO');
  nextEntry.status = 'CURRENT';

  if (isExpert && endingHp !== undefined) {
    for (const player of cloned.players) {
      const hero = lookup(player.heroeId);
      if (hero === undefined) return failure('UNKNOWN_HERO');
      player.currentHp = endingHp[player.playerNumber] ?? hero.heroePrintedHp;
    }
  }

  return success(cloned);
}
