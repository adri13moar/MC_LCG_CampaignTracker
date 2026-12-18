import { describe, expect, it } from 'vitest';

import type { HeroAspect, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  EARLY_START_DATE,
  OTHER_CAMPAIGN_ID,
  OTHER_CAMPAIGN_RUN_ID,
  SELECTION_CAMPAIGN_ID,
  SORTABLE_RUN_IDS,
  makeMixedCampaignRuns,
  makeNoPlayerRun,
  makeSortableRuns,
  makeTwoPlayerRun,
} from './test-fixtures';
import { buildRunListEntries, sortRunListEntries } from './run-list';
import type { RunListEntry, SortDirection, SortField } from './run-list';

const LOCALE = 'es';
const LOCALE_OPTIONS: Intl.CollatorOptions = { sensitivity: 'base', numeric: true };
const IDS = SORTABLE_RUN_IDS;

const ASPECT_LABELS: Record<string, string> = {
  LEADERSHIP: 'Liderazgo',
  JUSTICE: 'Justicia',
  AGGRESSION: 'Agresividad',
  PROTECTION: 'Protección',
  POOL: 'Masacrismo',
};

const FIELDS: readonly SortField[] = ['playerCount', 'startDate', 'hero', 'aspect'];

const TIE_GROUPS: Record<SortField, readonly (readonly [string, string])[]> = {
  playerCount: [
    [IDS.earlyLeadership, IDS.earlyLeadershipTie],
    [IDS.lateJustice, IDS.lateAggression],
    [IDS.midProtection, IDS.midJusticeTie],
  ],
  startDate: [
    [IDS.earlyLeadership, IDS.earlyLeadershipTie],
    [IDS.lateJustice, IDS.lateAggression],
    [IDS.midProtection, IDS.midJusticeTie],
  ],
  hero: [
    [IDS.earlyLeadership, IDS.earlyLeadershipTie],
    [IDS.lateJustice, IDS.midJusticeTie],
  ],
  aspect: [
    [IDS.earlyLeadership, IDS.earlyLeadershipTie],
    [IDS.lateJustice, IDS.midJusticeTie],
  ],
  status: [],
};

function idsOf(entries: readonly RunListEntry[]): string[] {
  return entries.map((entry) => entry.runId);
}

function firstEntry(entries: readonly RunListEntry[]): RunListEntry {
  const [first] = entries;
  if (first === undefined) throw new Error('Expected at least one run list entry.');
  return first;
}

function makePlayer(
  playerNumber: number,
  heroeId: string,
  heroeName: string,
  aspects: HeroAspect[],
): PlayerData {
  return {
    playerNumber,
    playerName: 'Ana',
    heroeId,
    heroeName,
    aspects,
    currentHp: null,
  };
}

function sortedIds(
  entries: readonly RunListEntry[],
  field: SortField,
  direction?: SortDirection,
): string[] {
  return idsOf(sortRunListEntries(entries, field, direction));
}

function compareWithMissingLast(
  leftPresent: boolean,
  rightPresent: boolean,
  comparePresent: () => number,
  direction: SortDirection,
): number {
  if (!leftPresent && !rightPresent) return 0;
  if (!leftPresent) return 1;
  if (!rightPresent) return -1;
  return comparePresent() * (direction === 'asc' ? 1 : -1);
}

function expectedTextualOrder(
  entries: readonly RunListEntry[],
  field: 'hero' | 'aspect',
  direction: SortDirection,
): string[] {
  const valueOf = (entry: RunListEntry): string | undefined => {
    const raw = field === 'hero' ? entry.heroNames[0] : entry.aspects[0];
    if (raw === undefined || raw === '') return undefined;
    return field === 'aspect' ? ASPECT_LABELS[raw] ?? raw : raw;
  };

  const sorted = [...entries].sort((left, right) => {
    const leftValue = valueOf(left);
    const rightValue = valueOf(right);
    return compareWithMissingLast(
      leftValue !== undefined,
      rightValue !== undefined,
      () => (leftValue ?? '').localeCompare(rightValue ?? '', LOCALE, LOCALE_OPTIONS),
      direction,
    );
  });

  return idsOf(sorted);
}

