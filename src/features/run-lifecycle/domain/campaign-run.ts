import type { Campaign001PlayerFields, Campaign001RunFields } from '../../campaign-001/domain/run-fields';
import type { Campaign002PlayerFields, Campaign002RunFields } from '../../campaign-002/domain/run-fields';
import type { Campaign004PlayerFields, Campaign004RunFields } from '../../campaign-004/domain/run-fields';
import type { Campaign005PlayerFields, Campaign005RunFields } from '../../campaign-005/domain/run-fields';
import type { Campaign006RunFields } from '../../campaign-006/domain/run-fields';
import type { Campaign008PlayerFields, Campaign008RunFields } from '../../campaign-008/domain/run-fields';
import type { Campaign010PlayerFields, Campaign010RunFields } from '../../campaign-010/domain/run-fields';
import type { Campaign007RunFields } from '../../campaign-007/domain/run-fields';
import type { HeroAspect } from './aspect-catalog';
import { areAspectsValidForHero } from './hero-aspect-policy';

export type { HeroAspect } from './aspect-catalog';

export const CAMPAIGN_STATUSES = ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const SCENARIO_STATUSES = ['SUCCESSFUL', 'CURRENT', 'PENDING', 'FAILED'] as const;
export type ScenarioStatus = (typeof SCENARIO_STATUSES)[number];

export type Difficulty = 'NORMAL' | 'EXPERT';

export interface PlayerData
  extends Campaign001PlayerFields,
    Campaign004PlayerFields,
    Campaign002PlayerFields,
    Campaign005PlayerFields,
    Campaign008PlayerFields,
    Campaign010PlayerFields {
  playerNumber: number;
  playerName: string;
  heroeId: string;
  heroeName: string;
  aspects: HeroAspect[];
  currentHp: number | null;
}

export interface ScenarioEntry {
  status: ScenarioStatus;
  endingHp?: Record<number, number>;
  /** Per-scenario aspect snapshot captured on Expert successes. */
  endingAspects?: Record<number, HeroAspect[]>;
  [key: string]: unknown;
}

export interface CampaignRun
  extends Campaign001RunFields,
    Campaign004RunFields,
    Campaign002RunFields,
    Campaign005RunFields,
    Campaign006RunFields,
    Campaign008RunFields,
    Campaign010RunFields,
    Campaign007RunFields {
  runId: string;
  campaignId: string;
  status: CampaignStatus;
  startDate: string;
  endDate: string | null;
  playerCount: number;
  campaignDifficulty: Difficulty;
  scenarioDifficulty: Difficulty;
  players: PlayerData[];
  scenarios: Record<string, ScenarioEntry>;
  notes?: string;
}

export interface CreateRunInput {
  campaignId: string;
  startDate: string;
  playerCount: number;
  campaignDifficulty: Difficulty;
  scenarioDifficulty: Difficulty;
  players: Array<Omit<PlayerData, 'playerNumber'>>;
  scenarioKeys: string[];
  campaignOptions?: Readonly<Record<string, string>>;
}

export type ValidationResult =
  | { ok: true; value: CampaignRun }
  | { ok: false; errors: string[] };

const DIFFICULTIES: readonly Difficulty[] = ['NORMAL', 'EXPERT'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && values.some((candidate) => candidate === value);
}

function currentDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function collectCreateRunErrors(
  input: CreateRunInput,
  options: { today?: string } = {},
): string[] {
  const errors: string[] = [];
  const today = options.today ?? currentDate();

  if (typeof input.campaignId !== 'string' || input.campaignId.trim() === '') {
    errors.push('campaignId is required.');
  }

  if (!DATE_PATTERN.test(input.startDate)) {
    errors.push('startDate must use the YYYY-MM-DD format.');
  } else if (input.startDate > today) {
    errors.push('startDate cannot be a future date.');
  }

  if (!isOneOf(DIFFICULTIES, input.campaignDifficulty)) {
    errors.push('campaignDifficulty must be NORMAL or EXPERT.');
  }

  if (!isOneOf(DIFFICULTIES, input.scenarioDifficulty)) {
    errors.push('scenarioDifficulty must be NORMAL or EXPERT.');
  }

  if (!Number.isInteger(input.playerCount) || input.playerCount < 1 || input.playerCount > 4) {
    errors.push('playerCount must be an integer between 1 and 4.');
  }

  if (!Array.isArray(input.players) || input.players.length !== input.playerCount) {
    errors.push('players length must match playerCount.');
  }

  if (Array.isArray(input.players)) {
    input.players.forEach((player, index) => {
      const label = `players[${index}]`;
      if (typeof player.playerName !== 'string' || player.playerName.trim() === '') {
        errors.push(`${label}.playerName is required.`);
      }
      if (typeof player.heroeId !== 'string' || player.heroeId.trim() === '') {
        errors.push(`${label}.heroeId is required.`);
      }
      if (typeof player.heroeName !== 'string' || player.heroeName.trim() === '') {
        errors.push(`${label}.heroeName is required.`);
      }
      if (!areAspectsValidForHero(player.heroeId, player.aspects)) {
        errors.push(`${label}.aspects are not valid for the hero.`);
      }
      if (input.campaignDifficulty === 'EXPERT') {
        if (player.currentHp === null || !Number.isInteger(player.currentHp) || player.currentHp < 0) {
          errors.push(`${label}.currentHp must be a non-negative integer in EXPERT difficulty.`);
        }
      } else if (player.currentHp !== null) {
        errors.push(`${label}.currentHp must be null in NORMAL difficulty.`);
      }
    });
  }

  if (!Array.isArray(input.scenarioKeys) || input.scenarioKeys.length === 0) {
    errors.push('scenarioKeys must contain at least one scenario.');
  } else if (new Set(input.scenarioKeys).size !== input.scenarioKeys.length) {
    errors.push('scenarioKeys must not contain duplicates.');
  }

  return errors;
}

export function validateCreateRun(
  input: CreateRunInput,
  options: { today?: string; runId: string },
): ValidationResult {
  const errors = collectCreateRunErrors(input, options);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const scenarios: Record<string, ScenarioEntry> = {};
  input.scenarioKeys.forEach((key, index) => {
    scenarios[key] = { status: index === 0 ? 'CURRENT' : 'PENDING' };
  });

  const value: CampaignRun = {
    runId: options.runId,
    campaignId: input.campaignId,
    status: 'IN_PROGRESS',
    startDate: input.startDate,
    endDate: null,
    playerCount: input.playerCount,
    campaignDifficulty: input.campaignDifficulty,
    scenarioDifficulty: input.scenarioDifficulty,
    players: input.players.map((player, index) => ({ ...player, playerNumber: index + 1 })),
    scenarios,
  };

  return { ok: true, value };
}
