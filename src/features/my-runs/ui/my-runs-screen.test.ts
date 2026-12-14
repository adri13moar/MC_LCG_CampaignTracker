import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type {
  CampaignRun,
  HeroAspect,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import { ASPECT_LABELS } from '../../run-lifecycle/domain/run-labels';
import {
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createMyRunsScreen } from './my-runs-screen';
import type { MyRunsScreenDeps } from './my-runs-screen';

const CATALOG: readonly CampaignCatalogEntry[] = [
  { campaignId: '001', campaignSpanishName: 'La Tiranía de Cráneo Rojo', coverUrl: 'cover-001.png' },
  { campaignId: '002', campaignSpanishName: 'Los Más Buscados de la Galaxia', coverUrl: 'cover-002.png' },
  { campaignId: '003', campaignSpanishName: 'La Sombra del Titán Loco', coverUrl: 'cover-003.png' },
  { campaignId: '005', campaignSpanishName: 'Génesis Mutante', coverUrl: 'cover-005.png' },
];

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

function stateOf(root: HTMLElement): string | undefined {
  return root.dataset.state;
}

function cardIds(root: HTMLElement): string[] {
  return queryAll(root, '[data-role="run-card"]').map((card) => card.dataset.runId ?? '');
}

function select(
  root: HTMLElement,
  role: 'player-count-filter' | 'status-filter' | 'aspect-filter',
): HTMLSelectElement {
  const element = query(root, `[data-role="${role}"]`);
  if (!(element instanceof HTMLSelectElement)) {
    throw new Error(`Expected a native <select> for ${role}`);
  }
  return element;
}

function optionEntries(selectElement: HTMLSelectElement): Array<{ value: string; label: string }> {
  return Array.from(selectElement.options, (option) => ({
    value: option.value,
    label: (option.textContent ?? '').trim(),
  }));
}

function labelTextFor(selectElement: HTMLSelectElement): string {
  const label = selectElement.closest('label');
  if (label === null) throw new Error('Expected the select to be wrapped in a <label>');
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('select').forEach((node) => node.remove());
  return textOf(clone);
}

function changeValue(selectElement: HTMLSelectElement, value: string): void {
  selectElement.value = value;
  selectElement.dispatchEvent(new Event('change', { bubbles: true }));
}

function makeBaseRuns(): CampaignRun[] {
  return [
    makeValidRun({ runId: 'run-old', campaignId: '001', startDate: '2025-12-01' }),
    makeCompletedRun({ runId: 'run-tie-a', campaignId: '001', startDate: '2026-02-10' }),
    makeCompletedRun({ runId: 'run-tie-b', campaignId: '002', startDate: '2026-02-10' }),
    makeAbandonedRun({ runId: 'run-new', campaignId: '005', startDate: '2026-03-05' }),
  ];
}

const BASE_ORDER = ['run-new', 'run-tie-a', 'run-tie-b', 'run-old'];

const ASPECT_FILTER_ORDER: readonly HeroAspect[] = [
  'LEADERSHIP',
  'JUSTICE',
  'AGGRESSION',
  'PROTECTION',
  'POOL',
];

function makePlayer(playerNumber: number, aspect: HeroAspect): PlayerData {
  return { ...makeValidNormalPlayer({ aspect }), playerNumber };
}

function makeFilterRuns(): CampaignRun[] {
  return [
    makeValidRun({
      runId: 'run-single-leadership',
      startDate: '2026-05-01',
      playerCount: 1,
      players: [makePlayer(1, 'LEADERSHIP')],
    }),
    makeCompletedRun({
      runId: 'run-two-justice',
      startDate: '2026-05-02',
      playerCount: 2,
      players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'JUSTICE')],
    }),
    makeCompletedRun({
      runId: 'run-two-aggression',
      startDate: '2026-05-03',
      playerCount: 2,
      players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'AGGRESSION')],
    }),
    makeValidRun({
      runId: 'run-three-justice',
      startDate: '2026-05-04',
      playerCount: 3,
      players: [
        makePlayer(1, 'LEADERSHIP'),
        makePlayer(2, 'JUSTICE'),
        makePlayer(3, 'PROTECTION'),
      ],
    }),
  ];
}

