import { isValidCampaignRunFields } from '../../campaign-registry/domain/campaign-validators';
import type { CampaignRun } from './campaign-run';
import { CAMPAIGN_STATUSES, SCENARIO_STATUSES } from './campaign-run';
import { areAspectsValidForHero } from './hero-aspect-policy';
import { ASPECT_IDS } from './aspect-catalog';
import { convertLegacyRunAspects } from './legacy-aspect-migration';

export const BACKUP_FORMAT = 'marvel-champions-campaign-backup';
export const CURRENT_SCHEMA_VERSION = 2;

export interface BackupEnvelope {
  format: string;
  schemaVersion: number;
  exportedAt: string;
  runs: readonly unknown[];
}

export type DecodeFailure = 'INVALID_JSON' | 'INVALID_FORMAT' | 'UNSUPPORTED_VERSION' | 'INVALID_STRUCTURE';
export type DecodeResult = { ok: true; envelope: BackupEnvelope } | { ok: false; reason: DecodeFailure };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DIFFICULTIES = ['NORMAL', 'EXPERT'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isDateString(value: unknown): boolean {
  return typeof value === 'string' && DATE_PATTERN.test(value);
}

function isOneOf(values: readonly string[], value: unknown): boolean {
  return typeof value === 'string' && values.some((candidate) => candidate === value);
}

function isPlayer(value: unknown): boolean {
  if (!isRecord(value)) return false;

  const validHp =
    value.currentHp === null ||
    (typeof value.currentHp === 'number' && Number.isInteger(value.currentHp) && value.currentHp >= 0);

  return (
    Number.isInteger(value.playerNumber) &&
    isNonEmptyString(value.playerName) &&
    isNonEmptyString(value.heroeId) &&
    isNonEmptyString(value.heroeName) &&
    areAspectsValidForHero(value.heroeId, value.aspects, { allowLegacySingleDual: true }) &&
    validHp
  );
}

const ENDING_ASPECT_PLAYER_NUMBERS = ['1', '2', '3', '4'] as const;

function isEndingAspects(value: unknown): boolean {
  if (!isRecord(value)) return false;

  return Object.entries(value).every(
    ([playerNumber, aspects]) =>
      isOneOf(ENDING_ASPECT_PLAYER_NUMBERS, playerNumber) &&
      Array.isArray(aspects) &&
      aspects.every((aspect) => isOneOf(ASPECT_IDS, aspect)),
  );
}

function isScenarioEntry(value: unknown): boolean {
  return (
    isRecord(value) &&
    isOneOf(SCENARIO_STATUSES, value.status) &&
    (value.endingAspects === undefined || isEndingAspects(value.endingAspects))
  );
}

function isScenarios(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every(isScenarioEntry);
}

export function isValidRun(value: unknown): value is CampaignRun {
  if (!isRecord(value)) return false;

  const players = value.players;
  if (!Array.isArray(players) || !players.every(isPlayer)) return false;

  return (
    isNonEmptyString(value.runId) &&
    isNonEmptyString(value.campaignId) &&
    isOneOf(CAMPAIGN_STATUSES, value.status) &&
    isDateString(value.startDate) &&
    (value.endDate === null || isDateString(value.endDate)) &&
    Number.isInteger(value.playerCount) &&
    value.playerCount === players.length &&
    isOneOf(DIFFICULTIES, value.campaignDifficulty) &&
    isOneOf(DIFFICULTIES, value.scenarioDifficulty) &&
    isScenarios(value.scenarios) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 2000)) &&
    isValidCampaignRunFields(value.campaignId, value, value.playerCount)
  );
}

export function encodeBackup(runs: CampaignRun[], exportedAt: string = new Date().toISOString()): string {
  const envelope: BackupEnvelope = {
    format: BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    runs,
  };

  return JSON.stringify(envelope);
}

export function decodeBackup(text: string): DecodeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'INVALID_JSON' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, reason: 'INVALID_STRUCTURE' };
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }

  const schemaVersion = parsed.schemaVersion;
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    return { ok: false, reason: 'INVALID_STRUCTURE' };
  }

  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { ok: false, reason: 'UNSUPPORTED_VERSION' };
  }

  if (typeof parsed.exportedAt !== 'string' || !Array.isArray(parsed.runs)) {
    return { ok: false, reason: 'INVALID_STRUCTURE' };
  }

  // Run entries are validated one by one during the import merge, so invalid
  // runs can be discarded and counted instead of rejecting the whole backup.
  const runs =
    schemaVersion === 1 ? parsed.runs.map((run) => convertLegacyRunAspects(run)) : parsed.runs;

  return {
    ok: true,
    envelope: {
      format: BACKUP_FORMAT,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: parsed.exportedAt,
      runs,
    },
  };
}
