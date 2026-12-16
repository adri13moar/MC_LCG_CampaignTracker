import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  DEFAULT_RUN_FILTERS,
  countActiveRunFilters,
  matchesRunFilters,
} from '../../run-lifecycle/domain/run-filters';
import type { RunFilters } from '../../run-lifecycle/domain/run-filters';

export const UNKNOWN_CAMPAIGN_LABEL = 'Campaña no disponible';
export const UNKNOWN_CAMPAIGN_FILTER = 'unknown';

export interface MyRunFilters extends RunFilters {
  readonly campaigns: readonly string[];
}

export const DEFAULT_MY_RUN_FILTERS: MyRunFilters = Object.freeze({
  ...DEFAULT_RUN_FILTERS,
  campaigns: Object.freeze([]),
});

export interface MyRunEntry {
  readonly run: CampaignRun;
  readonly campaignKey: string | null;
  readonly campaignName: string;
}

export interface MyRunCampaignOption {
  readonly value: string;
  readonly label: string;
}

function hasUsableName(name: string): boolean {
  return name.trim() !== '';
}

// Code-unit order, independent of the runtime locale.
function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareByStartDateDescending(left: MyRunEntry, right: MyRunEntry): number {
  if (left.run.startDate !== right.run.startDate) {
    return left.run.startDate < right.run.startDate ? 1 : -1;
  }
  return compareCodeUnits(left.run.runId, right.run.runId);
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

export function matchesMyRunFilters(entry: MyRunEntry, filters: MyRunFilters): boolean {
  if (!matchesRunFilters(entry.run, filters)) {
    return false;
  }
  return (
    filters.campaigns.length === 0 ||
    filters.campaigns.includes(entry.campaignKey ?? UNKNOWN_CAMPAIGN_FILTER)
  );
}

export function filterMyRunEntries(
  entries: readonly MyRunEntry[],
  filters: MyRunFilters,
): MyRunEntry[] {
  return entries.filter((entry) => matchesMyRunFilters(entry, filters));
}

export function hasActiveFilters(filters: MyRunFilters): boolean {
  return countActiveMyRunFilters(filters) > 0;
}

export function countActiveMyRunFilters(filters: MyRunFilters): number {
  return countActiveRunFilters(filters) + filters.campaigns.length;
}

export function buildMyRunCampaignOptions(
  entries: readonly MyRunEntry[],
): MyRunCampaignOption[] {
  const optionsByValue = new Map<string, MyRunCampaignOption>();
  let hasUnknownCampaign = false;

  entries.forEach((entry) => {
    if (entry.campaignKey === null) {
      hasUnknownCampaign = true;
      return;
    }
    if (!optionsByValue.has(entry.campaignKey)) {
      optionsByValue.set(entry.campaignKey, {
        value: entry.campaignKey,
        label: entry.campaignName,
      });
    }
  });

  const options = [...optionsByValue.values()].sort((left, right) =>
    compareCodeUnits(left.value, right.value),
  );

  if (hasUnknownCampaign) {
    options.push({ value: UNKNOWN_CAMPAIGN_FILTER, label: UNKNOWN_CAMPAIGN_LABEL });
  }

  return options;
}