function createHarness(
  runs: readonly CampaignRun[] = [],
  catalog: readonly CampaignCatalogEntry[] = CATALOG,
) {
  const repository = new InMemoryRunRepository([...runs]);
  const onEnterRun = vi.fn<(run: CampaignRun, campaignName: string | undefined) => void>();
  const onOpenCampaigns = vi.fn<() => void>();
  const deps: MyRunsScreenDeps = {
    repository,
    loadCatalog: async () => catalog.map((entry) => ({ ...entry })),
    onEnterRun,
    onOpenCampaigns,
  };

  const screen = createMyRunsScreen(deps);
  mounted = screen.element;
  document.body.append(screen.element);

  return { screen, repository, onEnterRun, onOpenCampaigns };
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  document.body.replaceChildren();
});

describe('createMyRunsScreen structure', () => {
  it('renders the section root, the "Mis partidas" heading and the hidden loading skeleton before load() resolves', async () => {
    const harness = createHarness(makeBaseRuns());
    const root = harness.screen.element;

    expect(root.tagName).toBe('SECTION');
    expect(root.classList.contains('my-runs')).toBe(true);
    expect(root.dataset.role).toBe('my-runs');
    expect(stateOf(root)).toBe('loading');

    const headings = queryAll(root, 'h1');
    expect(headings).toHaveLength(1);
    expect(textOf(headings[0])).toBe('Mis partidas');

    const skeletons = queryAll(root, '[data-role="run-skeleton"]');
    expect(skeletons).toHaveLength(3);
    skeletons.forEach((skeleton) => {
      expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    });
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();

    const pending = harness.screen.load();
    expect(stateOf(root)).toBe('loading');
    expect(queryAll(root, '[data-role="run-skeleton"]')).toHaveLength(3);
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();
    await pending;
  });

  it('renders the ready state with default filters and one card per run after load()', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    expect(stateOf(root)).toBe('ready');

    const filterBar = required(root, '[data-role="filter-bar"]');
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCount = select(panel, 'player-count-filter');
    const status = select(panel, 'status-filter');
    const aspect = select(panel, 'aspect-filter');
    expect(playerCount.value).toBe('');
    expect(status.value).toBe('');
    expect(aspect.value).toBe('');
    expect(labelTextFor(playerCount)).toBe('Jugadores');
    expect(labelTextFor(status)).toBe('Estado');
    expect(labelTextFor(aspect)).toBe('Aspecto');
    expect(query(root, '[data-role="campaign-filter"]')).toBeNull();

    const list = required(root, '[data-role="run-list"]');
    expect(list.tagName).toBe('UL');
    const cards = queryAll(list, '[data-role="run-card"]');
    expect(cards).toHaveLength(4);
    cards.forEach((card) => {
      expect(card.tagName).toBe('LI');
    });
    expect(cardIds(root)).toEqual(BASE_ORDER);
  });

  it('renders every card field with Spanish status, difficulty and aspect labels', async () => {
    const run = makeValidRun({
      runId: 'run-two-players',
      campaignId: '001',
      status: 'IN_PROGRESS',
      startDate: '2026-04-02',
      campaignDifficulty: 'EXPERT',
      playerCount: 2,
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          currentHp: 10,
        },
        {
          playerNumber: 2,
          playerName: 'Luis',
          heroeId: 'BLCK',
          heroeName: 'Black Widow',
          aspect: 'JUSTICE',
          currentHp: 9,
        },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const harness = createHarness([run]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-two-players"]',
    );
    expect(textOf(required(card, '[data-field="campaign-name"]'))).toBe(
      'La Tiranía de Cráneo Rojo',
    );

    const status = required(card, '[data-field="status"]');
    expect(status.dataset.value).toBe('IN_PROGRESS');
    expect(textOf(status)).toBe('En curso');

    expect(textOf(required(card, '[data-field="start-date"]'))).toBe('2026-04-02');
    expect(textOf(required(card, '[data-field="player-count"]'))).toBe('2');

    const difficulty = required(card, '[data-field="difficulty"]');
    expect(difficulty.dataset.value).toBe('EXPERT');
    expect(textOf(difficulty)).toBe('Experto');

    expect(textOf(required(card, '[data-field="scenarios-completed"]'))).toBe('3/5');

    const heroEntries = queryAll(
      required(card, '[data-role="hero-list"]'),
      '[data-role="hero-entry"]',
    );
    expect(heroEntries).toHaveLength(2);

    expect(textOf(required(heroEntries[0], '[data-role="hero-name"]'))).toBe('Spider-Man');
    const leadership = required(heroEntries[0], '[data-role="aspect-chip"]');
    expect(leadership.dataset.value).toBe('LEADERSHIP');
    expect(textOf(leadership)).toBe('Liderazgo');

    expect(textOf(required(heroEntries[1], '[data-role="hero-name"]'))).toBe('Black Widow');
    const justice = required(heroEntries[1], '[data-role="aspect-chip"]');
    expect(justice.dataset.value).toBe('JUSTICE');
    expect(textOf(justice)).toBe('Justicia');
  });

  it('matches the campaign card layout with the status on the heroes row', async () => {
    const run = makeValidRun({ runId: 'run-layout', campaignId: '001' });
    const harness = createHarness([run]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-layout"]',
    );
    const fields = Array.from(card.children)
      .filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement && child.dataset.field !== undefined,
      )
      .map((child) => child.dataset.field);
    expect(fields).toEqual([
      'campaign-name',
      'player-count',
      'difficulty',
      'scenarios-completed',
      'start-date',
    ]);

    const heroesRow = required(card, '[data-role="heroes-row"]');
    expect(required(heroesRow, '[data-field="status"]').dataset.value).toBe(run.status);
    expect(required(heroesRow, '[data-role="hero-list"]')).not.toBeNull();
  });

  it('falls back to the raw stored value when a legacy run carries an unknown aspect', async () => {
    // Stored runs may predate the `HeroAspect` union and keep unknown values.
    const legacyRun = {
      ...makeValidRun({ runId: 'run-legacy-aspect', campaignId: '001', playerCount: 1 }),
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'MYSTIC',
          currentHp: null,
        },
      ],
    } as unknown as CampaignRun;

    const harness = createHarness([legacyRun]);
    await harness.screen.load();
    await harness.repository.getAll();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-legacy-aspect"]',
    );
    const heroEntry = required(card, '[data-role="hero-entry"]');
    const aspect = required(heroEntry, '[data-role="aspect-chip"]');
    expect(aspect.dataset.value).toBe('MYSTIC');
    expect(aspect.textContent).toBe('MYSTIC');
  });

  it('renders "Sin héroes asignados" when a run has no players', async () => {
    const harness = createHarness([
      makeValidRun({ runId: 'run-no-players', playerCount: 0, players: [] }),
    ]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-no-players"]',
    );
    expect(queryAll(card, '[data-role="hero-entry"]')).toHaveLength(0);
    expect(textOf(required(card, '[data-role="heroes-empty"]'))).toBe('Sin héroes asignados');
  });

  it('exposes the exact accessible name on "Entrar" and enters the run with its campaign name', async () => {
    const run = makeValidRun({ runId: 'run-enter', campaignId: '001', status: 'IN_PROGRESS' });
    const harness = createHarness([run]);
    await harness.screen.load();

    const button = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-enter"] [data-role="run-actions"] [data-action="enter"]',
    );
    expect(button.tagName).toBe('BUTTON');
    expect(textOf(button)).toBe('Entrar');
    expect(button.getAttribute('aria-label')).toBe(
      'Entrar en La Tiranía de Cráneo Rojo (En curso)',
    );

    button.click();

    expect(harness.onEnterRun).toHaveBeenCalledTimes(1);
    expect(harness.onEnterRun).toHaveBeenCalledWith(run, 'La Tiranía de Cráneo Rojo');
  });

  it('passes an undefined campaign name when entering a run with an unknown campaign', async () => {
    const run = makeValidRun({ runId: 'run-unknown', campaignId: '999' });
    const harness = createHarness([run]);
    await harness.screen.load();

    const button = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-unknown"] [data-action="enter"]',
    );
    button.click();

    expect(harness.onEnterRun).toHaveBeenCalledTimes(1);
    expect(harness.onEnterRun).toHaveBeenCalledWith(run, undefined);
  });

  it('renders the progress of a lost run whose campaign is absent from the catalog', async () => {
    const run = makeLostRun({
      runId: 'run-lost-unknown',
      campaignId: '999',
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'FAILED' },
      },
    });
    const harness = createHarness([run]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-lost-unknown"]',
    );
    expect(textOf(required(card, '[data-field="campaign-name"]'))).toBe('Campaña no disponible');
    expect(textOf(required(card, '[data-field="scenarios-completed"]'))).toBe('4/5');
  });
});

