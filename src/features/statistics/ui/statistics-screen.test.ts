import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  invalidAspect,
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createStatisticsScreen } from './statistics-screen';
import type { StatisticsScreenDeps } from './statistics-screen';

const CATALOG: readonly CampaignCatalogEntry[] = [
  { campaignId: '001', campaignSpanishName: 'La Tiranía de Cráneo Rojo', coverUrl: '/covers/001.webp' },
  { campaignId: '002', campaignSpanishName: 'Los Más Buscados de la Galaxia', coverUrl: '/covers/002.webp' },
  { campaignId: '003', campaignSpanishName: 'La Sombra del Titán Loco', coverUrl: '/covers/003.webp' },
  { campaignId: '008', campaignSpanishName: 'Agentes de S.H.I.E.L.D.', coverUrl: '/covers/008.webp' },
];

const SECTION_HOOKS = [
  'statistics-summary',
  'statistics-campaigns',
  'statistics-players',
  'statistics-heroes',
  'statistics-aspects',
  'statistics-difficulties',
  'statistics-recent',
] as const;

const SECTION_HEADINGS = [
  'Resumen',
  'Por campaña',
  'Jugadores',
  'Héroes',
  'Aspectos',
  'Dificultad',
  'Actividad reciente',
] as const;

const UNKNOWN_CAMPAIGN = 'Campaña no disponible';

const TABLES = [
  { role: 'campaign-table', label: 'Por campaña', headers: ['Campaña', 'En curso', 'Completadas', 'Abandonadas', 'Derrotadas', 'Total'] },
  { role: 'player-count-table', label: 'Jugadores', headers: ['Jugadores', 'Partidas'] },
  { role: 'hero-table', label: 'Héroes', headers: ['Héroe', 'Partidas'] },
  { role: 'aspect-table', label: 'Aspectos', headers: ['Aspecto', 'Jugadores'] },
  { role: 'difficulty-table', label: 'Dificultad', headers: ['Dificultad', 'Partidas'] },
  { role: 'recent-table', label: 'Actividad reciente', headers: ['Campaña', 'Estado', 'Fecha de inicio'] },
] as const;

let mounted: HTMLElement | null = null;

