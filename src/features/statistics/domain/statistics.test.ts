import { describe, expect, it } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import { UNKNOWN_CAMPAIGN_LABEL } from '../../my-runs/domain/my-run-list';
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  cloneDeep,
  invalidAspect,
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { buildStatistics } from './statistics';

type RunOverrides = NonNullable<Parameters<typeof makeValidRun>[0]>;
type RunFactory = (overrides?: RunOverrides) => CampaignRun;

function makeCatalogEntry(campaignId: string, campaignSpanishName: string): CampaignCatalogEntry {
  return { campaignId, campaignSpanishName, coverUrl: `/campaigns/${campaignId}/cover.webp` };
}

// Spanish collation puts 'Génesis Mutante' before 'Guardianes de la Galaxia'
// (accented 'é' sorts with 'e'); plain code-unit order would place it last.
const CATALOG: readonly CampaignCatalogEntry[] = [
  makeCatalogEntry('001', 'La Carrera al Infinito'),
  makeCatalogEntry('002', 'Génesis Mutante'),
  makeCatalogEntry('003', 'La Sombra del Titán Loco'),
  makeCatalogEntry('004', 'Guardianes de la Galaxia'),
];

function makePlayer(playerNumber: number, overrides: Partial<PlayerData> = {}): PlayerData {
  return {
    playerNumber,
    playerName: `Player ${playerNumber}`,
    heroeId: `HERO-${playerNumber}`,
    heroeName: 'Spider-Man',
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...overrides,
  };
}

function makePlayers(count: number): PlayerData[] {
  return Array.from({ length: count }, (_, index) => makePlayer(index + 1));
}

function makeRun(
  factory: RunFactory,
  runId: string,
  playerCount: number,
  overrides: RunOverrides = {},
): CampaignRun {
  return factory({ runId, playerCount, players: makePlayers(playerCount), ...overrides });
}

describe('buildStatistics summary', () => {
  it('counts every run once and reports one figure per status', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '001' }),
      makeValidRun({ runId: 'R2', campaignId: '999' }),
      makeCompletedRun({ runId: 'R3', campaignId: '002' }),
      makeAbandonedRun({ runId: 'R4', campaignId: '001' }),
      makeLostRun({ runId: 'R5', campaignId: '999' }),
    ];

    const { summary } = buildStatistics(runs, CATALOG);

    expect(summary).toEqual({
      total: 5,
      inProgress: 2,
      completed: 1,
      abandoned: 1,
      lost: 1,
      campaignsStarted: 3,
      campaignsCompleted: 1,
      completionRate: 33,
    });
  });

  it('counts distinct known campaigns plus the unknown bucket once as started', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '001' }),
      makeValidRun({ runId: 'R2', campaignId: '001' }),
      makeAbandonedRun({ runId: 'R3', campaignId: '002' }),
      makeValidRun({ runId: 'R4', campaignId: '999' }),
      makeLostRun({ runId: 'R5', campaignId: '777' }),
    ];

    expect(buildStatistics(runs, CATALOG).summary.campaignsStarted).toBe(3);
  });

  it('counts campaigns with at least one completed run', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '001' }),
      makeCompletedRun({ runId: 'R2', campaignId: '002' }),
      makeAbandonedRun({ runId: 'R3', campaignId: '002' }),
      makeLostRun({ runId: 'R4', campaignId: '999' }),
      makeCompletedRun({ runId: 'R5', campaignId: '999' }),
    ];

    const { summary } = buildStatistics(runs, CATALOG);

    expect(summary.campaignsStarted).toBe(3);
    expect(summary.campaignsCompleted).toBe(2);
  });

  it.each([
    {
      description: 'one completed out of three closed runs',
      runs: [makeCompletedRun({ runId: 'R1' }), makeAbandonedRun({ runId: 'R2' }), makeLostRun({ runId: 'R3' })],
      expected: 33,
    },
    {
      description: 'two completed out of three closed runs',
      runs: [makeCompletedRun({ runId: 'R1' }), makeCompletedRun({ runId: 'R2' }), makeLostRun({ runId: 'R3' })],
      expected: 67,
    },
    {
      description: 'every closed run completed',
      runs: [makeCompletedRun({ runId: 'R1' })],
      expected: 100,
    },
  ])('rounds the completion rate to a whole percentage for $description', ({ runs, expected }) => {
    expect(buildStatistics(runs, CATALOG).summary.completionRate).toBe(expected);
  });

  it('returns a null completion rate when no run is closed', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '001' }),
      makeValidRun({ runId: 'R2', campaignId: '002' }),
    ];

    expect(buildStatistics(runs, CATALOG).summary.completionRate).toBeNull();
  });

  it('ignores runs in progress in the completion rate', () => {
    const runs = [
      makeCompletedRun({ runId: 'R1' }),
      makeAbandonedRun({ runId: 'R2' }),
      makeValidRun({ runId: 'R3' }),
      makeValidRun({ runId: 'R4' }),
    ];

    expect(buildStatistics(runs, CATALOG).summary.completionRate).toBe(50);
  });
});