describe('createMyRunsScreen filters', () => {
  it('offers exactly the five status options with their Spanish labels in order', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(optionEntries(select(harness.screen.element, 'status-filter'))).toEqual([
      { value: '', label: 'Todos' },
      { value: 'IN_PROGRESS', label: 'En curso' },
      { value: 'COMPLETED', label: 'Completada' },
      { value: 'ABANDONED', label: 'Abandonada' },
      { value: 'LOST', label: 'Derrotada' },
    ]);
  });

  it('offers "Todos" plus the four player count options in order', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(optionEntries(select(harness.screen.element, 'player-count-filter'))).toEqual([
      { value: '', label: 'Todos' },
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' },
    ]);
  });

  it('offers all aspect options with their Spanish labels after "Todos"', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(optionEntries(select(harness.screen.element, 'aspect-filter'))).toEqual([
      { value: '', label: 'Todos' },
      ...ASPECT_FILTER_ORDER.map((value) => ({ value, label: ASPECT_LABELS[value] })),
    ]);
  });

  it('labels a run with an absent campaign as "Campaña no disponible"', async () => {
    const harness = createHarness([
      makeValidRun({ runId: 'run-known', campaignId: '001', startDate: '2026-02-01' }),
      makeValidRun({ runId: 'run-unknown', campaignId: '999', startDate: '2026-01-15' }),
    ]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-unknown"]',
    );
    expect(textOf(required(card, '[data-field="campaign-name"]'))).toBe('Campaña no disponible');
  });

  it('filters by status without remounting the filter bar, the panel, the list or the selects', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCount = select(root, 'player-count-filter');
    const status = select(root, 'status-filter');
    const aspect = select(root, 'aspect-filter');
    const list = required(root, '[data-role="run-list"]');

    status.focus();
    changeValue(status, 'COMPLETED');

    expect(cardIds(root)).toEqual(['run-tie-a', 'run-tie-b']);
    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(root.contains(status)).toBe(true);
    expect(required(root, '[data-role="status-filter"]')).toBe(status);
    expect(required(root, '[data-role="player-count-filter"]')).toBe(playerCount);
    expect(required(root, '[data-role="aspect-filter"]')).toBe(aspect);
    expect(document.activeElement).toBe(status);
    expect(required(root, '[data-role="run-list"]')).toBe(list);
  });

  it('combines the player count, status and aspect filters as an intersection', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;

    changeValue(select(root, 'player-count-filter'), '2');
    expect(cardIds(root)).toEqual(['run-two-aggression', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');

    changeValue(select(root, 'player-count-filter'), '');
    changeValue(select(root, 'aspect-filter'), 'JUSTICE');
    expect(cardIds(root)).toEqual(['run-three-justice', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');

    changeValue(select(root, 'player-count-filter'), '2');
    changeValue(select(root, 'status-filter'), 'COMPLETED');
    expect(cardIds(root)).toEqual(['run-two-justice']);
    expect(stateOf(root)).toBe('ready');
  });

  it('shows the no-results state and "Limpiar filtros" resets all three filters', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    changeValue(select(root, 'status-filter'), 'ABANDONED');
    changeValue(select(root, 'player-count-filter'), '2');

    expect(stateOf(root)).toBe('no-results');
    expect(cardIds(root)).toEqual([]);
    expect(query(root, '[data-role="no-results"]')).not.toBeNull();
    expect(query(root, '[data-role="filter-bar"]')).not.toBeNull();

    const noResults = required(root, '[data-role="no-results"]');
    expect(textOf(noResults)).not.toBe('');
    const clear = required(noResults, '[data-action="clear-filters"]');
    expect(clear.tagName).toBe('BUTTON');
    expect(textOf(clear)).toBe('Limpiar filtros');

    clear.click();

    expect(stateOf(root)).toBe('ready');
    expect(select(root, 'player-count-filter').value).toBe('');
    expect(select(root, 'status-filter').value).toBe('');
    expect(select(root, 'aspect-filter').value).toBe('');
    expect(cardIds(root)).toEqual(BASE_ORDER);
    expect(harness.onEnterRun).not.toHaveBeenCalled();
    expect(harness.onOpenCampaigns).not.toHaveBeenCalled();
  });

  it('shows the empty state and "Ir a Campañas" opens the campaign list', async () => {
    const harness = createHarness([]);
    await harness.screen.load();

    const root = harness.screen.element;
    expect(stateOf(root)).toBe('empty');
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();
    expect(queryAll(root, '[data-role="run-card"]')).toHaveLength(0);

    const emptyState = required(root, '[data-role="empty-state"]');
    expect(textOf(emptyState)).not.toBe('');
    const open = required(emptyState, '[data-action="open-campaigns"]');
    expect(open.tagName).toBe('BUTTON');
    expect(textOf(open)).toBe('Ir a Campañas');

    open.click();

    expect(harness.onOpenCampaigns).toHaveBeenCalledTimes(1);
    expect(harness.onEnterRun).not.toHaveBeenCalled();
  });

  it('reloads the current data without duplicating the heading or filters', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    expect(cardIds(root)).toEqual(BASE_ORDER);

    await harness.repository.put(
      makeLostRun({ runId: 'run-newest', campaignId: '002', startDate: '2026-04-01' }),
    );
    await harness.screen.load();

    expect(queryAll(root, 'h1')).toHaveLength(1);
    expect(textOf(required(root, 'h1'))).toBe('Mis partidas');
    expect(queryAll(root, '[data-role="filter-bar"]')).toHaveLength(1);
    expect(queryAll(root, '[data-role="run-filter-panel"]')).toHaveLength(1);
    expect(queryAll(root, 'select')).toHaveLength(3);
    expect(cardIds(root)).toEqual(['run-newest', ...BASE_ORDER]);
  });
});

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

