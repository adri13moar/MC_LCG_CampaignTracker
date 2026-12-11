import { isValidAdditiveRunFields } from '../../campaign-001/domain/run-fields';
import { isValidCampaign002Fields } from '../../campaign-002/domain/validation';
import { isValidCampaign004Fields } from '../../campaign-004/domain/validation';
import { isValidCampaign005Fields } from '../../campaign-005/domain/validation';
import { isValidCampaign006Fields } from '../../campaign-006/domain/validation';
import { isValidCampaign008Fields } from '../../campaign-008/domain/validation';
import { isValidCampaign010Fields } from '../../campaign-010/domain/validation';
import { isValidCampaign007Fields } from '../../campaign-007/domain/validation';
import { isValidCampaign003Fields } from '../../campaign-003/domain/validation';
import type { CampaignRun } from '../domain/campaign-run';
import { CAMPAIGN_STATUSES, SCENARIO_STATUSES } from '../domain/campaign-run';

export const BACKUP_FORMAT = 'marvel-champions-campaign-backup';
export const CURRENT_SCHEMA_VERSION = 1;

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
const HERO_ASPECTS = ['LEADERSHIP', 'JUSTICE', 'AGGRESSION', 'PROTECTION', 'POOL'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): boolean {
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
    isOneOf(HERO_ASPECTS, value.aspect) &&
    validHp
  );
}

function isScenarioEntry(value: unknown): boolean {
  return isRecord(value) && isOneOf(SCENARIO_STATUSES, value.status);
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
    isValidAdditiveRunFields(value, value.playerCount) &&
    isValidCampaign002Fields(value) &&
    isValidCampaign003Fields(value) &&
    isValidCampaign004Fields(value) &&
    isValidCampaign005Fields(value) &&
    isValidCampaign006Fields(value) &&
    isValidCampaign008Fields(value) &&
    isValidCampaign010Fields(value) &&
    isValidCampaign007Fields(value)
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
  return {
    ok: true,
    envelope: {
      format: BACKUP_FORMAT,
      schemaVersion,
      exportedAt: parsed.exportedAt,
      runs: parsed.runs,
    },
  };
}
