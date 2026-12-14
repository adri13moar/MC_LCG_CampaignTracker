import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import { UNKNOWN_CAMPAIGN_LABEL } from '../../my-runs/domain/my-run-list';
import type {
  CampaignRun,
  CampaignStatus,
  Difficulty,
  HeroAspect,
} from '../../run-lifecycle/domain/campaign-run';
import { ASPECT_LABELS, DIFFICULTY_LABELS } from '../../run-lifecycle/domain/run-labels';

export interface StatisticsSummary {
  total: number;
  inProgress: number;
  completed: number;
  abandoned: number;
  lost: number;
  campaignsStarted: number;
  campaignsCompleted: number;
  completionRate: number | null;
}

export interface CampaignStatisticsRow {
  campaignKey: string | null;
  campaignName: string;
  inProgress: number;
  completed: number;
  abandoned: number;
  lost: number;
  total: number;
}

export interface DistributionRow<T extends string | number> {
  value: T;
  label: string;
  count: number;
}

export interface RecentRunRow {
  runId: string;
  campaignName: string;
  status: CampaignStatus;
  startDate: string;
}

export interface Statistics {
  summary: StatisticsSummary;
  campaigns: CampaignStatisticsRow[];
  playerCounts: DistributionRow<number>[];
  heroes: DistributionRow<string>[];
  aspects: DistributionRow<HeroAspect>[];
  difficulties: DistributionRow<Difficulty>[];
  recentRuns: RecentRunRow[];
}

type StatusCounterKey = 'inProgress' | 'completed' | 'abandoned' | 'lost';

const STATUS_COUNTER_KEYS: Readonly<Record<CampaignStatus, StatusCounterKey>> = {
  IN_PROGRESS: 'inProgress',
  COMPLETED: 'completed',
  ABANDONED: 'abandoned',
  LOST: 'lost',
};

const SPANISH_COLLATION: Intl.CollatorOptions = { sensitivity: 'base' };
const DIFFICULTY_ORDER: readonly Difficulty[] = ['NORMAL', 'EXPERT'];
// Widened lookup so legacy values that are not valid aspects are dropped instead of counted.
const ASPECT_LABEL_BY_VALUE: Readonly<Record<string, string | undefined>> = ASPECT_LABELS;
const MIN_PLAYER_COUNT = 1;
const MAX_PLAYER_COUNT = 4;
const RECENT_RUNS_LIMIT = 5;

export function buildStatistics(
  runs: readonly CampaignRun[],
  catalog: readonly CampaignCatalogEntry[],
): Statistics {
  const campaignNames = buildCampaignNames(catalog);
  const campaigns = buildCampaignRows(runs, campaignNames);

  return {
    summary: buildSummary(campaigns),
    campaigns,
    playerCounts: buildPlayerCountDistribution(runs),
    heroes: buildHeroDistribution(runs),
    aspects: buildAspectDistribution(runs),
    difficulties: buildDifficultyDistribution(runs),
    recentRuns: buildRecentRuns(runs, campaignNames),
  };
}

function buildCampaignNames(
  catalog: readonly CampaignCatalogEntry[],
): ReadonlyMap<string, string> {
  const namesById = new Map<string, string>();
  catalog.forEach((entry) => {
    const name = entry.campaignSpanishName.trim();
    if (name === '') return;
    namesById.set(entry.campaignId, name);
  });
  return namesById;
}

function createCampaignRow(
  campaignKey: string | null,
  campaignName: string,
): CampaignStatisticsRow {
  return {
    campaignKey,
    campaignName,
    inProgress: 0,
    completed: 0,
    abandoned: 0,
    lost: 0,
    total: 0,
  };
}

function getOrCreateCampaignRow(
  rows: Map<string | null, CampaignStatisticsRow>,
  campaignKey: string | null,
  campaignName: string,
): CampaignStatisticsRow {
  const existing = rows.get(campaignKey);
  if (existing !== undefined) return existing;

  const row = createCampaignRow(campaignKey, campaignName);
  rows.set(campaignKey, row);
  return row;
}

function buildCampaignRows(
  runs: readonly CampaignRun[],
  campaignNames: ReadonlyMap<string, string>,
): CampaignStatisticsRow[] {
  const rows = new Map<string | null, CampaignStatisticsRow>();

  runs.forEach((run) => {
    const knownName = campaignNames.get(run.campaignId);
    const row = getOrCreateCampaignRow(
      rows,
      knownName === undefined ? null : run.campaignId,
      knownName ?? UNKNOWN_CAMPAIGN_LABEL,
    );

    row.total += 1;
    row[STATUS_COUNTER_KEYS[run.status]] += 1;
  });

  return [...rows.values()].sort(compareCampaignRows);
}

