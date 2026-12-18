import { describe, expect, it } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  DEFAULT_MY_RUN_FILTERS,
  UNKNOWN_CAMPAIGN_FILTER,
  UNKNOWN_CAMPAIGN_LABEL,
  buildMyRunCampaignOptions,
  buildMyRunEntries,
  countActiveMyRunFilters,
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

describe('UNKNOWN_CAMPAIGN_FILTER', () => {
  it('is a non-empty string', () => {
    expect(typeof UNKNOWN_CAMPAIGN_FILTER).toBe('string');
    expect(UNKNOWN_CAMPAIGN_FILTER.trim().length).toBeGreaterThan(0);
  });
});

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

describe('buildMyRunCampaignOptions', () => {
  it('returns one option per campaign with entries using the catalog Spanish name', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-1', campaignId: '002' }),
        makeValidRun({ runId: 'run-2', campaignId: '001' }),
        makeValidRun({ runId: 'run-3', campaignId: '001' }),
      ],
      CATALOG,
    );

    expect(buildMyRunCampaignOptions(entries)).toEqual([
      { value: '001', label: 'Génesis Mutante' },
      { value: '002', label: 'Guardianes de la Galaxia' },
    ]);
  });

  it('orders options by campaign id ascending regardless of entry order', () => {
    const catalog = [...CATALOG, makeCatalogEntry('005', 'La Tiranía de Cráneo Rojo')];
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-5', campaignId: '005' }),
        makeValidRun({ runId: 'run-1', campaignId: '001' }),
        makeValidRun({ runId: 'run-2', campaignId: '002' }),
      ],
      catalog,
    );

    expect(buildMyRunCampaignOptions(entries).map((option) => option.value)).toEqual([
      '001',
      '002',
      '005',
    ]);
  });

  it('omits catalog campaigns that have no entries', () => {
    const entries = buildMyRunEntries(
      [makeValidRun({ runId: 'run-1', campaignId: '001' })],
      CATALOG,
    );

    expect(buildMyRunCampaignOptions(entries).map((option) => option.value)).toEqual(['001']);
  });

  it('appends a single unavailable option last when entries include unresolved campaigns', () => {
    const catalog = [...CATALOG, makeCatalogEntry('004', '   ')];
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-missing', campaignId: '999' }),
        makeValidRun({ runId: 'run-blank', campaignId: '004' }),
        makeValidRun({ runId: 'run-2', campaignId: '002' }),
        makeValidRun({ runId: 'run-1', campaignId: '001' }),
      ],
      catalog,
    );

    expect(buildMyRunCampaignOptions(entries)).toEqual([
      { value: '001', label: 'Génesis Mutante' },
      { value: '002', label: 'Guardianes de la Galaxia' },
      { value: UNKNOWN_CAMPAIGN_FILTER, label: 'Campaña no disponible' },
    ]);
  });

  it('adds no unavailable option when there are no unresolved entries', () => {
    const entries = buildMyRunEntries(
      [makeValidRun({ runId: 'run-1', campaignId: '001' })],
      CATALOG,
    );

    const options = buildMyRunCampaignOptions(entries);

    expect(options.some((option) => option.value === UNKNOWN_CAMPAIGN_FILTER)).toBe(false);
    expect(options).toEqual([{ value: '001', label: 'Génesis Mutante' }]);
  });

  it('does not mutate the input array', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-2', campaignId: '002' }),
        makeValidRun({ runId: 'run-1', campaignId: '001' }),
      ],
      CATALOG,
    );
    const snapshot = [...entries];

    buildMyRunCampaignOptions(entries);

    expect(entries).toEqual(snapshot);
    expect(runIdsOf(entries)).toEqual(['run-2', 'run-1']);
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
    ...makeValidNormalPlayer({ playerName, aspects: [aspect] }),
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

  it('returns every entry when all filter groups are empty', () => {
    const all = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(all)).toEqual(['run-1', 'run-2', 'run-3', 'run-4']);
  });

  it('keeps only the selected status', () => {
    const completed = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: ['COMPLETED'],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(completed)).toEqual(['run-2', 'run-3']);
  });

  it('keeps only the selected player count', () => {
    const twoPlayers = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: [],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(twoPlayers)).toEqual(['run-2', 'run-4']);
  });

  it('unions multiple selected player counts', () => {
    const oneOrTwoPlayers = filterMyRunEntries(entries, {
      playerCounts: [1, 2],
      statuses: [],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(oneOrTwoPlayers)).toEqual(['run-1', 'run-2', 'run-3', 'run-4']);
  });

  it('keeps runs where at least one player has the selected aspect', () => {
    const justice = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: ['JUSTICE'],
      campaigns: [],
    });
    const leadership = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: ['LEADERSHIP'],
      campaigns: [],
    });
    const protection = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: ['PROTECTION'],
      campaigns: [],
    });

    expect(runIdsOf(justice)).toEqual(['run-2']);
    expect(runIdsOf(leadership)).toEqual(['run-1', 'run-2', 'run-4']);
    expect(runIdsOf(protection)).toEqual(['run-4']);
  });

  it('combines filter groups with AND', () => {
    const completedTwoPlayersJustice = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: ['COMPLETED'],
      aspects: ['JUSTICE'],
      campaigns: [],
    });
    const completedTwoPlayersProtection = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: ['COMPLETED'],
      aspects: ['PROTECTION'],
      campaigns: [],
    });
    const abandonedOnePlayer = filterMyRunEntries(entries, {
      playerCounts: [1],
      statuses: ['ABANDONED'],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(completedTwoPlayersJustice)).toEqual(['run-2']);
    expect(completedTwoPlayersProtection).toEqual([]);
    expect(abandonedOnePlayer).toEqual([]);
  });

  it('does not restrict the list when no campaign is selected', () => {
    const all = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: [],
    });
    const completed = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: ['COMPLETED'],
      aspects: [],
      campaigns: [],
    });

    expect(runIdsOf(all)).toEqual(['run-1', 'run-2', 'run-3', 'run-4']);
    expect(runIdsOf(completed)).toEqual(['run-2', 'run-3']);
  });

  it('keeps only runs from the selected campaign', () => {
    const genesis = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: ['001'],
    });

    expect(runIdsOf(genesis)).toEqual(['run-1', 'run-2']);
  });

  it('unions multiple selected campaigns with OR', () => {
    const oneOrTwo = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: ['001', '002'],
    });

    expect(runIdsOf(oneOrTwo)).toEqual(['run-1', 'run-2', 'run-3']);
  });

  it('combines campaign selection with the other groups using AND', () => {
    const completedGenesis = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: ['COMPLETED'],
      aspects: [],
      campaigns: ['001'],
    });
    const twoPlayerGenesis = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: [],
      aspects: [],
      campaigns: ['001'],
    });
    const twoPlayerCompletedGenesis = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: ['COMPLETED'],
      aspects: ['JUSTICE'],
      campaigns: ['001'],
    });
    const completedTwoPlayerGuardians = filterMyRunEntries(entries, {
      playerCounts: [2],
      statuses: ['COMPLETED'],
      aspects: [],
      campaigns: ['002'],
    });

    expect(runIdsOf(completedGenesis)).toEqual(['run-2']);
    expect(runIdsOf(twoPlayerGenesis)).toEqual(['run-2']);
    expect(runIdsOf(twoPlayerCompletedGenesis)).toEqual(['run-2']);
    expect(runIdsOf(completedTwoPlayerGuardians)).toEqual([]);
  });

  it('matches every unresolved-campaign entry when the unknown option is selected', () => {
    const catalog = [...CATALOG, makeCatalogEntry('004', '   ')];
    const unresolvedEntries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-missing', campaignId: '999' }),
        makeValidRun({ runId: 'run-blank', campaignId: '004' }),
        makeValidRun({ runId: 'run-known', campaignId: '001' }),
      ],
      catalog,
    );

    const unknownOnly = filterMyRunEntries(unresolvedEntries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: [UNKNOWN_CAMPAIGN_FILTER],
    });
    const knownAndUnknown = filterMyRunEntries(unresolvedEntries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: ['001', UNKNOWN_CAMPAIGN_FILTER],
    });
    const unknownInFixture = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: [UNKNOWN_CAMPAIGN_FILTER],
    });
    const guardiansAndUnknown = filterMyRunEntries(entries, {
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: ['002', UNKNOWN_CAMPAIGN_FILTER],
    });

    expect(runIdsOf(unknownOnly)).toEqual(['run-missing', 'run-blank']);
    expect(runIdsOf(knownAndUnknown)).toEqual(['run-missing', 'run-blank', 'run-known']);
    expect(runIdsOf(unknownInFixture)).toEqual(['run-4']);
    expect(runIdsOf(guardiansAndUnknown)).toEqual(['run-3', 'run-4']);
  });
});

