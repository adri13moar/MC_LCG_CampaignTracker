import type { CampaignRun, CampaignStatus } from './campaign-run';

export interface RunFilters {
  readonly playerCounts: readonly number[];
  readonly statuses: readonly CampaignStatus[];
  readonly aspects: readonly string[];
}

export const DEFAULT_RUN_FILTERS: RunFilters = Object.freeze({
  playerCounts: Object.freeze([]),
  statuses: Object.freeze([]),
  aspects: Object.freeze([]),
});

export function matchesRunFilters(run: CampaignRun, filters: RunFilters): boolean {
  if (filters.playerCounts.length > 0 && !filters.playerCounts.includes(run.playerCount)) {
    return false;
  }
  if (filters.statuses.length > 0 && !filters.statuses.includes(run.status)) {
    return false;
  }
  if (
    filters.aspects.length > 0 &&
    !run.players.some((player) =>
      player.aspects.some((aspect) => filters.aspects.includes(aspect)),
    )
  ) {
    return false;
  }
  return true;
}

export function filterRunsByFilters(
  runs: readonly CampaignRun[],
  filters: RunFilters,
): CampaignRun[] {
  return runs.filter((run) => matchesRunFilters(run, filters));
}

export function countActiveRunFilters(filters: RunFilters): number {
  return filters.playerCounts.length + filters.statuses.length + filters.aspects.length;
}

export function hasActiveRunFilters(filters: RunFilters): boolean {
  return countActiveRunFilters(filters) > 0;
}
