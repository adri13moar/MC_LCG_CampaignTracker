import { describe, expect, it } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  DEFAULT_MY_RUN_FILTERS,
  UNKNOWN_CAMPAIGN_LABEL,
  UNKNOWN_CAMPAIGN_OPTION,
  buildCampaignFilterOptions,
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
    expect(UNKNOWN_CAMPAIGN_OPTION).toBe('__unknown__');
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

describe('filterMyRunEntries', () => {
  const entries = buildMyRunEntries(
    [
      makeValidRun({ runId: 'run-1', campaignId: '001', status: 'IN_PROGRESS' }),
      makeValidRun({ runId: 'run-2', campaignId: '001', status: 'COMPLETED' }),
      makeValidRun({ runId: 'run-3', campaignId: '002', status: 'COMPLETED' }),
      makeValidRun({ runId: 'run-4', campaignId: '999', status: 'ABANDONED' }),
    ],
    CATALOG,
  );

  it('returns every entry when both filters are ALL', () => {
    const all = filterMyRunEntries(entries, { status: 'ALL', campaign: 'ALL' });

    expect(runIdsOf(all)).toEqual(['run-1', 'run-2', 'run-3', 'run-4']);
  });

  it('keeps only the selected status', () => {
    const completed = filterMyRunEntries(entries, { status: 'COMPLETED', campaign: 'ALL' });

    expect(runIdsOf(completed)).toEqual(['run-2', 'run-3']);
  });

  it('keeps only the selected campaign', () => {
    const campaign002 = filterMyRunEntries(entries, { status: 'ALL', campaign: '002' });

    expect(runIdsOf(campaign002)).toEqual(['run-3']);
  });

  it('combines both filters as an intersection', () => {
    const completed001 = filterMyRunEntries(entries, { status: 'COMPLETED', campaign: '001' });
    const abandoned001 = filterMyRunEntries(entries, { status: 'ABANDONED', campaign: '001' });

    expect(runIdsOf(completed001)).toEqual(['run-2']);
    expect(abandoned001).toEqual([]);
  });

  it('maps the unknown campaign option to entries without a campaign key', () => {
    const unknown = filterMyRunEntries(entries, {
      status: 'ALL',
      campaign: UNKNOWN_CAMPAIGN_OPTION,
    });

    expect(runIdsOf(unknown)).toEqual(['run-4']);
    expect(unknown.map((entry) => entry.campaignKey)).toEqual([null]);
  });
});

describe('buildCampaignFilterOptions', () => {
  it('lists each represented campaign once, sorted by label in Spanish collation', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-1', campaignId: '003' }),
        makeValidRun({ runId: 'run-2', campaignId: '001' }),
        makeValidRun({ runId: 'run-3', campaignId: '002' }),
        makeValidRun({ runId: 'run-4', campaignId: '002' }),
      ],
      CATALOG,
    );

    expect(buildCampaignFilterOptions(entries)).toEqual([
      { value: '001', label: 'Génesis Mutante' },
      { value: '002', label: 'Guardianes de la Galaxia' },
      { value: '003', label: 'La Sombra del Titán Loco' },
    ]);
  });

  it('collapses unknown campaigns into a single option placed last', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-1', campaignId: '999' }),
        makeValidRun({ runId: 'run-2', campaignId: '001' }),
        makeValidRun({ runId: 'run-3', campaignId: '777' }),
      ],
      CATALOG,
    );

    expect(buildCampaignFilterOptions(entries)).toEqual([
      { value: '001', label: 'Génesis Mutante' },
      { value: UNKNOWN_CAMPAIGN_OPTION, label: UNKNOWN_CAMPAIGN_LABEL },
    ]);
    expect(buildCampaignFilterOptions([])).toEqual([]);
  });

  it('builds options from the full entry list, independent of the active status filter', () => {
    const entries = buildMyRunEntries(
      [
        makeValidRun({ runId: 'run-1', campaignId: '001', status: 'IN_PROGRESS' }),
        makeValidRun({ runId: 'run-2', campaignId: '002', status: 'COMPLETED' }),
      ],
      CATALOG,
    );
    const options = buildCampaignFilterOptions(entries);
    const inProgress = filterMyRunEntries(entries, { status: 'IN_PROGRESS', campaign: 'ALL' });

    // Only campaign '001' is visible, yet '002' stays in the campaign options.
    expect(runIdsOf(inProgress)).toEqual(['run-1']);
    expect(options.map((option) => option.value)).toEqual(['001', '002']);
  });
});

describe('hasActiveFilters', () => {
  it('is false only when both filters are ALL', () => {
    expect(hasActiveFilters({ status: 'ALL', campaign: 'ALL' })).toBe(false);
    expect(hasActiveFilters({ status: 'COMPLETED', campaign: 'ALL' })).toBe(true);
    expect(hasActiveFilters({ status: 'ALL', campaign: '001' })).toBe(true);
    expect(hasActiveFilters({ status: 'COMPLETED', campaign: UNKNOWN_CAMPAIGN_OPTION })).toBe(
      true,
    );
  });
});

describe('DEFAULT_MY_RUN_FILTERS', () => {
  it('starts with no filters applied', () => {
    expect(DEFAULT_MY_RUN_FILTERS).toEqual({ status: 'ALL', campaign: 'ALL' });
    expect(hasActiveFilters(DEFAULT_MY_RUN_FILTERS)).toBe(false);
  });
});
