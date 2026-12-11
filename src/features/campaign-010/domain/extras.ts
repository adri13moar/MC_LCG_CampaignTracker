import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { scenarioDefinition } from './catalogs';
import { readMaryDefeated, readRemovedCards, readTrustEstablished } from './run-fields';
import type { RemovedCardType } from './run-fields';

export type ExtrasError = 'RUN_NOT_IN_PROGRESS' | 'INVALID_CARD' | 'DUPLICATE_CARD' | 'INVALID_INDEX';
export type ExtrasResult = { ok: true; run: CampaignRun } | { ok: false; error: ExtrasError };

export function setTrustEstablished(run: CampaignRun, value: boolean): ExtrasResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const next = structuredClone(run);
  next.trustEstablished = value;
  return { ok: true, run: next };
}

export function setMaryDefeated(run: CampaignRun, value: boolean): ExtrasResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const next = structuredClone(run);
  next.maryDefeated = value;
  return { ok: true, run: next };
}

export function maryAllyMessage(run: CampaignRun): string | undefined {
  return readTrustEstablished(run) && !readMaryDefeated(run)
    ? 'María Tifoidea se une a la campaña como aliada.'
    : undefined;
}

export function addRemovedCard(
  run: CampaignRun,
  type: RemovedCardType,
  name: string,
): ExtrasResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const trimmed = name.trim();
  if (trimmed === '' || trimmed.length > 100) return { ok: false, error: 'INVALID_CARD' };

  const cards = readRemovedCards(run);
  if (cards.some((card) => card.type === type && card.name === trimmed)) {
    return { ok: false, error: 'DUPLICATE_CARD' };
  }

  const next = structuredClone(run);
  next.removedCards = [...cards, { type, name: trimmed }];
  return { ok: true, run: next };
}

export function removeRemovedCard(run: CampaignRun, index: number): ExtrasResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const cards = readRemovedCards(run);
  if (!Number.isInteger(index) || index < 0 || index >= cards.length) {
    return { ok: false, error: 'INVALID_INDEX' };
  }
  const next = structuredClone(run);
  next.removedCards = cards.filter((_, position) => position !== index);
  return { ok: true, run: next };
}

export function expertFailureMessage(run: CampaignRun, key: string): string | undefined {
  if (run.campaignDifficulty !== 'EXPERT') return undefined;
  const name = scenarioDefinition(key)?.name ?? key;
  return `Registra el progreso de ${name} en el registro de campaña.`;
}