type SortValue = string | number | undefined;

interface SortValueGroup {
  value: SortValue;
  runIds: string[];
}

function sortValueOf(entry: RunListEntry, field: SortField): SortValue {
  switch (field) {
    case 'playerCount':
      return entry.playerCount;
    case 'startDate':
      return entry.startDate;
    case 'hero':
      return entry.heroNames[0] === undefined || entry.heroNames[0] === ''
        ? undefined
        : entry.heroNames[0];
    case 'aspect': {
      const raw = entry.aspects[0];
      if (raw === undefined || raw === '') return undefined;
      return ASPECT_LABELS[raw] ?? raw;
    }
    default:
      return undefined;
  }
}

function sameSortValue(left: SortValue, right: SortValue, field: SortField): boolean {
  if (left === undefined || right === undefined) return left === right;
  if (field === 'playerCount' || field === 'startDate') return left === right;
  return String(left).localeCompare(String(right), LOCALE, LOCALE_OPTIONS) === 0;
}

function groupBySortValue(
  ids: readonly string[],
  entries: readonly RunListEntry[],
  field: SortField,
): SortValueGroup[] {
  const valuesById = new Map<string, SortValue>(
    entries.map((entry): [string, SortValue] => [entry.runId, sortValueOf(entry, field)]),
  );
  const groups: SortValueGroup[] = [];

  for (const runId of ids) {
    const value = valuesById.get(runId);
    const group = groups.find((candidate) => sameSortValue(candidate.value, value, field));
    if (group === undefined) {
      groups.push({ value, runIds: [runId] });
    } else {
      group.runIds.push(runId);
    }
  }

  return groups;
}

describe('buildRunListEntries', () => {
  it('keeps only runs of the selected campaign', () => {
    const runs = makeMixedCampaignRuns();

    const entries = buildRunListEntries(runs, SELECTION_CAMPAIGN_ID);

    expect(idsOf(entries).slice().sort()).toEqual([...Object.values(IDS)].sort());
    expect(idsOf(entries)).not.toContain(OTHER_CAMPAIGN_RUN_ID);

    expect(idsOf(buildRunListEntries(runs, OTHER_CAMPAIGN_ID))).toEqual([OTHER_CAMPAIGN_RUN_ID]);
    expect(buildRunListEntries(runs, '999')).toEqual([]);
  });

  it('projects start date, player count, hero names, raw aspects, difficulty and status', () => {
    const entry = firstEntry(buildRunListEntries([makeTwoPlayerRun()], SELECTION_CAMPAIGN_ID));

    expect(entry).toMatchObject({
      runId: IDS.earlyLeadership,
      startDate: EARLY_START_DATE,
      playerCount: 2,
      heroNames: ['Spider-Man', 'Wolverine'],
      aspects: ['LEADERSHIP', 'AGGRESSION'],
      campaignDifficulty: 'NORMAL',
      status: 'IN_PROGRESS',
    });

    const expert = makeTwoPlayerRun({ campaignDifficulty: 'EXPERT' });
    expect(
      firstEntry(buildRunListEntries([expert], SELECTION_CAMPAIGN_ID)).campaignDifficulty,
    ).toBe('EXPERT');
  });

  it('projects empty hero and aspect lists for a run with no players', () => {
    const entry = firstEntry(buildRunListEntries([makeNoPlayerRun()], SELECTION_CAMPAIGN_ID));

    expect(entry).toMatchObject({
      runId: IDS.missingPlayers,
      playerCount: 0,
      heroNames: [],
      aspects: [],
    });
  });

  it('flattens every player aspect list in player order', () => {
    const run = makeValidRun({
      runId: '001-ASPECT-FLATTEN-001',
      campaignId: SELECTION_CAMPAIGN_ID,
      playerCount: 3,
      players: [
        makePlayer(1, 'SPWO', 'Spiderwoman', ['LEADERSHIP', 'JUSTICE']),
        makePlayer(2, 'ADWA', 'Adam Warlock', []),
        makePlayer(3, 'IRMA', 'Iron Man', ['PROTECTION']),
      ],
    });

    const entry = firstEntry(buildRunListEntries([run], SELECTION_CAMPAIGN_ID));

    expect(entry.heroNames).toEqual(['Spiderwoman', 'Adam Warlock', 'Iron Man']);
    expect(entry.aspects).toEqual(['LEADERSHIP', 'JUSTICE', 'PROTECTION']);
  });

  it('adds no aspects for an Adam Warlock player', () => {
    const run = makeValidRun({
      runId: '001-ADWA-EMPTY-001',
      campaignId: SELECTION_CAMPAIGN_ID,
      playerCount: 1,
      players: [makePlayer(1, 'ADWA', 'Adam Warlock', [])],
    });

    const entry = firstEntry(buildRunListEntries([run], SELECTION_CAMPAIGN_ID));

    expect(entry.aspects).toEqual([]);
  });
});

