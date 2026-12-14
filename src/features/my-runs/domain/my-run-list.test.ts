import { describe, expect, it } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  DEFAULT_MY_RUN_FILTERS,
  UNKNOWN_CAMPAIGN_LABEL,
  buildMyRunEntries,
  filterMyRunEntries,
  hasActiveFilters,
  sortMyRunEntries,
} from './my-run-list';
import type { MyRunEntry } from './my-run-list';

function makeCatalogEntry(campaignId: string, campaignSpanishName: string): CampaignCatalogEntry {
  return { campaignId, campaignSpanishName, coverUrl: `/campaigns/${campaignId}/cover.webp` };
}

// Spanish collation puts 'Génesis Mutante' before 'Guardianes de la Galaxia'
// (accented 'é' sorts with 'e'); plain code-unit order would place it last.
const CATALOG: readonly CampaignCatalogEntry[] = [
  makeCatalogEntry('003', 'La Sombra del Titán Loco'),
  makeCatalogEntry('001', 'Génesis Mutante'),
  makeCatalogEntry('002', 'Guardianes de la Galaxia'),
];

const runIdsOf = (entries: readonly MyRunEntry[]): string[] =>
  entries.map((entry) => entry.run.runId);

describe('buildMyRunEntries', () => {
  it('resolves each run campaign name from the catalog by campaignId', () => {
    const runs: CampaignRun[] = [
      makeValidRun({ runId: 'run-1', campaignId: '001' }),
      makeValidRun({ runId: 'run-2', campaignId: '002' }),
    ];

    const entries = buildMyRunEntries(runs, CATALOG);

    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.campaignKey)).toEqual(['001', '002']);
    expect(entries.map((entry) => entry.campaignName)).toEqual([
      'Génesis Mutante',
      'Guardianes de la Galaxia',
    ]);
    expect(entries[0].run).toBe(runs[0]);
  });

  it('marks runs with a missing or blank catalog name as unknown', () => {
    const runs: CampaignRun[] = [
      makeValidRun({ runId: 'run-1', campaignId: '999' }),
      makeValidRun({ runId: 'run-2', campaignId: '004' }),
    ];
    const catalog = [...CATALOG, makeCatalogEntry('004', '   ')];

    const entries = buildMyRunEntries(runs, catalog);

    expect(entries.map((entry) => entry.campaignKey)).toEqual([null, null]);
    expect(entries.map((entry) => entry.campaignName)).toEqual([
      'Campaña no disponible',
      'Campaña no disponible',
    ]);
    expect(UNKNOWN_CAMPAIGN_LABEL).toBe('Campaña no disponible');
    expect(buildMyRunEntries([], CATALOG)).toEqual([]);
  });
});

describe('sortMyRunEntries', () => {
  it('orders by startDate descending and breaks ties by runId in plain string order', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-2', startDate: '2026-02-10' }),
        makeValidRun({ runId: 'run-old', startDate: '2025-12-01' }),
        makeValidRun({ runId: 'run-10', startDate: '2026-02-10' }),
        makeValidRun({ runId: 'run-new', startDate: '2026-03-05' }),
      ],
      CATALOG,
    );

    // The tie-break is code-unit order, so 'run-10' precedes 'run-2'.
    expect(runIdsOf(sortMyRunEntries(entries))).toEqual(['run-new', 'run-10', 'run-2', 'run-old']);
  });

  it('does not mutate the input array', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-a', startDate: '2026-01-01' }),
        makeValidRun({ runId: 'run-b', startDate: '2026-04-01' }),
      ],
      CATALOG,
    );

    const sorted = sortMyRunEntries(entries);

    expect(runIdsOf(sorted)).toEqual(['run-b', 'run-a']);
    expect(runIdsOf(entries)).toEqual(['run-a', 'run-b']);
    expect(sorted).not.toBe(entries);
  });
});

function makePlayer(
  playerNumber: number,
  playerName: string,
  aspect: HeroAspect,
) {
  return {
    ...makeValidNormalPlayer({ playerName, aspect }),
    playerNumber,
  };
}

