import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { OSBORN_TECH_ATTACHMENTS } from '../data/catalogs';
import type { Campaign004CatalogCard } from '../data/catalogs';
import { readOsbornTechAdded } from './run-fields';
import type { Campaign004MutationResult } from './reputation';

function cappedTrack(trackValue: number): number {
  return Math.min(25, Math.max(0, trackValue));
}

export const OSBORN_THRESHOLDS = [1, 13, 21] as const;

function reachedThresholds(trackValue: number): number[] {
  const capped = cappedTrack(trackValue);
  return OSBORN_THRESHOLDS.filter((threshold) => capped >= threshold);
}

export function pendingOsbornThresholds(run: CampaignRun, trackValue: number): number[] {
  const reached = reachedThresholds(trackValue);
  const recorded = readOsbornTechAdded(run);
  return recorded.length >= reached.length ? [] : reached.slice(recorded.length);
}

export function randomOsbornTechCandidate(
  run: CampaignRun,
  random: () => number = Math.random,
  catalog: readonly Campaign004CatalogCard[] = OSBORN_TECH_ATTACHMENTS,
): Campaign004CatalogCard | undefined {
  const recorded = new Set(readOsbornTechAdded(run));
  const available = catalog.filter((card) => !recorded.has(card.setNumber));
  if (available.length === 0) return undefined;
  const index = Math.min(Math.floor(random() * available.length), available.length - 1);
  return available[index];
}

export function recordOsbornTech(
  run: CampaignRun,
  trackValue: number,
  cardId: string,
  catalog: readonly Campaign004CatalogCard[] = OSBORN_TECH_ATTACHMENTS,
): Campaign004MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (catalog.length === 0) return { ok: false, error: 'OSBORN_CATALOG_UNAVAILABLE' };
  if (!catalog.some((card) => card.setNumber === cardId)) {
    return { ok: false, error: 'UNKNOWN_OSBORN_CARD' };
  }
  if (readOsbornTechAdded(run).includes(cardId)) {
    return { ok: false, error: 'OSBORN_CARD_ALREADY_ADDED' };
  }
  if (pendingOsbornThresholds(run, trackValue).length === 0) {
    return { ok: false, error: 'NO_OSBORN_THRESHOLD_PENDING' };
  }

  const cloned = structuredClone(run);
  cloned.osbornTechAdded = [...readOsbornTechAdded(run), cardId];
  return { ok: true, run: cloned };
}

export function removeOsbornTechAboveTrack(
  run: CampaignRun,
  previousTrack: number,
  nextTrack: number,
): CampaignRun {
  const recorded = readOsbornTechAdded(run);
  if (recorded.length === 0) return run;
  const previousThresholds = reachedThresholds(previousTrack);
  const cappedNext = cappedTrack(nextTrack);
  const retained = recorded.filter((_, index) => {
    const threshold = previousThresholds[index];
    return threshold !== undefined && threshold <= cappedNext;
  });
  if (retained.length === recorded.length) return run;

  const cloned = structuredClone(run);
  cloned.osbornTechAdded = retained;
  return cloned;
}