describe('buildStatistics campaign rows', () => {
  it('builds one row per campaign bucket with the per-status counts', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '001' }),
      makeCompletedRun({ runId: 'R2', campaignId: '001' }),
      makeAbandonedRun({ runId: 'R3', campaignId: '001' }),
      makeLostRun({ runId: 'R4', campaignId: '002' }),
    ];

    const { campaigns } = buildStatistics(runs, CATALOG);

    expect(campaigns).toEqual([
      {
        campaignKey: '001',
        campaignName: 'La Carrera al Infinito',
        inProgress: 1, completed: 1, abandoned: 1, lost: 0, total: 3,
      },
      {
        campaignKey: '002',
        campaignName: 'Génesis Mutante',
        inProgress: 0, completed: 0, abandoned: 0, lost: 1, total: 1,
      },
    ]);
  });

  it('groups runs from unknown campaigns into a single row', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '404' }),
      makeLostRun({ runId: 'R2', campaignId: '777' }),
      makeCompletedRun({ runId: 'R3', campaignId: '001' }),
    ];

    const { campaigns } = buildStatistics(runs, CATALOG);

    expect(campaigns).toEqual([
      {
        campaignKey: null,
        campaignName: 'Campaña no disponible',
        inProgress: 1, completed: 0, abandoned: 0, lost: 1, total: 2,
      },
      {
        campaignKey: '001',
        campaignName: 'La Carrera al Infinito',
        inProgress: 0, completed: 1, abandoned: 0, lost: 0, total: 1,
      },
    ]);
    expect(UNKNOWN_CAMPAIGN_LABEL).toBe('Campaña no disponible');
  });

  it('orders rows by total descending and Spanish name ascending on ties', () => {
    const runs = [
      makeValidRun({ runId: 'R1', campaignId: '004' }),
      makeValidRun({ runId: 'R2', campaignId: '002' }),
      makeCompletedRun({ runId: 'R3', campaignId: '001' }),
      makeAbandonedRun({ runId: 'R4', campaignId: '001' }),
    ];

    const { campaigns } = buildStatistics(runs, CATALOG);

    expect(campaigns.map(({ campaignName, total }) => [campaignName, total])).toEqual([
      ['La Carrera al Infinito', 2],
      ['Génesis Mutante', 1],
      ['Guardianes de la Galaxia', 1],
    ]);
  });
});