describe('filterMyRunEntries', () => {
  const entries = buildMyRunEntries(
    [
      makeValidRun({
        runId: 'run-1',
        campaignId: '001',
        status: 'IN_PROGRESS',
        playerCount: 1,
        players: [makePlayer(1, 'Ana', 'LEADERSHIP')],
      }),
      makeValidRun({
        runId: 'run-2',
        campaignId: '001',
        status: 'COMPLETED',
        playerCount: 2,
        players: [
          makePlayer(1, 'Ana', 'LEADERSHIP'),
          makePlayer(2, 'Luis', 'JUSTICE'),
        ],
      }),
      makeValidRun({
        runId: 'run-3',
        campaignId: '002',
        status: 'COMPLETED',
        playerCount: 1,
        players: [makePlayer(1, 'Marta', 'AGGRESSION')],
      }),
      makeValidRun({
        runId: 'run-4',
        campaignId: '999',
        status: 'ABANDONED',
        playerCount: 2,
        players: [
          makePlayer(1, 'Ana', 'PROTECTION'),
          makePlayer(2, 'Luis', 'LEADERSHIP'),
        ],
      }),
    ],
    CATALOG,
  );

  it('returns every entry when all filters are null', () => {
    const all = filterMyRunEntries(entries, { playerCount: null, status: null, aspect: null });

    expect(runIdsOf(all)).toEqual(['run-1', 'run-2', 'run-3', 'run-4']);
  });

  it('keeps only the selected status', () => {
    const completed = filterMyRunEntries(entries, {
      playerCount: null,
      status: 'COMPLETED',
      aspect: null,
    });

    expect(runIdsOf(completed)).toEqual(['run-2', 'run-3']);
  });

  it('keeps only the selected player count', () => {
    const onePlayer = filterMyRunEntries(entries, {
      playerCount: 1,
      status: null,
      aspect: null,
    });
    const twoPlayers = filterMyRunEntries(entries, {
      playerCount: 2,
      status: null,
      aspect: null,
    });

    expect(runIdsOf(onePlayer)).toEqual(['run-1', 'run-3']);
    expect(runIdsOf(twoPlayers)).toEqual(['run-2', 'run-4']);
  });

  it('keeps runs where at least one player has the selected aspect', () => {
    const justice = filterMyRunEntries(entries, {
      playerCount: null,
      status: null,
      aspect: 'JUSTICE',
    });
    const leadership = filterMyRunEntries(entries, {
      playerCount: null,
      status: null,
      aspect: 'LEADERSHIP',
    });
    const protection = filterMyRunEntries(entries, {
      playerCount: null,
      status: null,
      aspect: 'PROTECTION',
    });

    expect(runIdsOf(justice)).toEqual(['run-2']);
    expect(runIdsOf(leadership)).toEqual(['run-1', 'run-2', 'run-4']);
    expect(runIdsOf(protection)).toEqual(['run-4']);
  });

  it('combines filters with AND', () => {
    const completedTwoPlayersJustice = filterMyRunEntries(entries, {
      playerCount: 2,
      status: 'COMPLETED',
      aspect: 'JUSTICE',
    });
    const completedTwoPlayersProtection = filterMyRunEntries(entries, {
      playerCount: 2,
      status: 'COMPLETED',
      aspect: 'PROTECTION',
    });
    const abandonedOnePlayer = filterMyRunEntries(entries, {
      playerCount: 1,
      status: 'ABANDONED',
      aspect: null,
    });

    expect(runIdsOf(completedTwoPlayersJustice)).toEqual(['run-2']);
    expect(completedTwoPlayersProtection).toEqual([]);
    expect(abandonedOnePlayer).toEqual([]);
  });
});

describe('hasActiveFilters', () => {
  it('is false when all filters are null', () => {
    expect(hasActiveFilters({ playerCount: null, status: null, aspect: null })).toBe(false);
  });

  it('is true when any filter is set', () => {
    expect(hasActiveFilters({ playerCount: 2, status: null, aspect: null })).toBe(true);
    expect(hasActiveFilters({ playerCount: null, status: 'COMPLETED', aspect: null })).toBe(true);
    expect(hasActiveFilters({ playerCount: null, status: null, aspect: 'JUSTICE' })).toBe(true);
  });
});

describe('DEFAULT_MY_RUN_FILTERS', () => {
  it('starts with all filters set to null', () => {
    expect(DEFAULT_MY_RUN_FILTERS).toEqual({ playerCount: null, status: null, aspect: null });
    expect(hasActiveFilters(DEFAULT_MY_RUN_FILTERS)).toBe(false);
  });
});
