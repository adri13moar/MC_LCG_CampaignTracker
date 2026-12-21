import type { CampaignRun, HeroAspect, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  areAspectsValidForHero,
  orderAspects,
} from '../../run-lifecycle/domain/hero-aspect-policy';
import { getHeroByHeroeId } from '../data/hero-catalog';
import type { HeroCatalogEntry } from '../data/hero-catalog';
import { getCampaignScenarioDefinitions } from '../../campaign-registry/domain/campaign-scenarios';
import type { CampaignScenarioDefinition } from '../../campaign-registry/domain/campaign-scenarios';
import { campaignScenarioPolicy } from '../../campaign-registry/domain/campaign-policies';
import type { CampaignScenarioPolicy } from '../../campaign-registry/domain/campaign-policies';

export type HeroLookup = (heroeId: string) => HeroCatalogEntry | undefined;

export type ProgressError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_CURRENT'
  | 'SCENARIO_NOT_FAILED'
  | 'FAILED_NOT_ALLOWED'
  | 'INVALID_HP'
  | 'UNKNOWN_HERO'
  | 'INVALID_ASPECT'
  | 'INVALID_NOTES';

export type ProgressResult = { ok: true; run: CampaignRun } | { ok: false; error: ProgressError };

export type ScenarioResultValue = 'SUCCESSFUL' | 'FAILED';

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

export function setPlayerAspects(
  run: CampaignRun,
  playerNumber: number,
  aspects: readonly HeroAspect[],
): ProgressResult {
  const cloned = structuredClone(run);
  const player = findPlayer(cloned, playerNumber);
  if (player === undefined) return failure('INVALID_ASPECT');
  if (!areAspectsValidForHero(player.heroeId, aspects)) return failure('INVALID_ASPECT');

  player.aspects = orderAspects(aspects);
  return success(cloned);
}

export function setCampaignNotes(run: CampaignRun, notes: string): ProgressResult {
  if (notes.length > MAX_NOTES_LENGTH) return failure('INVALID_NOTES');

  const cloned = structuredClone(run);
  cloned.notes = notes;
  return success(cloned);
}

export function prepareScenarioSuccessDraft(
  run: CampaignRun,
  scenarioKey: string,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  const cloned = structuredClone(run);
  if (cloned.campaignDifficulty !== 'EXPERT') return success(cloned);

  const preservedHp = cloned.scenarios[scenarioKey]?.endingHp;

  for (const player of cloned.players) {
    const hero = lookup(player.heroeId);
    if (hero === undefined) return failure('UNKNOWN_HERO');

    const baseHp = preservedHp?.[player.playerNumber] ?? player.currentHp ?? hero.heroePrintedHp;
    player.currentHp = capHp(baseHp, hero.heroePrintedHp);
  }

  return success(cloned);
}

const HP_INPUT_PATTERN = /^-?\d+$/;