describe('buildStatistics distributions', () => {
  it('counts runs per observed player count from 1 to 4 in ascending order', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 3),
      makeRun(makeValidRun, 'R2', 3),
      makeRun(makeValidRun, 'R3', 1),
      makeRun(makeValidRun, 'R4', 2),
      makeRun(makeValidRun, 'R5', 4),
      makeRun(makeValidRun, 'R6', 5),
      makeRun(makeValidRun, 'R7', 0),
    ];

    const { playerCounts } = buildStatistics(runs, CATALOG);

    expect(playerCounts.map(({ value, count }) => [value, count])).toEqual([
      [1, 1],
      [2, 1],
      [3, 2],
      [4, 1],
    ]);
  });

  it('counts a hero once per run, skips blank names and orders ties by name', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 2, {
        players: [makePlayer(1, { heroeName: 'Spider-Man' }), makePlayer(2, { heroeName: 'Spider-Man' })],
      }),
      makeRun(makeValidRun, 'R2', 2, {
        players: [
          makePlayer(1, { heroeName: 'Spider-Man' }),
          makePlayer(2, { heroeName: 'Capitana Marvel' }),
        ],
      }),
      makeRun(makeValidRun, 'R3', 2, {
        players: [
          makePlayer(1, { heroeName: 'Black Widow' }),
          makePlayer(2, { heroeName: '   ' }),
        ],
      }),
    ];

    const { heroes } = buildStatistics(runs, CATALOG);

    expect(heroes).toEqual([
      { value: 'Spider-Man', label: 'Spider-Man', count: 2 },
      { value: 'Black Widow', label: 'Black Widow', count: 1 },
      { value: 'Capitana Marvel', label: 'Capitana Marvel', count: 1 },
    ]);
  });

  it('counts player slots per currently stored aspect with the shared labels', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 2, {
        players: [
          makePlayer(1, { aspects: ['LEADERSHIP'] }),
          makePlayer(2, { aspects: ['JUSTICE'] }),
        ],
      }),
      makeRun(makeValidRun, 'R2', 2, {
        players: [
          makePlayer(1, { aspects: ['LEADERSHIP'] }),
          makePlayer(2, { aspects: [invalidAspect()] }),
        ],
      }),
      makeRun(makeValidRun, 'R3', 2, {
        players: [
          makePlayer(1, { aspects: ['AGGRESSION'] }),
          makePlayer(2, { aspects: ['PROTECTION'] }),
        ],
      }),
      makeRun(makeValidRun, 'R4', 1, {
        players: [makePlayer(1, { aspects: ['POOL'] })],
      }),
    ];

    const { aspects } = buildStatistics(runs, CATALOG);

    expect(aspects).toEqual([
      { value: 'LEADERSHIP', label: 'Liderazgo', count: 2 },
      { value: 'AGGRESSION', label: 'Agresividad', count: 1 },
      { value: 'JUSTICE', label: 'Justicia', count: 1 },
      { value: 'POOL', label: 'Masacrismo', count: 1 },
      { value: 'PROTECTION', label: 'Protección', count: 1 },
    ]);
  });

  it('counts both Spiderwoman aspects and adds no aspect count for Adam Warlock', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 1, {
        players: [
          makePlayer(1, {
            heroeId: 'SPWO',
            heroeName: 'Spiderwoman',
            aspects: ['LEADERSHIP', 'JUSTICE'],
          }),
        ],
      }),
      makeRun(makeValidRun, 'R2', 1, {
        players: [
          makePlayer(1, {
            heroeId: 'ADWA',
            heroeName: 'Adam Warlock',
            aspects: [],
          }),
        ],
      }),
    ];

    const { aspects } = buildStatistics(runs, CATALOG);

    expect(aspects).toEqual([
      { value: 'JUSTICE', label: 'Justicia', count: 1 },
      { value: 'LEADERSHIP', label: 'Liderazgo', count: 1 },
    ]);
    expect(aspects.map(({ value }) => value)).not.toContain('MULTIASPECT');
  });

  it('ignores invalid stored aspect values while counting valid ones in the same list', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 1, {
        players: [makePlayer(1, { aspects: ['JUSTICE', invalidAspect()] })],
      }),
    ];

    const { aspects } = buildStatistics(runs, CATALOG);

    expect(aspects).toEqual([{ value: 'JUSTICE', label: 'Justicia', count: 1 }]);
  });

  it('counts observed campaign difficulties in canonical order', () => {
    const runs = [
      makeRun(makeValidRun, 'R1', 1, { campaignDifficulty: 'NORMAL' }),
      makeRun(makeValidRun, 'R2', 1, { campaignDifficulty: 'NORMAL' }),
      makeRun(makeValidRun, 'R3', 1, { campaignDifficulty: 'EXPERT' }),
      makeRun(makeValidRun, 'R4', 1, { campaignDifficulty: 'EXPERT' }),
      makeRun(makeValidRun, 'R5', 1, { campaignDifficulty: 'EXPERT' }),
    ];

    const { difficulties } = buildStatistics(runs, CATALOG);

    expect(difficulties).toEqual([
      { value: 'NORMAL', label: 'Normal', count: 2 },
      { value: 'EXPERT', label: 'Experto', count: 3 },
    ]);

    const onlyExpert = [makeRun(makeValidRun, 'R6', 1, { campaignDifficulty: 'EXPERT' })];
    expect(buildStatistics(onlyExpert, CATALOG).difficulties).toEqual([
      { value: 'EXPERT', label: 'Experto', count: 1 },
    ]);
  });
});

