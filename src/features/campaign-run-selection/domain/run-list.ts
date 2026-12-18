import type {
  CampaignRun,
  CampaignStatus,
  Difficulty,
} from '../../run-lifecycle/domain/campaign-run';
import { getAspectLabel } from '../../run-lifecycle/domain/run-labels';

export type SortField = 'playerCount' | 'startDate' | 'aspect' | 'hero' | 'status';
export type SortDirection = 'asc' | 'desc';

const STATUS_ORDER: Readonly<Record<CampaignStatus, number>> = {
  IN_PROGRESS: 0,
  COMPLETED: 1,
  LOST: 2,
  ABANDONED: 3,
};

export interface RunListEntry {
  runId: string;
  startDate: string;
  playerCount: number;
  heroNames: string[];
  aspects: string[];
  campaignDifficulty: Difficulty;
  status: CampaignStatus;
}

const LOCALE = 'es';
const LOCALE_OPTIONS: Intl.CollatorOptions = { sensitivity: 'base', numeric: true };

function firstText(values: readonly string[]): string | undefined {
  const [first] = values;
  if (first === undefined || first === '') return undefined;
  return first;
}

function sortValueOf(entry: RunListEntry, field: SortField): string | number | undefined {
  switch (field) {
    case 'playerCount':
      return entry.playerCount;
    case 'startDate':
      return entry.startDate;
    case 'hero':
      return firstText(entry.heroNames);
    case 'aspect': {
      const raw = firstText(entry.aspects);
      return raw === undefined ? undefined : getAspectLabel(raw);
    }
    case 'status':
      return STATUS_ORDER[entry.status];
  }
}

function comparePresentValues(left: string | number, right: string | number): number {
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }

  const leftText = String(left);
  const rightText = String(right);

  return leftText.localeCompare(rightText, LOCALE, LOCALE_OPTIONS);
}

export function buildRunListEntries(
  runs: readonly CampaignRun[],
  campaignId: string,
): RunListEntry[] {
  return runs
    .filter((run) => run.campaignId === campaignId)
    .map((run) => ({
      runId: run.runId,
      startDate: run.startDate,
      playerCount: run.playerCount,
      heroNames: run.players.map((player) => player.heroeName),
      aspects: run.players.flatMap((player) => player.aspects),
      campaignDifficulty: run.campaignDifficulty,
      status: run.status,
    }));
}

export function sortRunListEntries(
  entries: readonly RunListEntry[],
  field: SortField,
  direction: SortDirection = 'desc',
): RunListEntry[] {
  const factor = field === 'status' || direction === 'asc' ? 1 : -1;

  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((left, right) => {
      const leftValue = sortValueOf(left.entry, field);
      const rightValue = sortValueOf(right.entry, field);

      if (leftValue === undefined || rightValue === undefined) {
        if (leftValue === undefined && rightValue === undefined) {
          return left.index - right.index;
        }
        return leftValue === undefined ? 1 : -1;
      }

      const comparison = comparePresentValues(leftValue, rightValue) * factor;
      return comparison !== 0 ? comparison : left.index - right.index;
    })
    .map(({ entry }) => entry);
}
