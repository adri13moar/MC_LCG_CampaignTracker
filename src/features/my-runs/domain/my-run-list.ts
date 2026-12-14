import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun, CampaignStatus } from '../../run-lifecycle/domain/campaign-run';

export const UNKNOWN_CAMPAIGN_LABEL = 'Campaña no disponible';
export const UNKNOWN_CAMPAIGN_OPTION = '__unknown__';

export type StatusFilter = 'ALL' | CampaignStatus;
export type CampaignFilter = 'ALL' | string;

export interface MyRunFilters {
  readonly status: StatusFilter;
  readonly campaign: CampaignFilter;
}

export const DEFAULT_MY_RUN_FILTERS: MyRunFilters = { status: 'ALL', campaign: 'ALL' };

export interface MyRunEntry {
  readonly run: CampaignRun;
  readonly campaignKey: string | null;
  readonly campaignName: string;
}

export interface CampaignFilterOption {
  readonly value: string;
  readonly label: string;
}

const SPANISH_COLLATION: Intl.CollatorOptions = { sensitivity: 'base' };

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
  return entries.filter((entry) => {
    if (filters.status !== 'ALL' && entry.run.status !== filters.status) {
      return false;
    }
    if (filters.campaign === 'ALL') {
      return true;
    }
    if (filters.campaign === UNKNOWN_CAMPAIGN_OPTION) {
      return entry.campaignKey === null;
    }
    return entry.campaignKey === filters.campaign;
  });
}

export function buildCampaignFilterOptions(
  entries: readonly MyRunEntry[],
): CampaignFilterOption[] {
  const labelsByKey = new Map<string, string>();
  let hasUnknownCampaign = false;

  entries.forEach((entry) => {
    if (entry.campaignKey === null) {
      hasUnknownCampaign = true;
      return;
    }
    if (!labelsByKey.has(entry.campaignKey)) {
      labelsByKey.set(entry.campaignKey, entry.campaignName);
    }
  });

  const known = [...labelsByKey.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((left, right) => left.label.localeCompare(right.label, 'es', SPANISH_COLLATION));

  if (hasUnknownCampaign) {
    known.push({ value: UNKNOWN_CAMPAIGN_OPTION, label: UNKNOWN_CAMPAIGN_LABEL });
  }

  return known;
}

export function hasActiveFilters(filters: MyRunFilters): boolean {
  return filters.status !== 'ALL' || filters.campaign !== 'ALL';
}