describe('hasActiveFilters', () => {
  it('is false when all filter groups are empty', () => {
    expect(hasActiveFilters({ playerCounts: [], statuses: [], aspects: [], campaigns: [] })).toBe(
      false,
    );
  });

  it('is true when any filter group is non-empty', () => {
    expect(
      hasActiveFilters({ playerCounts: [2], statuses: [], aspects: [], campaigns: [] }),
    ).toBe(true);
    expect(
      hasActiveFilters({ playerCounts: [], statuses: ['COMPLETED'], aspects: [], campaigns: [] }),
    ).toBe(true);
    expect(
      hasActiveFilters({ playerCounts: [], statuses: [], aspects: ['JUSTICE'], campaigns: [] }),
    ).toBe(true);
    expect(
      hasActiveFilters({ playerCounts: [], statuses: [], aspects: [], campaigns: ['001'] }),
    ).toBe(true);
  });
});

describe('countActiveMyRunFilters', () => {
  it('returns 0 for the default filters', () => {
    expect(countActiveMyRunFilters(DEFAULT_MY_RUN_FILTERS)).toBe(0);
  });

  it('sums base checked values and campaign selections', () => {
    expect(
      countActiveMyRunFilters({
        playerCounts: [1, 3],
        statuses: ['COMPLETED'],
        aspects: ['JUSTICE', 'POOL'],
        campaigns: ['001', '002'],
      }),
    ).toBe(7);
  });

  it('counts campaign-only selections', () => {
    expect(
      countActiveMyRunFilters({
        playerCounts: [],
        statuses: [],
        aspects: [],
        campaigns: ['001', '002'],
      }),
    ).toBe(2);
  });
});

describe('DEFAULT_MY_RUN_FILTERS', () => {
  it('starts with all filter groups empty', () => {
    expect(DEFAULT_MY_RUN_FILTERS).toEqual({
      playerCounts: [],
      statuses: [],
      aspects: [],
      campaigns: [],
    });
    expect(hasActiveFilters(DEFAULT_MY_RUN_FILTERS)).toBe(false);
  });
});