describe('sortRunListEntries', () => {
  it('sorts by playerCount numerically and defaults to descending', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    expect(sortedIds(entries, 'playerCount')).toEqual([
      IDS.lateJustice,
      IDS.lateAggression,
      IDS.latePool,
      IDS.earlyLeadership,
      IDS.earlyLeadershipTie,
      IDS.midProtection,
      IDS.midJusticeTie,
      IDS.missingPlayers,
    ]);
    expect(sortedIds(entries, 'playerCount')).toEqual(sortedIds(entries, 'playerCount', 'desc'));
  });

  it('sorts by startDate using the ISO date string', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    expect(sortedIds(entries, 'startDate')).toEqual([
      IDS.lateJustice,
      IDS.lateAggression,
      IDS.latePool,
      IDS.midProtection,
      IDS.midJusticeTie,
      IDS.earlyLeadership,
      IDS.earlyLeadershipTie,
      IDS.missingPlayers,
    ]);
    expect(sortedIds(entries, 'startDate')).toEqual(sortedIds(entries, 'startDate', 'desc'));
  });

  it('sorts by the first player hero name using Spanish locale comparison', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    expect(sortedIds(entries, 'hero')).toEqual(expectedTextualOrder(entries, 'hero', 'desc'));
    expect(sortedIds(entries, 'hero')).toEqual([
      IDS.latePool,
      IDS.earlyLeadership,
      IDS.earlyLeadershipTie,
      IDS.midProtection,
      IDS.lateAggression,
      IDS.lateJustice,
      IDS.midJusticeTie,
      IDS.missingPlayers,
    ]);
  });

  it('sorts by the first player Spanish aspect label using Spanish locale comparison', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    expect(sortedIds(entries, 'aspect')).toEqual(expectedTextualOrder(entries, 'aspect', 'desc'));
    expect(sortedIds(entries, 'aspect')).toEqual([
      IDS.midProtection,
      IDS.latePool,
      IDS.earlyLeadership,
      IDS.earlyLeadershipTie,
      IDS.lateJustice,
      IDS.midJusticeTie,
      IDS.lateAggression,
      IDS.missingPlayers,
    ]);
    expect(expectedTextualOrder(entries, 'aspect', 'asc')).toEqual([
      IDS.lateAggression,
      IDS.lateJustice,
      IDS.midJusticeTie,
      IDS.earlyLeadership,
      IDS.earlyLeadershipTie,
      IDS.latePool,
      IDS.midProtection,
      IDS.missingPlayers,
    ]);
  });

  it('sorts by the first flattened aspect label across players', () => {
    const spiderwomanRun = makeValidRun({
      runId: '001-SPWO-LEADERSHIP-001',
      campaignId: SELECTION_CAMPAIGN_ID,
      playerCount: 1,
      players: [makePlayer(1, 'SPWO', 'Spiderwoman', ['LEADERSHIP', 'JUSTICE'])],
    });
    const adamWarlockRun = makeValidRun({
      runId: '001-ADWA-AGGRESSION-001',
      campaignId: SELECTION_CAMPAIGN_ID,
      playerCount: 2,
      players: [
        makePlayer(1, 'ADWA', 'Adam Warlock', []),
        makePlayer(2, 'HULK', 'Hulk', ['AGGRESSION']),
      ],
    });
    const noPlayerRun = makeNoPlayerRun();
    const entries = buildRunListEntries(
      [spiderwomanRun, adamWarlockRun, noPlayerRun],
      SELECTION_CAMPAIGN_ID,
    );

    const adamEntry = entries.find((entry) => entry.runId === '001-ADWA-AGGRESSION-001');
    expect(adamEntry?.aspects).toEqual(['AGGRESSION']);

    expect(sortedIds(entries, 'aspect', 'desc')).toEqual([
      '001-SPWO-LEADERSHIP-001',
      '001-ADWA-AGGRESSION-001',
      IDS.missingPlayers,
    ]);
    expect(sortedIds(entries, 'aspect', 'asc')).toEqual([
      '001-ADWA-AGGRESSION-001',
      '001-SPWO-LEADERSHIP-001',
      IDS.missingPlayers,
    ]);
  });

  it('reverses the present-value order when ascending is requested', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);
    const repositoryOrder = idsOf(entries).filter((id) => id !== IDS.missingPlayers);

    for (const field of FIELDS) {
      const present = (direction: SortDirection): string[] =>
        sortedIds(entries, field, direction).filter((id) => id !== IDS.missingPlayers);
      const descendingGroups = groupBySortValue(present('desc'), entries, field);
      const ascendingGroups = groupBySortValue(present('asc'), entries, field);
      const values = (groups: readonly SortValueGroup[]): SortValue[] =>
        groups.map((group) => group.value);

      expect(values(ascendingGroups), field).toEqual([...values(descendingGroups)].reverse());

      for (const group of [...descendingGroups, ...ascendingGroups]) {
        expect(group.runIds, `${field}/${String(group.value)}`).toEqual(
          repositoryOrder.filter((id) => group.runIds.includes(id)),
        );
      }
    }
  });

  it('places runs without a first-player hero or aspect last in both directions', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    for (const field of ['hero', 'aspect'] as const) {
      for (const direction of ['asc', 'desc'] as const) {
        const ids = sortedIds(entries, field, direction);
        expect(ids[ids.length - 1], `${field}/${direction}`).toBe(IDS.missingPlayers);
      }
    }
  });

  it('preserves repository order for ties in both directions', () => {
    const entries = buildRunListEntries(makeSortableRuns(), SELECTION_CAMPAIGN_ID);

    for (const field of FIELDS) {
      for (const direction of ['asc', 'desc'] as const) {
        const ids = sortedIds(entries, field, direction);
        for (const [first, second] of TIE_GROUPS[field]) {
          expect(ids.indexOf(first), `${field}/${direction}/${first}`).toBeLessThan(
            ids.indexOf(second),
          );
        }
      }
    }
  });

  it('sorts by status in the fixed current, completed, failed, abandoned order regardless of direction', () => {
    const entries = buildRunListEntries(
      [
        makeTwoPlayerRun({ runId: '001-STATUS-ABANDONED', status: 'ABANDONED' }),
        makeTwoPlayerRun({ runId: '001-STATUS-LOST', status: 'LOST' }),
        makeTwoPlayerRun({ runId: '001-STATUS-IN-PROGRESS', status: 'IN_PROGRESS' }),
        makeTwoPlayerRun({ runId: '001-STATUS-COMPLETED', status: 'COMPLETED' }),
      ],
      SELECTION_CAMPAIGN_ID,
    );
    const expected = [
      '001-STATUS-IN-PROGRESS',
      '001-STATUS-COMPLETED',
      '001-STATUS-LOST',
      '001-STATUS-ABANDONED',
    ];

    expect(sortedIds(entries, 'status', 'asc')).toEqual(expected);
    expect(sortedIds(entries, 'status', 'desc')).toEqual(expected);
  });
});