function createScreenWith(
  repository: RunRepository,
  loadCatalog: () => Promise<CampaignCatalogEntry[]>,
) {
  const screen = createMyRunsScreen({
    repository,
    loadCatalog,
    onEnterRun: vi.fn<(run: CampaignRun, campaignName: string | undefined) => void>(),
    onOpenCampaigns: vi.fn<() => void>(),
  });
  mounted = screen.element;
  document.body.append(screen.element);
  return screen;
}

describe('createMyRunsScreen loading and failure', () => {
  it('keeps the loading skeleton while the catalog promise is pending and becomes ready after it resolves', async () => {
    const catalog = deferred<CampaignCatalogEntry[]>();
    const screen = createScreenWith(new InMemoryRunRepository(makeBaseRuns()), () => catalog.promise);
    const root = screen.element;

    const pending = screen.load();

    expect(stateOf(root)).toBe('loading');
    const skeletons = queryAll(root, '[data-role="run-skeleton"]');
    expect(skeletons).toHaveLength(3);
    skeletons.forEach((skeleton) => {
      expect(skeleton.getAttribute('aria-hidden')).toBe('true');
    });
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();
    expect(queryAll(root, '[data-role="run-card"]')).toHaveLength(0);
    expect(textOf(required(root, 'h1'))).toBe('Mis partidas');

    catalog.resolve([...CATALOG]);
    await pending;

    expect(stateOf(root)).toBe('ready');
    expect(cardIds(root)).toEqual(BASE_ORDER);
    expect(query(root, '[data-role="filter-bar"]')).not.toBeNull();
  });

  it('renders the "No se pudo cargar las partidas." error when reading runs fails', async () => {
    const { repository, getAll } = createStubRepository();
    getAll.mockRejectedValue(new Error('storage unavailable'));
    const screen = createScreenWith(repository, async () => [...CATALOG]);

    await screen.load();

    const root = screen.element;
    expect(stateOf(root)).toBe('error');
    expect(textOf(required(root, '[data-role="load-error"]'))).toContain(
      'No se pudo cargar las partidas.',
    );

    const retry = required(root, '[data-action="retry"]');
    expect(retry.tagName).toBe('BUTTON');
    expect(textOf(retry)).toBe('Reintentar');
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();
    expect(queryAll(root, '[data-role="run-card"]')).toHaveLength(0);
    expect(textOf(required(root, 'h1'))).toBe('Mis partidas');
  });

  it('renders the same error when the catalog fails without leaking campaign identifiers or names', async () => {
    const repository = new InMemoryRunRepository(makeBaseRuns());
    const screen = createScreenWith(repository, async () => {
      throw new Error('catalog unavailable');
    });

    await screen.load();

    const root = screen.element;
    expect(stateOf(root)).toBe('error');
    expect(textOf(required(root, '[data-role="load-error"]'))).toContain(
      'No se pudo cargar las partidas.',
    );
    expect(textOf(required(root, '[data-action="retry"]'))).toBe('Reintentar');
    expect(queryAll(root, '[data-role="run-card"]')).toHaveLength(0);
    expect(query(root, '[data-role="filter-bar"]')).toBeNull();

    const rendered = textOf(root);
    expect(rendered).not.toContain('001');
    CATALOG.forEach((entry) => {
      expect(rendered).not.toContain(entry.campaignSpanishName);
    });
  });

  it('retries after a run-load failure and renders the runs when the retry succeeds', async () => {
    const { repository, getAll } = createStubRepository();
    getAll
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValue(makeBaseRuns());
    const screen = createScreenWith(repository, async () => [...CATALOG]);

    await screen.load();

    const root = screen.element;
    expect(stateOf(root)).toBe('error');

    required(root, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(stateOf(root)).toBe('ready');
    });

    expect(cardIds(root)).toEqual(BASE_ORDER);
    expect(query(root, '[data-role="filter-bar"]')).not.toBeNull();
    expect(getAll).toHaveBeenCalledTimes(2);
  });

  it('keeps "Reintentar" after a second failure and loads again on the third attempt', async () => {
    const { repository, getAll } = createStubRepository();
    getAll
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValueOnce(makeBaseRuns());
    const screen = createScreenWith(repository, async () => [...CATALOG]);

    await screen.load();

    const root = screen.element;
    expect(stateOf(root)).toBe('error');
    expect(getAll).toHaveBeenCalledTimes(1);

    required(root, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(getAll).toHaveBeenCalledTimes(2);
      expect(stateOf(root)).toBe('error');
    });

    const retry = required(root, '[data-action="retry"]');
    expect(retry.tagName).toBe('BUTTON');
    expect(textOf(retry)).toBe('Reintentar');
    expect(query(root, '[data-role="load-error"]')).not.toBeNull();

    retry.click();

    await vi.waitFor(() => {
      expect(getAll).toHaveBeenCalledTimes(3);
    });
    await vi.waitFor(() => {
      expect(stateOf(root)).toBe('ready');
    });

    expect(cardIds(root)).toEqual(BASE_ORDER);
  });
});