describe('buildStatistics recent runs', () => {
  it('returns the five latest runs ordered by start date and run id', () => {
    const runs = [
      makeValidRun({ runId: 'R1', startDate: '2026-11-01', campaignId: '001' }),
      makeValidRun({ runId: 'R2', startDate: '2026-11-05', campaignId: '002' }),
      makeValidRun({ runId: 'R3', startDate: '2026-11-03', campaignId: '999' }),
      makeCompletedRun({ runId: 'R5', startDate: '2026-11-10', campaignId: '001' }),
      makeAbandonedRun({ runId: 'R4', startDate: '2026-11-10', campaignId: '002' }),
      makeLostRun({ runId: 'R6', startDate: '2026-11-07', campaignId: '001' }),
    ];

    const { recentRuns } = buildStatistics(runs, CATALOG);

    expect(recentRuns).toEqual([
      {
        runId: 'R4',
        campaignName: 'Génesis Mutante',
        status: 'ABANDONED',
        startDate: '2026-11-10',
      },
      {
        runId: 'R5',
        campaignName: 'La Carrera al Infinito',
        status: 'COMPLETED',
        startDate: '2026-11-10',
      },
      {
        runId: 'R6',
        campaignName: 'La Carrera al Infinito',
        status: 'LOST',
        startDate: '2026-11-07',
      },
      {
        runId: 'R2',
        campaignName: 'Génesis Mutante',
        status: 'IN_PROGRESS',
        startDate: '2026-11-05',
      },
      {
        runId: 'R3',
        campaignName: UNKNOWN_CAMPAIGN_LABEL,
        status: 'IN_PROGRESS',
        startDate: '2026-11-03',
      },
    ]);
  });

  it('returns every run when fewer than five exist', () => {
    const runs = [
      makeCompletedRun({ runId: 'R1', startDate: '2026-11-02' }),
      makeValidRun({ runId: 'R2', startDate: '2026-11-01' }),
    ];

    const { recentRuns } = buildStatistics(runs, CATALOG);

    expect(recentRuns.map(({ runId }) => runId)).toEqual(['R1', 'R2']);
  });
});

describe('buildStatistics edge cases', () => {
  it('returns a neutral dashboard when there are no runs', () => {
    expect(buildStatistics([], CATALOG)).toEqual({
      summary: {
        total: 0,
        inProgress: 0,
        completed: 0,
        abandoned: 0,
        lost: 0,
        campaignsStarted: 0,
        campaignsCompleted: 0,
        completionRate: null,
      },
      campaigns: [],
      playerCounts: [],
      heroes: [],
      aspects: [],
      difficulties: [],
      recentRuns: [],
    });
  });

  it('keeps invalid legacy players in totals and skips their distributions', () => {
    const runs = [
      makeValidRun({
        runId: 'R1',
        campaignId: '001',
        players: [makePlayer(1, { heroeName: '', aspects: [invalidAspect()] })],
      }),
      makeCompletedRun({
        runId: 'R2',
        campaignId: '002',
        players: [makePlayer(1, { aspects: ['LEADERSHIP'] })],
      }),
    ];

    const statistics = buildStatistics(runs, CATALOG);

    expect(statistics.summary.total).toBe(2);
    expect(statistics.summary.inProgress).toBe(1);
    expect(statistics.summary.completed).toBe(1);
    expect(statistics.campaigns).toHaveLength(2);
    expect(statistics.heroes).toEqual([
      { value: 'Spider-Man', label: 'Spider-Man', count: 1 },
    ]);
    expect(statistics.aspects).toEqual([
      { value: 'LEADERSHIP', label: 'Liderazgo', count: 1 },
    ]);
  });

  it('does not mutate the runs or the catalog', () => {
    const runs = [
      makeCompletedRun({
        runId: 'R1',
        campaignId: '002',
        startDate: '2026-11-10',
        players: [makePlayer(1, { aspects: ['LEADERSHIP'] })],
      }),
      makeValidRun({
        runId: 'R2',
        players: [makePlayer(1, { aspects: [invalidAspect()] })],
      }),
    ];
    const catalog = [...CATALOG];
    const runsBefore = cloneDeep(runs);
    const catalogBefore = cloneDeep(catalog);

    buildStatistics(runs, catalog);

    expect(runs).toEqual(runsBefore);
    expect(catalog).toEqual(catalogBefore);
  });
});