function query(root: HTMLElement, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function queryAll(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = query(root, selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function textOf(element: HTMLElement): string {
  return (element.textContent ?? '').trim();
}

function headingTexts(root: HTMLElement, level: 'h1' | 'h2'): string[] {
  return queryAll(root, level).map((heading) => textOf(heading));
}

function bodyRows(table: HTMLElement): HTMLTableRowElement[] {
  return Array.from(table.querySelectorAll<HTMLTableRowElement>('tr')).filter(
    (row) => row.closest('thead') === null,
  );
}

function distributionRows(root: HTMLElement, role: string): Array<[string, string]> {
  return bodyRows(required(root, `[data-role="${role}"]`)).map((row) => {
    const cells = Array.from(row.cells);
    if (cells.length < 2) throw new Error(`Expected at least two cells in a ${role} row`);
    return [textOf(cells[0]), textOf(cells[1])] as [string, string];
  });
}

function campaignRows(root: HTMLElement): Array<Record<string, string>> {
  return bodyRows(required(root, '[data-role="campaign-table"]')).map((row) => ({
    campaignName: textOf(required(row, '[data-field="campaign-name"]')),
    inProgress: textOf(required(row, '[data-field="in-progress"]')),
    completed: textOf(required(row, '[data-field="completed"]')),
    abandoned: textOf(required(row, '[data-field="abandoned"]')),
    lost: textOf(required(row, '[data-field="lost"]')),
    total: textOf(required(row, '[data-field="total"]')),
  }));
}

function recentRows(root: HTMLElement): Array<Record<string, string>> {
  return bodyRows(required(root, '[data-role="recent-table"]')).map((row) => ({
    campaignName: textOf(required(row, '[data-field="campaign-name"]')),
    status: textOf(required(row, '[data-field="status"]')),
    startDate: textOf(required(row, '[data-field="start-date"]')),
  }));
}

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

function createHarness(runs: readonly CampaignRun[] = [], catalog = CATALOG) {
  const repository = new InMemoryRunRepository([...runs]);
  const onOpenCampaigns = vi.fn<() => void>();
  const screen = createStatisticsScreen({
    repository,
    loadCatalog: async () => catalog.map((entry) => ({ ...entry })),
    onOpenCampaigns,
  });
  mounted = screen.element;
  document.body.append(screen.element);
  return { screen, repository, onOpenCampaigns };
}

function createScreen(deps: StatisticsScreenDeps) {
  const screen = createStatisticsScreen(deps);
  mounted = screen.element;
  document.body.append(screen.element);
  return screen;
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function createStubRepository() {
  const getAll = vi.fn<() => Promise<CampaignRun[]>>();
  const repository: RunRepository = {
    get: vi.fn(),
    getAll,
    put: vi.fn(),
    delete: vi.fn(),
  };
  return { repository, getAll };
}

const SUMMARY_RUNS: readonly CampaignRun[] = [
  makeValidRun({ runId: 'run-1', campaignId: '001' }),
  makeValidRun({ runId: 'run-2', campaignId: '002' }),
  makeCompletedRun({ runId: 'run-3', campaignId: '001' }),
  makeAbandonedRun({ runId: 'run-4', campaignId: '002' }),
  makeLostRun({ runId: 'run-5', campaignId: '999' }),
];

const CAMPAIGN_RUNS: readonly CampaignRun[] = [
  makeValidRun({ runId: 'run-a', campaignId: '001' }),
  makeCompletedRun({ runId: 'run-b', campaignId: '001' }),
  makeAbandonedRun({ runId: 'run-c', campaignId: '008' }),
  makeLostRun({ runId: 'run-d', campaignId: '999' }),
];

const PLAYER_COUNT_RUNS: readonly CampaignRun[] = [
  makeValidRun({ runId: 'run-1a', playerCount: 1, players: makePlayers(1) }),
  makeValidRun({ runId: 'run-1b', playerCount: 1, players: makePlayers(1) }),
  makeValidRun({ runId: 'run-2', playerCount: 2, players: makePlayers(2) }),
  makeValidRun({ runId: 'run-3', playerCount: 3, players: makePlayers(3) }),
  makeValidRun({ runId: 'run-0', playerCount: 0, players: [] }),
];

const HERO_RUNS: readonly CampaignRun[] = [
  makeValidRun({
    runId: 'run-1',
    playerCount: 2,
    players: [makePlayer(1, { heroeName: 'Spider-Man' }), makePlayer(2, { heroeName: 'Spider-Man' })],
  }),
  makeValidRun({
    runId: 'run-2',
    playerCount: 2,
    players: [makePlayer(1, { heroeName: 'Spider-Man' }), makePlayer(2, { heroeName: 'Black Widow' })],
  }),
  makeValidRun({
    runId: 'run-3',
    playerCount: 2,
    players: [
      makePlayer(1, { heroeName: 'Black Widow' }),
      makePlayer(2, { heroeName: 'Capitana Marvel' }),
    ],
  }),
];

const ASPECT_RUNS: readonly CampaignRun[] = [
  makeValidRun({
    runId: 'run-1',
    playerCount: 2,
    players: [
      makePlayer(1, { aspects: ['LEADERSHIP'] }),
      makePlayer(2, { aspects: ['JUSTICE'] }),
    ],
  }),
  makeValidRun({
    runId: 'run-2',
    playerCount: 2,
    players: [
      makePlayer(1, { aspects: ['LEADERSHIP'] }),
      makePlayer(2, { aspects: [invalidAspect()] }),
    ],
  }),
  makeValidRun({
    runId: 'run-3',
    playerCount: 1,
    players: [makePlayer(1, { aspects: ['AGGRESSION'] })],
  }),
];

const RECENT_RUNS: readonly CampaignRun[] = [
  makeValidRun({ runId: 'run-a', campaignId: '001', startDate: '2026-11-01' }),
  makeCompletedRun({ runId: 'run-b', campaignId: '002', startDate: '2026-11-05' }),
  makeAbandonedRun({ runId: 'run-c', campaignId: '001', startDate: '2026-11-10' }),
  makeLostRun({ runId: 'run-d', campaignId: '999', startDate: '2026-11-10' }),
  makeLostRun({ runId: 'run-e', campaignId: '001', startDate: '2026-11-07' }),
  makeValidRun({ runId: 'run-f', campaignId: '002', startDate: '2026-11-03' }),
];

afterEach(() => {
  mounted?.remove();
  mounted = null;
  document.body.replaceChildren();
});

describe('createStatisticsScreen structure', () => {
  it('renders the section root, the "Estadísticas" heading and the hidden loading skeleton before load()', () => {
    const harness = createHarness(SUMMARY_RUNS);
    const root = harness.screen.element;

    expect(root.tagName).toBe('SECTION');
    expect(root.classList.contains('statistics')).toBe(true);
    expect(root.dataset.role).toBe('statistics');
    expect(root.dataset.state).toBe('loading');

    expect(headingTexts(root, 'h1')).toEqual(['Estadísticas']);
    expect(queryAll(root, 'h2')).toHaveLength(0);

    const skeletons = queryAll(root, '[data-role="statistics-skeleton"]');
    expect(skeletons).toHaveLength(3);
    skeletons.forEach((skeleton) => {
      expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    });

    SECTION_HOOKS.forEach((role) => {
      expect(query(root, `[data-role="${role}"]`)).toBeNull();
    });
    expect(queryAll(root, 'table')).toHaveLength(0);
  });

  it('renders the single "Estadísticas" h1 and the seven section headings in order after load()', async () => {
    const harness = createHarness(SUMMARY_RUNS);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(root.dataset.state).toBe('ready');
    expect(headingTexts(root, 'h1')).toEqual(['Estadísticas']);
    expect(headingTexts(root, 'h2')).toEqual([...SECTION_HEADINGS]);

    SECTION_HOOKS.forEach((role) => {
      expect(queryAll(root, `[data-role="${role}"]`)).toHaveLength(1);
    });
  });

  it('renders every summary metric with its label and its single value', async () => {
    const harness = createHarness(SUMMARY_RUNS);
    await harness.screen.load();

    const summary = required(harness.screen.element, '[data-role="statistics-summary"]');
    expect(summary.tagName).toBe('DL');

    const metrics = queryAll(summary, '[data-metric]');
    expect(metrics.map((metric) => metric.dataset.metric)).toEqual([
      'total',
      'in-progress',
      'completed',
      'abandoned',
      'lost',
      'campaigns-started',
      'campaigns-completed',
      'completion-rate',
    ]);

    const labelsAndValues = metrics.map((metric) => {
      expect(metric.querySelectorAll('dt')).toHaveLength(1);
      expect(metric.querySelectorAll('dd')).toHaveLength(1);
      return [textOf(required(metric, 'dt')), textOf(required(metric, 'dd'))];
    });

    expect(labelsAndValues).toEqual([
      ['Partidas totales', '5'],
      ['En curso', '2'],
      ['Completadas', '1'],
      ['Abandonadas', '1'],
      ['Derrotadas', '1'],
      ['Campañas empezadas', '3'],
      ['Campañas completadas', '1'],
      ['Tasa de finalización', '33%'],
    ]);
  });

  it('renders "—" as the completion rate when every run is in progress', async () => {
    const harness = createHarness([
      makeValidRun({ runId: 'run-1', campaignId: '001' }),
      makeValidRun({ runId: 'run-2', campaignId: '002' }),
    ]);
    await harness.screen.load();

    const metric = required(
      harness.screen.element,
      '[data-metric="completion-rate"]',
    );
    expect(textOf(required(metric, 'dt'))).toBe('Tasa de finalización');
    expect(textOf(required(metric, 'dd'))).toBe('—');
  });

  it('renders one campaign row per bucket with the per-status counts and the unknown bucket last', async () => {
    const harness = createHarness(CAMPAIGN_RUNS);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(campaignRows(root)).toEqual([
      { campaignName: 'La Tiranía de Cráneo Rojo', inProgress: '1', completed: '1', abandoned: '0', lost: '0', total: '2' },
      { campaignName: 'Agentes de S.H.I.E.L.D.', inProgress: '0', completed: '0', abandoned: '1', lost: '0', total: '1' },
      { campaignName: UNKNOWN_CAMPAIGN, inProgress: '0', completed: '0', abandoned: '0', lost: '1', total: '1' },
    ]);

    const rendered = textOf(root);
    expect(rendered).not.toContain('La Sombra del Titán Loco');
    expect(rendered).not.toContain('999');
  });

  it('renders one player-count row per observed count in ascending order and ignores a zero count', async () => {
    const harness = createHarness(PLAYER_COUNT_RUNS);
    await harness.screen.load();

    expect(distributionRows(harness.screen.element, 'player-count-table')).toEqual([
      ['1', '2'],
      ['2', '1'],
      ['3', '1'],
    ]);
  });

  it('counts each hero once per run and orders rows by count descending then name ascending', async () => {
    const harness = createHarness(HERO_RUNS);
    await harness.screen.load();

    expect(distributionRows(harness.screen.element, 'hero-table')).toEqual([
      ['Black Widow', '2'],
      ['Spider-Man', '2'],
      ['Capitana Marvel', '1'],
    ]);
  });

  it('renders the Spanish aspect labels, counts player slots and skips an invalid aspect', async () => {
    const harness = createHarness(ASPECT_RUNS);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(distributionRows(root, 'aspect-table')).toEqual([
      ['Liderazgo', '2'],
      ['Agresividad', '1'],
      ['Justicia', '1'],
    ]);
    expect(textOf(root)).not.toContain('UNKNOWN');
  });

  it('renders both Spiderwoman aspects and no aspect row for Adam Warlock', async () => {
    const harness = createHarness([
      makeValidRun({
        runId: 'run-spiderwoman',
        players: [
          makePlayer(1, {
            heroeId: 'SPWO',
            heroeName: 'Spiderwoman',
            aspects: ['LEADERSHIP', 'JUSTICE'],
          }),
        ],
      }),
      makeValidRun({
        runId: 'run-adam-warlock',
        players: [
          makePlayer(1, {
            heroeId: 'ADWA',
            heroeName: 'Adam Warlock',
            aspects: [],
          }),
        ],
      }),
    ]);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(distributionRows(root, 'aspect-table')).toEqual([
      ['Justicia', '1'],
      ['Liderazgo', '1'],
    ]);
    expect(textOf(root)).not.toContain('Multiaspecto');
  });

  it('renders only observed difficulties with the "Normal" and "Experto" labels in canonical order', async () => {
    const harness = createHarness([
      makeValidRun({ runId: 'run-1', campaignDifficulty: 'NORMAL' }),
      makeValidRun({ runId: 'run-2', campaignDifficulty: 'EXPERT' }),
      makeValidRun({ runId: 'run-3', campaignDifficulty: 'EXPERT' }),
    ]);
    await harness.screen.load();

    expect(distributionRows(harness.screen.element, 'difficulty-table')).toEqual([
      ['Normal', '1'],
      ['Experto', '2'],
    ]);

    const onlyExpert = createHarness([
      makeValidRun({ runId: 'run-expert', campaignDifficulty: 'EXPERT' }),
    ]);
    await onlyExpert.screen.load();
    expect(distributionRows(onlyExpert.screen.element, 'difficulty-table')).toEqual([
      ['Experto', '1'],
    ]);
  });

  it('renders at most five recent rows ordered by start date descending with the run id tie-breaker', async () => {
    const harness = createHarness(RECENT_RUNS);
    await harness.screen.load();

    expect(recentRows(harness.screen.element)).toEqual([
      { campaignName: 'La Tiranía de Cráneo Rojo', status: 'Abandonada', startDate: '2026-11-10' },
      { campaignName: UNKNOWN_CAMPAIGN, status: 'Derrotada', startDate: '2026-11-10' },
      { campaignName: 'La Tiranía de Cráneo Rojo', status: 'Derrotada', startDate: '2026-11-07' },
      { campaignName: 'Los Más Buscados de la Galaxia', status: 'Completada', startDate: '2026-11-05' },
      { campaignName: 'Los Más Buscados de la Galaxia', status: 'En curso', startDate: '2026-11-03' },
    ]);
  });

  it('wraps every table in a labelled keyboard-focusable scroll region with the agreed headers', async () => {
    const harness = createHarness(SUMMARY_RUNS);
    await harness.screen.load();

    const root = harness.screen.element;
    const scrollRegions = queryAll(root, '[data-role="table-scroll"]');
    expect(scrollRegions).toHaveLength(TABLES.length);

    TABLES.forEach(({ role, label, headers }) => {
      const table = required(root, `[data-role="${role}"]`);
      expect(table.tagName).toBe('TABLE');

      const scroll = table.closest<HTMLElement>('[data-role="table-scroll"]');
      if (scroll === null) throw new Error(`Expected a scroll region around ${role}`);
      expect(scroll.getAttribute('tabindex')).toBe('0');
      expect(scroll.getAttribute('role')).toBe('region');
      expect(scroll.getAttribute('aria-label')).toBe(label);
      expect(scroll.contains(table)).toBe(true);

      const head = required(table, 'thead');
      expect(queryAll(head, 'th').map((header) => textOf(header))).toEqual([...headers]);
    });
  });

  it('renders no filters, sorting controls, date inputs or clear-filters action in the ready state', async () => {
    const harness = createHarness(SUMMARY_RUNS);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(queryAll(root, 'select')).toHaveLength(0);
    expect(queryAll(root, 'input')).toHaveLength(0);
    expect(queryAll(root, '[type="date"]')).toHaveLength(0);
    expect(queryAll(root, '[data-action="clear-filters"]')).toHaveLength(0);
    expect(queryAll(root, '[data-role="filter-bar"]')).toHaveLength(0);
    expect(queryAll(root, '[data-role="sort-control"]')).toHaveLength(0);
  });
});

describe('createStatisticsScreen states and failure', () => {
  it('keeps the loading skeleton while the catalog is pending and becomes ready after it resolves', async () => {
    const catalog = deferred<CampaignCatalogEntry[]>();
    const screen = createScreen({
      repository: new InMemoryRunRepository([...SUMMARY_RUNS]),
      loadCatalog: () => catalog.promise,
      onOpenCampaigns: vi.fn<() => void>(),
    });
    const root = screen.element;

    void screen.load();

    expect(root.dataset.state).toBe('loading');
    const skeletons = queryAll(root, '[data-role="statistics-skeleton"]');
    expect(skeletons).toHaveLength(3);
    skeletons.forEach((skeleton) => {
      expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    });
    SECTION_HOOKS.forEach((role) => {
      expect(query(root, `[data-role="${role}"]`)).toBeNull();
    });
    expect(queryAll(root, 'table')).toHaveLength(0);
    expect(headingTexts(root, 'h1')).toEqual(['Estadísticas']);

    catalog.resolve([...CATALOG]);
    await screen.load();

    expect(root.dataset.state).toBe('ready');
    expect(headingTexts(root, 'h2')).toEqual([...SECTION_HEADINGS]);
    SECTION_HOOKS.forEach((role) => {
      expect(queryAll(root, `[data-role="${role}"]`)).toHaveLength(1);
    });
  });

  it('renders the empty state with an "Ir a Campañas" action when no run exists', async () => {
    const onOpenCampaigns = vi.fn<() => void>();
    const screen = createScreen({
      repository: new InMemoryRunRepository([]),
      loadCatalog: async () => [...CATALOG],
      onOpenCampaigns,
    });

    await screen.load();

    const root = screen.element;
    expect(root.dataset.state).toBe('empty');

    const emptyState = required(root, '[data-role="empty-state"]');
    expect(textOf(emptyState)).toContain('Aún no hay partidas');

    const openCampaigns = required(emptyState, '[data-action="open-campaigns"]');
    expect(openCampaigns.tagName).toBe('BUTTON');
    expect(textOf(openCampaigns)).toBe('Ir a Campañas');
    expect(queryAll(root, 'table')).toHaveLength(0);
    SECTION_HOOKS.forEach((role) => {
      expect(query(root, `[data-role="${role}"]`)).toBeNull();
    });
    expect(headingTexts(root, 'h1')).toEqual(['Estadísticas']);

    expect(onOpenCampaigns).not.toHaveBeenCalled();
    openCampaigns.click();
    expect(onOpenCampaigns).toHaveBeenCalledTimes(1);
  });

  it('renders the load error with "Reintentar" when reading runs fails', async () => {
    const { repository, getAll } = createStubRepository();
    getAll.mockRejectedValue(new Error('storage unavailable'));
    const screen = createScreen({
      repository,
      loadCatalog: async () => [...CATALOG],
      onOpenCampaigns: vi.fn<() => void>(),
    });

    await screen.load();

    const root = screen.element;
    expect(root.dataset.state).toBe('error');
    expect(textOf(required(root, '[data-role="load-error"]'))).toContain(
      'No se pudieron cargar las estadísticas.',
    );

    const retry = required(root, '[data-action="retry"]');
    expect(retry.tagName).toBe('BUTTON');
    expect(textOf(retry)).toBe('Reintentar');
    expect(queryAll(root, 'table')).toHaveLength(0);
    SECTION_HOOKS.forEach((role) => {
      expect(query(root, `[data-role="${role}"]`)).toBeNull();
    });
    expect(headingTexts(root, 'h1')).toEqual(['Estadísticas']);
  });

  it('shows the same load error without campaign identifiers or names when the catalog fails', async () => {
    const screen = createScreen({
      repository: new InMemoryRunRepository([...SUMMARY_RUNS]),
      loadCatalog: async () => {
        throw new Error('catalog unavailable');
      },
      onOpenCampaigns: vi.fn<() => void>(),
    });

    await screen.load();

    const root = screen.element;
    expect(root.dataset.state).toBe('error');
    expect(textOf(required(root, '[data-role="load-error"]'))).toContain(
      'No se pudieron cargar las estadísticas.',
    );
    expect(textOf(required(root, '[data-action="retry"]'))).toBe('Reintentar');

    const rendered = textOf(root);
    expect(rendered).not.toContain('001');
    CATALOG.forEach((entry) => {
      expect(rendered).not.toContain(entry.campaignSpanishName);
    });
    expect(queryAll(root, 'table')).toHaveLength(0);
    SECTION_HOOKS.forEach((role) => {
      expect(query(root, `[data-role="${role}"]`)).toBeNull();
    });
  });

  it('retries after a run-load failure and renders the dashboard when loading succeeds', async () => {
    const { repository, getAll } = createStubRepository();
    getAll
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValue([...SUMMARY_RUNS]);
    const screen = createScreen({
      repository,
      loadCatalog: async () => [...CATALOG],
      onOpenCampaigns: vi.fn<() => void>(),
    });

    await screen.load();

    const root = screen.element;
    expect(root.dataset.state).toBe('error');

    required(root, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(root.dataset.state).toBe('ready');
    });

    expect(headingTexts(root, 'h2')).toEqual([...SECTION_HEADINGS]);
    SECTION_HOOKS.forEach((role) => {
      expect(queryAll(root, `[data-role="${role}"]`)).toHaveLength(1);
    });
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it('keeps "Reintentar" after a second failure and recovers on the third attempt', async () => {
    const { repository, getAll } = createStubRepository();
    getAll
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValueOnce([...SUMMARY_RUNS]);
    const screen = createScreen({
      repository,
      loadCatalog: async () => [...CATALOG],
      onOpenCampaigns: vi.fn<() => void>(),
    });

    await screen.load();

    const root = screen.element;
    expect(root.dataset.state).toBe('error');
    expect(getAll).toHaveBeenCalledTimes(1);

    required(root, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(getAll).toHaveBeenCalledTimes(2);
      expect(root.dataset.state).toBe('error');
    });

    expect(textOf(required(root, '[data-role="load-error"]'))).toContain(
      'No se pudieron cargar las estadísticas.',
    );
    const retry = required(root, '[data-action="retry"]');
    expect(retry.tagName).toBe('BUTTON');
    expect(textOf(retry)).toBe('Reintentar');

    retry.click();

    await vi.waitFor(() => {
      expect(getAll).toHaveBeenCalledTimes(3);
    });
    await vi.waitFor(() => {
      expect(root.dataset.state).toBe('ready');
    });

    expect(headingTexts(root, 'h2')).toEqual([...SECTION_HEADINGS]);
  });
});
