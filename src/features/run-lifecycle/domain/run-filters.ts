import type { CampaignRun, CampaignStatus } from './campaign-run';

export interface RunFilters {
  readonly playerCount: number | null;
  readonly status: CampaignStatus | null;
  readonly aspect: string | null;
}

export const DEFAULT_RUN_FILTERS: RunFilters = Object.freeze({
  playerCount: null,
  status: null,
  aspect: null,
});

export function matchesRunFilters(run: CampaignRun, filters: RunFilters): boolean {
  if (filters.playerCount !== null && run.playerCount !== filters.playerCount) return false;
  if (filters.status !== null && run.status !== filters.status) return false;
  if (filters.aspect !== null && !run.players.some((player) => player.aspect === filters.aspect)) {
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

export function hasActiveRunFilters(filters: RunFilters): boolean {
  return filters.playerCount !== null || filters.status !== null || filters.aspect !== null;
}