export function resolveEndingHpInputs(
  run: CampaignRun,
  rawValues: Readonly<Record<number, string>>,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  if (run.campaignDifficulty !== 'EXPERT') return failure('INVALID_HP');

  const cloned = structuredClone(run);

  for (const player of cloned.players) {
    const raw = rawValues[player.playerNumber];
    if (raw === undefined || !HP_INPUT_PATTERN.test(raw.trim())) {
      return failure('INVALID_HP');
    }

    const hero = lookup(player.heroeId);
    if (hero === undefined) return failure('UNKNOWN_HERO');

    player.currentHp = capHp(Number(raw.trim()), hero.heroePrintedHp);
  }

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

function initializeExpertHp(
  run: CampaignRun,
  definitions: readonly CampaignScenarioDefinition[],
  scenarioKey: string,
  lookup: HeroLookup,
): ProgressError | undefined {
  if (run.campaignDifficulty !== 'EXPERT') return undefined;

  const scenarioIndex = definitions.findIndex((scenario) => scenario.key === scenarioKey);
  const previous = definitions
    .slice(0, scenarioIndex)
    .reverse()
    .find((scenario) => {
      const entry = run.scenarios[scenario.key];
      return entry?.status === 'SUCCESSFUL' && entry.endingHp !== undefined;
    });
  const endingHp = previous === undefined ? undefined : run.scenarios[previous.key].endingHp;

  for (const player of run.players) {
    const hero = lookup(player.heroeId);
    if (hero === undefined) return 'UNKNOWN_HERO';
    player.currentHp = endingHp?.[player.playerNumber] ?? hero.heroePrintedHp;
  }
  return undefined;
}

function recordResult(
  run: CampaignRun,
  scenarioKey: string,
  result: ScenarioResultValue,
  today: string,
  lookup: HeroLookup,
  definitions: readonly CampaignScenarioDefinition[],
  policy: CampaignScenarioPolicy,
): ProgressResult {
  if (run.status !== 'IN_PROGRESS') return failure('RUN_NOT_IN_PROGRESS');
  if (!definitions.some((scenario) => scenario.key === scenarioKey)) {
    return failure('UNKNOWN_SCENARIO');
  }

  const cloned = structuredClone(run);
  const entry = cloned.scenarios[scenarioKey];
  if (entry === undefined || entry.status !== 'CURRENT') return failure('SCENARIO_NOT_CURRENT');

  const isExpert = cloned.campaignDifficulty === 'EXPERT';
  const isFinalScenario = scenarioKey === definitions[definitions.length - 1]?.key;

  if (result === 'FAILED') {
    if (!isFinalScenario || (!isExpert && !policy.allowNormalFinalDefeat)) {
      return failure('FAILED_NOT_ALLOWED');
    }
    entry.status = 'FAILED';
    if (isExpert && policy.losesOnExpertFinalDefeat) {
      cloned.status = 'LOST';
      cloned.endDate = today;
    } else {
      cloned.endDate = null;
    }
    return success(cloned);
  }

  if (isExpert) {
    const captured = captureExpertHp(cloned, lookup);
    if ('error' in captured) return failure(captured.error);
    entry.endingHp = captured.endingHp;
    const endingAspects: Record<number, HeroAspect[]> = {};
    for (const player of cloned.players) {
      endingAspects[player.playerNumber] = orderAspects(player.aspects);
    }
    entry.endingAspects = endingAspects;
  } else {
    delete entry.endingHp;
    delete entry.endingAspects;
  }

  entry.status = 'SUCCESSFUL';
  const scenarioIndex = definitions.findIndex((scenario) => scenario.key === scenarioKey);
  const nextKey = definitions[scenarioIndex + 1]?.key;

  if (nextKey === undefined) {
    cloned.status = 'COMPLETED';
    cloned.endDate = today;
    return success(cloned);
  }

  const nextEntry = cloned.scenarios[nextKey];
  if (nextEntry === undefined) return failure('UNKNOWN_SCENARIO');
  nextEntry.status = 'CURRENT';

  const hpError = initializeExpertHp(cloned, definitions, nextKey, lookup);
  if (hpError !== undefined) return failure(hpError);
  return success(cloned);
}

export function recordCampaignScenarioResult(
  run: CampaignRun,
  scenarioKey: string,
  result: ScenarioResultValue,
  today: string,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  const definitions = getCampaignScenarioDefinitions(run.campaignId);
  const policy = campaignScenarioPolicy(run.campaignId);
  if (definitions === undefined || policy === undefined) return failure('UNKNOWN_SCENARIO');
  return recordResult(
    run,
    scenarioKey,
    result,
    today,
    lookup,
    definitions,
    policy,
  );
}

export function initializeCurrentScenarioHp(
  run: CampaignRun,
  scenarioKey: string,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  const definitions = getCampaignScenarioDefinitions(run.campaignId);
  if (definitions === undefined || !definitions.some((scenario) => scenario.key === scenarioKey)) {
    return failure('UNKNOWN_SCENARIO');
  }
  const cloned = structuredClone(run);
  const hpError = initializeExpertHp(cloned, definitions, scenarioKey, lookup);
  if (hpError !== undefined) return failure(hpError);
  return success(cloned);
}

export function retryFailedScenario(
  run: CampaignRun,
  scenarioKey: string,
  lookup: HeroLookup = getHeroByHeroeId,
): ProgressResult {
  if (run.status !== 'IN_PROGRESS') return failure('RUN_NOT_IN_PROGRESS');
  const definitions = getCampaignScenarioDefinitions(run.campaignId);
  if (definitions === undefined || !definitions.some((scenario) => scenario.key === scenarioKey)) {
    return failure('UNKNOWN_SCENARIO');
  }
  const policy = campaignScenarioPolicy(run.campaignId);
  if (policy === undefined || !policy.allowsRetry) {
    return failure('FAILED_NOT_ALLOWED');
  }

  const cloned = structuredClone(run);
  const entry = cloned.scenarios[scenarioKey];
  if (entry === undefined || entry.status !== 'FAILED') return failure('SCENARIO_NOT_FAILED');

  entry.status = 'CURRENT';
  const hpError = initializeExpertHp(cloned, definitions, scenarioKey, lookup);
  if (hpError !== undefined) return failure(hpError);
  return success(cloned);
}