function compareCampaignRows(left: CampaignStatisticsRow, right: CampaignStatisticsRow): number {
  if (left.total !== right.total) return right.total - left.total;
  return left.campaignName.localeCompare(right.campaignName, 'es', SPANISH_COLLATION);
}

function buildSummary(campaigns: readonly CampaignStatisticsRow[]): StatisticsSummary {
  const summary: StatisticsSummary = {
    total: 0,
    inProgress: 0,
    completed: 0,
    abandoned: 0,
    lost: 0,
    campaignsStarted: campaigns.length,
    campaignsCompleted: campaigns.filter((row) => row.completed > 0).length,
    completionRate: null,
  };

  campaigns.forEach((row) => {
    summary.total += row.total;
    summary.inProgress += row.inProgress;
    summary.completed += row.completed;
    summary.abandoned += row.abandoned;
    summary.lost += row.lost;
  });

  summary.completionRate = computeCompletionRate(summary);

  return summary;
}

function computeCompletionRate(summary: StatisticsSummary): number | null {
  const closed = summary.completed + summary.abandoned + summary.lost;
  if (closed === 0) return null;

  return Math.round((summary.completed / closed) * 100);
}

function increment<T>(counts: Map<T, number>, key: T): void {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}

function toDistributionRows<T extends string>(
  counts: ReadonlyMap<T, number>,
  labelOf: (value: T) => string,
): DistributionRow<T>[] {
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: labelOf(value), count }))
    .sort(compareDistributionRows);
}

function compareDistributionRows<T extends string>(
  left: DistributionRow<T>,
  right: DistributionRow<T>,
): number {
  if (left.count !== right.count) return right.count - left.count;
  return left.label.localeCompare(right.label, 'es', SPANISH_COLLATION);
}

function buildPlayerCountDistribution(runs: readonly CampaignRun[]): DistributionRow<number>[] {
  const counts = new Map<number, number>();

  runs.forEach((run) => {
    if (!Number.isInteger(run.playerCount)) return;
    if (run.playerCount < MIN_PLAYER_COUNT || run.playerCount > MAX_PLAYER_COUNT) return;
    increment(counts, run.playerCount);
  });

  return [...counts.entries()]
    .sort(([left], [right]) => left - right)
    .map(([value, count]) => ({ value, label: String(value), count }));
}

function buildHeroDistribution(runs: readonly CampaignRun[]): DistributionRow<string>[] {
  const counts = new Map<string, number>();

  runs.forEach((run) => {
    const heroesInRun = new Set<string>();
    run.players.forEach((player) => {
      if (player.heroeName.trim() === '') return;
      heroesInRun.add(player.heroeName);
    });
    heroesInRun.forEach((heroName) => increment(counts, heroName));
  });

  return toDistributionRows(counts, (heroName) => heroName);
}

function buildAspectDistribution(runs: readonly CampaignRun[]): DistributionRow<HeroAspect>[] {
  const counts = new Map<HeroAspect, number>();

  runs.forEach((run) => {
    run.players.forEach((player) => {
      if (ASPECT_LABEL_BY_VALUE[player.aspect] === undefined) return;
      increment(counts, player.aspect);
    });
  });

  return toDistributionRows(counts, (aspect) => ASPECT_LABELS[aspect]);
}

function buildDifficultyDistribution(runs: readonly CampaignRun[]): DistributionRow<Difficulty>[] {
  const counts = new Map<Difficulty, number>();
  runs.forEach((run) => increment(counts, run.campaignDifficulty));

  return DIFFICULTY_ORDER.map((difficulty) => ({
    value: difficulty,
    label: DIFFICULTY_LABELS[difficulty],
    count: counts.get(difficulty) ?? 0,
  })).filter((row) => row.count > 0);
}

function compareRecentRuns(left: CampaignRun, right: CampaignRun): number {
  if (left.startDate !== right.startDate) return left.startDate < right.startDate ? 1 : -1;
  // Code-unit order, independent of the runtime locale.
  return left.runId < right.runId ? -1 : left.runId > right.runId ? 1 : 0;
}

function buildRecentRuns(
  runs: readonly CampaignRun[],
  campaignNames: ReadonlyMap<string, string>,
): RecentRunRow[] {
  return [...runs]
    .sort(compareRecentRuns)
    .slice(0, RECENT_RUNS_LIMIT)
    .map((run) => ({
      runId: run.runId,
      campaignName: campaignNames.get(run.campaignId) ?? UNKNOWN_CAMPAIGN_LABEL,
      status: run.status,
      startDate: run.startDate,
    }));
}
