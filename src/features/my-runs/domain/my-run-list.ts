import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  DEFAULT_RUN_FILTERS,
  hasActiveRunFilters,
  matchesRunFilters,
} from '../../run-lifecycle/domain/run-filters';
import type { RunFilters } from '../../run-lifecycle/domain/run-filters';

export const UNKNOWN_CAMPAIGN_LABEL = 'Campaña no disponible';

export type MyRunFilters = RunFilters;
export const DEFAULT_MY_RUN_FILTERS: MyRunFilters = DEFAULT_RUN_FILTERS;

export interface MyRunEntry {
  readonly run: CampaignRun;
  readonly campaignKey: string | null;
  readonly campaignName: string;
}

function hasUsableName(name: string): boolean {
  return name.trim() !== '';
}

function compareByStartDateDescending(left: MyRunEntry, right: MyRunEntry): number {
  if (left.run.startDate !== right.run.startDate) {
    return left.run.startDate < right.run.startDate ? 1 : -1;
  }
  // Code-unit order, independent of the runtime locale.
  return left.run.runId < right.run.runId ? -1 : left.run.runId > right.run.runId ? 1 : 0;
}

export function buildMyRunEntries(
  runs: readonly CampaignRun[],
  catalog: readonly CampaignCatalogEntry[],
): MyRunEntry[] {
  const catalogById = new Map<string, CampaignCatalogEntry>();
  catalog.forEach((entry) => {
    catalogById.set(entry.campaignId, entry);
  });

  return runs.map((run) => {
    const match = catalogById.get(run.campaignId);
    if (match === undefined || !hasUsableName(match.campaignSpanishName)) {
      return { run, campaignKey: null, campaignName: UNKNOWN_CAMPAIGN_LABEL };
    }
    return {
      run,
      campaignKey: match.campaignId,
      campaignName: match.campaignSpanishName.trim(),
    };
  });
}

export function sortMyRunEntries(entries: readonly MyRunEntry[]): MyRunEntry[] {
  return [...entries].sort(compareByStartDateDescending);
}

export function filterMyRunEntries(
  entries: readonly MyRunEntry[],
  filters: MyRunFilters,
): MyRunEntry[] {
  return entries.filter((entry) => matchesRunFilters(entry.run, filters));
}

export function hasActiveFilters(filters: MyRunFilters): boolean {
  return hasActiveRunFilters(filters);
}
