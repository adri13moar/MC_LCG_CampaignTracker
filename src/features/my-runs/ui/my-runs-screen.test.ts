import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type {
  CampaignRun,
  CampaignStatus,
  HeroAspect,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import { ASPECT_LABELS, STATUS_LABELS } from '../../run-lifecycle/domain/run-labels';
import {
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { UNKNOWN_CAMPAIGN_FILTER } from '../domain/my-run-list';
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

type FilterGroupRole =
  | 'campaign-filter'
  | 'player-count-filter'
  | 'status-filter'
  | 'aspect-filter';

function filterFieldset(root: HTMLElement, role: FilterGroupRole): HTMLFieldSetElement {
  const element = query(root, `[data-role="${role}"]`);
  if (!(element instanceof HTMLFieldSetElement)) {
    throw new Error(`Expected a <fieldset> for ${role}`);
  }
  return element;
}

function legendTextFor(fieldset: HTMLFieldSetElement): string {
  const legend = fieldset.querySelector('legend');
  if (legend === null) throw new Error('Expected the fieldset to contain a <legend>');
  return textOf(legend);
}

function checkbox(
  root: HTMLElement,
  groupRole: FilterGroupRole,
  value: string,
): HTMLInputElement {
  const element = query(
    root,
    `[data-role="${groupRole}"] input[type="checkbox"][value="${value}"]`,
  );
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`Expected a checkbox with value "${value}" in ${groupRole}`);
  }
  return element;
}

function toggle(
  root: HTMLElement,
  groupRole: FilterGroupRole,
  value: string,
  checked = true,
): HTMLInputElement {
  const element = checkbox(root, groupRole, value);
  element.checked = checked;
  element.dispatchEvent(new Event('change', { bubbles: true }));
  return element;
}

function checkedValues(root: HTMLElement, groupRole: FilterGroupRole): string[] {
  return Array.from(
    filterFieldset(root, groupRole).querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    ),
  )
    .filter((element) => element.checked)
    .map((element) => element.value);
}

function checkboxEntries(
  root: HTMLElement,
  groupRole: FilterGroupRole,
): Array<{ value: string; label: string }> {
  return Array.from(
    filterFieldset(root, groupRole).querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    ),
  ).map((element) => {
    const label = element.closest('label');
    if (label === null) throw new Error('Expected the checkbox to be wrapped in a <label>');
    const clone = label.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('input').forEach((node) => node.remove());
    return { value: element.value, label: textOf(clone) };
  });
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
  'PROTECTION',
  'AGGRESSION',
  'POOL',
];

const STATUS_FILTER_ORDER: readonly CampaignStatus[] = [
  'IN_PROGRESS',
  'COMPLETED',
  'ABANDONED',
  'LOST',
];

function makePlayer(playerNumber: number, aspect: HeroAspect): PlayerData {
  return { ...makeValidNormalPlayer({ aspects: [aspect] }), playerNumber };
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

    const fieldsets = queryAll(panel, 'fieldset');
    expect(fieldsets).toHaveLength(4);
    expect(fieldsets[0]).toBe(filterFieldset(panel, 'campaign-filter'));
    expect(legendTextFor(filterFieldset(panel, 'campaign-filter'))).toBe('Campaña');
    expect(legendTextFor(filterFieldset(panel, 'player-count-filter'))).toBe('Jugadores');
    expect(legendTextFor(filterFieldset(panel, 'status-filter'))).toBe('Estado');
    expect(legendTextFor(filterFieldset(panel, 'aspect-filter'))).toBe('Aspecto');

    expect(queryAll(panel, 'input[type="checkbox"]:checked')).toHaveLength(0);
    expect(queryAll(root, 'select')).toHaveLength(0);
    expect(query(root, '[data-role="campaign-filter"]')).not.toBeNull();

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
          aspects: ['LEADERSHIP'],
          currentHp: 10,
        },
        {
          playerNumber: 2,
          playerName: 'Luis',
          heroeId: 'BLCK',
          heroeName: 'Black Widow',
          aspects: ['JUSTICE'],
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

  it('renders Multiaspecto and split chips for Adam Warlock and Spiderwoman', async () => {
    const run = makeValidRun({
      runId: 'run-aspect-chips',
      campaignId: '001',
      playerCount: 3,
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspects: [],
          currentHp: null,
        },
        {
          playerNumber: 2,
          playerName: 'Bea',
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspects: ['LEADERSHIP', 'JUSTICE'],
          currentHp: null,
        },
        {
          playerNumber: 3,
          playerName: 'Cid',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspects: ['PROTECTION'],
          currentHp: null,
        },
      ],
    });
    const harness = createHarness([run]);
    await harness.screen.load();

    const card = required(
      harness.screen.element,
      '[data-role="run-card"][data-run-id="run-aspect-chips"]',
    );
    const heroEntries = queryAll(
      required(card, '[data-role="hero-list"]'),
      '[data-role="hero-entry"]',
    );
    expect(heroEntries).toHaveLength(3);
    const [adamEntry, spiderwomanEntry, normalEntry] = heroEntries;
    if (adamEntry === undefined || spiderwomanEntry === undefined || normalEntry === undefined) {
      throw new Error('Expected three hero entries');
    }

    const adamChip = required(
      adamEntry,
      '[data-role="aspect-chip"][data-value="MULTIASPECT"]',
    );
    expect(textOf(adamChip)).toBe('Multiaspecto');
    expect(adamChip.hasAttribute('data-split')).toBe(false);
    expect(queryAll(adamEntry, '[data-role="aspect-chip"]')).toHaveLength(1);

    const spiderwomanChip = required(
      spiderwomanEntry,
      '[data-role="aspect-chip"][data-split="LEADERSHIP,JUSTICE"]',
    );
    expect(textOf(spiderwomanChip)).toBe('Liderazgo + Justicia');
    expect(spiderwomanChip.hasAttribute('data-value')).toBe(false);
    expect(queryAll(spiderwomanEntry, '[data-role="aspect-chip"]')).toHaveLength(1);

    const normalChip = required(
      normalEntry,
      '[data-role="aspect-chip"][data-value="PROTECTION"]',
    );
    expect(textOf(normalChip)).toBe('Protección');
    expect(normalChip.hasAttribute('data-split')).toBe(false);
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
          aspects: ['MYSTIC'],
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
  it('offers every status as a checkbox with its Spanish label in order', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(checkboxEntries(harness.screen.element, 'status-filter')).toEqual(
      STATUS_FILTER_ORDER.map((value) => ({ value, label: STATUS_LABELS[value] })),
    );
  });

  it('offers player count checkboxes 1 through 4 in order', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(checkboxEntries(harness.screen.element, 'player-count-filter')).toEqual(
      ['1', '2', '3', '4'].map((value) => ({ value, label: value })),
    );
  });

  it('offers every aspect as a checkbox with its Spanish label in order', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    expect(checkboxEntries(harness.screen.element, 'aspect-filter')).toEqual(
      ASPECT_FILTER_ORDER.map((value) => ({ value, label: ASPECT_LABELS[value] })),
    );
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

  it('filters by status without remounting the filter bar, the panel, the list or the checkboxes', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCount = filterFieldset(root, 'player-count-filter');
    const statusField = filterFieldset(root, 'status-filter');
    const aspect = filterFieldset(root, 'aspect-filter');
    const list = required(root, '[data-role="run-list"]');
    const completed = checkbox(root, 'status-filter', 'COMPLETED');

    completed.focus();
    toggle(root, 'status-filter', 'COMPLETED');

    expect(cardIds(root)).toEqual(['run-tie-a', 'run-tie-b']);
    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(root.contains(completed)).toBe(true);
    expect(completed.checked).toBe(true);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(document.activeElement).toBe(completed);
    expect(required(root, '[data-role="run-list"]')).toBe(list);
  });

  it('filters by player count when its checkbox is checked', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;

    toggle(root, 'player-count-filter', '2');

    expect(cardIds(root)).toEqual(['run-two-aggression', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');
  });

  it('filters by aspect when its checkbox is checked', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;

    toggle(root, 'aspect-filter', 'JUSTICE');

    expect(cardIds(root)).toEqual(['run-three-justice', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');
  });

  it('combines the player count, status and aspect filters as an intersection, re-querying after each change', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const panel = required(root, '[data-role="run-filter-panel"]');

    toggle(root, 'player-count-filter', '2');
    expect(cardIds(root)).toEqual(['run-two-aggression', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);

    toggle(root, 'status-filter', 'COMPLETED');
    expect(cardIds(root)).toEqual(['run-two-aggression', 'run-two-justice']);
    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);

    toggle(root, 'aspect-filter', 'JUSTICE');
    expect(cardIds(root)).toEqual(['run-two-justice']);
    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
  });

  it('shows the no-results state and "Limpiar filtros" resets all three filter groups', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    toggle(root, 'status-filter', 'ABANDONED');
    toggle(root, 'player-count-filter', '2');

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
    expect(queryAll(root, 'input[type="checkbox"]:checked')).toHaveLength(0);
    expect(checkedValues(root, 'player-count-filter')).toEqual([]);
    expect(checkedValues(root, 'status-filter')).toEqual([]);
    expect(checkedValues(root, 'aspect-filter')).toEqual([]);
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
    expect(queryAll(root, 'fieldset')).toHaveLength(4);
    expect(queryAll(root, 'input[type="checkbox"]:checked')).toHaveLength(0);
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

describe('createMyRunsScreen filter disclosure', () => {
  function filterToggle(root: HTMLElement): HTMLButtonElement {
    const element = required(root, '[data-role="filter-toggle"]');
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error('Expected <button data-role="filter-toggle">');
    }
    return element;
  }

  it('renders the collapsed toggle before the panel inside the ready filter bar', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);

    expect(toggleButton.tagName).toBe('BUTTON');
    expect(toggleButton.type).toBe('button');
    expect(toggleButton.dataset.action).toBe('toggle-filters');
    expect(textOf(toggleButton)).toBe('Filtros');
    expect(toggleButton.getAttribute('aria-expanded')).toBe('false');
    expect(toggleButton.hasAttribute('aria-label')).toBe(false);
    expect(query(toggleButton, '[data-role="filter-count"]')).toBeNull();

    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    expect(panel.id).not.toBe('');
    expect(panel.dataset.expanded).toBe('false');
    expect(toggleButton.getAttribute('aria-controls')).toBe(panel.id);
    expect(
      toggleButton.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    expect(queryAll(panel, 'fieldset')).toHaveLength(4);
    expect(checkedValues(root, 'player-count-filter')).toEqual([]);
    expect(checkedValues(root, 'status-filter')).toEqual([]);
    expect(checkedValues(root, 'aspect-filter')).toEqual([]);
  });

  it('toggles the disclosure attributes without remounting controls or changing filters and results', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCount = filterFieldset(root, 'player-count-filter');
    const statusField = filterFieldset(root, 'status-filter');
    const aspect = filterFieldset(root, 'aspect-filter');
    const completed = checkbox(root, 'status-filter', 'COMPLETED');

    const initialChecked = {
      playerCount: checkedValues(root, 'player-count-filter'),
      status: checkedValues(root, 'status-filter'),
      aspect: checkedValues(root, 'aspect-filter'),
    };
    const initialCards = cardIds(root);

    toggleButton.focus();
    toggleButton.click();

    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
    expect(document.activeElement).toBe(toggleButton);
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(root.contains(completed)).toBe(true);
    expect(checkedValues(root, 'player-count-filter')).toEqual(initialChecked.playerCount);
    expect(checkedValues(root, 'status-filter')).toEqual(initialChecked.status);
    expect(checkedValues(root, 'aspect-filter')).toEqual(initialChecked.aspect);
    expect(cardIds(root)).toEqual(initialCards);

    toggleButton.click();

    expect(toggleButton.getAttribute('aria-expanded')).toBe('false');
    expect(panel.dataset.expanded).toBe('false');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(root.contains(completed)).toBe(true);
    expect(cardIds(root)).toEqual(initialCards);
  });

  it('keeps the expanded disclosure mounted across filter changes and updates the count badge and accessible name', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCount = filterFieldset(root, 'player-count-filter');
    const statusField = filterFieldset(root, 'status-filter');
    const aspect = filterFieldset(root, 'aspect-filter');
    const completed = checkbox(root, 'status-filter', 'COMPLETED');

    toggleButton.click();
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');

    toggle(root, 'status-filter', 'COMPLETED');

    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(root.contains(completed)).toBe(true);
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('1');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(cardIds(root)).toEqual(['run-tie-a', 'run-tie-b']);

    toggle(root, 'player-count-filter', '2');

    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(root.contains(completed)).toBe(true);
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');

    toggle(root, 'status-filter', 'COMPLETED', false);
    toggle(root, 'player-count-filter', '2', false);

    expect(query(toggleButton, '[data-role="filter-count"]')).toBeNull();
    expect(toggleButton.hasAttribute('aria-label')).toBe(false);
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCount);
    expect(filterFieldset(root, 'status-filter')).toBe(statusField);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspect);
    expect(root.contains(completed)).toBe(true);
    expect(cardIds(root)).toEqual(BASE_ORDER);
  });

  it('clears filters from no-results, removes the badge and preserves the expanded disclosure state', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    const panel = required(filterBar, '[data-role="run-filter-panel"]');

    toggleButton.click();
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');

    toggle(root, 'status-filter', 'ABANDONED');
    toggle(root, 'player-count-filter', '2');

    expect(stateOf(root)).toBe('no-results');
    expect(cardIds(root)).toEqual([]);

    const noResults = required(root, '[data-role="no-results"]');
    expect(noResults.isConnected).toBe(true);
    expect(noResults.hidden).toBe(false);
    expect(textOf(noResults)).not.toBe('');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');

    required(noResults, '[data-action="clear-filters"]').click();

    expect(stateOf(root)).toBe('ready');
    expect(queryAll(root, 'input[type="checkbox"]:checked')).toHaveLength(0);
    expect(checkedValues(root, 'player-count-filter')).toEqual([]);
    expect(checkedValues(root, 'status-filter')).toEqual([]);
    expect(checkedValues(root, 'aspect-filter')).toEqual([]);

    const rerenderedBar = required(root, '[data-role="filter-bar"]');
    const rerenderedToggle = filterToggle(rerenderedBar);
    const rerenderedPanel = required(rerenderedBar, '[data-role="run-filter-panel"]');

    expect(query(rerenderedToggle, '[data-role="filter-count"]')).toBeNull();
    expect(query(root, '[data-role="filter-count"]')).toBeNull();
    expect(rerenderedToggle.hasAttribute('aria-label')).toBe(false);
    expect(rerenderedToggle.getAttribute('aria-expanded')).toBe('true');
    expect(rerenderedPanel.dataset.expanded).toBe('true');
    expect(cardIds(root)).toEqual([
      'run-three-justice',
      'run-two-aggression',
      'run-two-justice',
      'run-single-leadership',
    ]);
    expect(harness.onEnterRun).not.toHaveBeenCalled();
    expect(harness.onOpenCampaigns).not.toHaveBeenCalled();
  });

  it('starts a freshly mounted screen with the disclosure collapsed', async () => {
    const first = createHarness(makeBaseRuns());
    await first.screen.load();

    const firstToggle = filterToggle(required(first.screen.element, '[data-role="filter-bar"]'));
    firstToggle.click();
    expect(firstToggle.getAttribute('aria-expanded')).toBe('true');

    const second = createHarness(makeBaseRuns());
    await second.screen.load();

    const secondRoot = second.screen.element;
    const secondBar = required(secondRoot, '[data-role="filter-bar"]');
    const secondToggle = filterToggle(secondBar);
    const secondPanel = required(secondBar, '[data-role="run-filter-panel"]');

    expect(secondToggle.getAttribute('aria-expanded')).toBe('false');
    expect(query(secondToggle, '[data-role="filter-count"]')).toBeNull();
    expect(secondToggle.hasAttribute('aria-label')).toBe(false);
    expect(secondPanel.dataset.expanded).toBe('false');
  });
});

describe('createMyRunsScreen group dropdowns', () => {
  const GROUP_ROLES: readonly FilterGroupRole[] = [
    'player-count-filter',
    'status-filter',
    'aspect-filter',
  ];

  const GROUP_NAMES: Readonly<Record<FilterGroupRole, string>> = {
    'campaign-filter': 'Campaña',
    'player-count-filter': 'Jugadores',
    'status-filter': 'Estado',
    'aspect-filter': 'Aspecto',
  };

  function filterToggle(root: HTMLElement): HTMLButtonElement {
    const element = required(root, '[data-role="filter-toggle"]');
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error('Expected <button data-role="filter-toggle">');
    }
    return element;
  }

  function groupTrigger(root: HTMLElement, role: FilterGroupRole): HTMLButtonElement {
    const legend = required(filterFieldset(root, role), 'legend');
    const element = required(legend, '[data-role="filter-group-toggle"]');
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error(`Expected a group toggle button for ${role}`);
    }
    return element;
  }

  function optionsContainer(root: HTMLElement, role: FilterGroupRole): HTMLElement {
    return required(filterFieldset(root, role), '[data-role="filter-options"]');
  }

  it('renders three closed group triggers with aria-controls wiring and toggles groups independently without remounting or changing filters', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const toggleButton = filterToggle(required(root, '[data-role="filter-bar"]'));
    expect(toggleButton.getAttribute('aria-expanded')).toBe('false');

    for (const role of GROUP_ROLES) {
      const trigger = groupTrigger(root, role);
      const options = optionsContainer(root, role);
      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger.type).toBe('button');
      expect(options.id).not.toBe('');
      expect(trigger.getAttribute('aria-controls')).toBe(options.id);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(options.dataset.expanded).toBe('false');
    }

    const filterBar = required(root, '[data-role="filter-bar"]');
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const playerCountTrigger = groupTrigger(root, 'player-count-filter');
    const statusTrigger = groupTrigger(root, 'status-filter');
    const aspectTrigger = groupTrigger(root, 'aspect-filter');
    const playerCountFieldset = filterFieldset(root, 'player-count-filter');
    const statusFieldset = filterFieldset(root, 'status-filter');
    const aspectFieldset = filterFieldset(root, 'aspect-filter');
    const completed = checkbox(root, 'status-filter', 'COMPLETED');
    const initialChecked = {
      playerCount: checkedValues(root, 'player-count-filter'),
      status: checkedValues(root, 'status-filter'),
      aspect: checkedValues(root, 'aspect-filter'),
    };
    const initialCards = cardIds(root);

    statusTrigger.click();
    aspectTrigger.click();

    expect(groupTrigger(root, 'status-filter')).toBe(statusTrigger);
    expect(groupTrigger(root, 'aspect-filter')).toBe(aspectTrigger);
    expect(groupTrigger(root, 'player-count-filter')).toBe(playerCountTrigger);
    expect(filterFieldset(root, 'status-filter')).toBe(statusFieldset);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCountFieldset);
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(root.contains(completed)).toBe(true);

    expect(groupTrigger(root, 'status-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'aspect-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'aspect-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'player-count-filter').getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'player-count-filter').dataset.expanded).toBe('false');

    expect(filterToggle(root)).toBe(toggleButton);
    expect(filterToggle(root).getAttribute('aria-expanded')).toBe('false');
    expect(query(filterToggle(root), '[data-role="filter-count"]')).toBeNull();
    expect(checkedValues(root, 'player-count-filter')).toEqual(initialChecked.playerCount);
    expect(checkedValues(root, 'status-filter')).toEqual(initialChecked.status);
    expect(checkedValues(root, 'aspect-filter')).toEqual(initialChecked.aspect);
    expect(cardIds(root)).toEqual(initialCards);
  });

  it('keeps an open group open across checkbox changes and updates its summary and count without remounting', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    const panel = required(filterBar, '[data-role="run-filter-panel"]');

    toggleButton.click();
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.dataset.expanded).toBe('true');

    groupTrigger(root, 'status-filter').click();

    const playerCountTrigger = groupTrigger(root, 'player-count-filter');
    const statusTrigger = groupTrigger(root, 'status-filter');
    const aspectTrigger = groupTrigger(root, 'aspect-filter');
    const playerCountFieldset = filterFieldset(root, 'player-count-filter');
    const statusFieldset = filterFieldset(root, 'status-filter');
    const aspectFieldset = filterFieldset(root, 'aspect-filter');
    const completed = checkbox(root, 'status-filter', 'COMPLETED');

    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');

    toggle(root, 'status-filter', 'COMPLETED');

    expect(stateOf(root)).toBe('ready');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(groupTrigger(root, 'player-count-filter')).toBe(playerCountTrigger);
    expect(groupTrigger(root, 'status-filter')).toBe(statusTrigger);
    expect(groupTrigger(root, 'aspect-filter')).toBe(aspectTrigger);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCountFieldset);
    expect(filterFieldset(root, 'status-filter')).toBe(statusFieldset);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(root.contains(completed)).toBe(true);
    expect(completed.checked).toBe(true);

    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('true');
    expect(playerCountTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'player-count-filter').dataset.expanded).toBe('false');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'aspect-filter').dataset.expanded).toBe('false');
    expect(textOf(statusTrigger)).toBe('Estado: Completada');
    expect(textOf(playerCountTrigger)).toBe('Jugadores');
    expect(textOf(aspectTrigger)).toBe('Aspecto');

    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('1');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (1 activo)');
    expect(cardIds(root)).toEqual(['run-tie-a', 'run-tie-b']);

    // makeBaseRuns has no 2-player run, so add a second status instead of player count 2.
    toggle(root, 'status-filter', 'LOST');

    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(groupTrigger(root, 'player-count-filter')).toBe(playerCountTrigger);
    expect(groupTrigger(root, 'status-filter')).toBe(statusTrigger);
    expect(groupTrigger(root, 'aspect-filter')).toBe(aspectTrigger);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCountFieldset);
    expect(filterFieldset(root, 'status-filter')).toBe(statusFieldset);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(statusTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('true');
    expect(playerCountTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(aspectTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(textOf(statusTrigger)).toBe('Estado: Completada, Derrotada');
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');
    expect(stateOf(root)).toBe('ready');
    expect(cardIds(root)).toEqual(['run-tie-a', 'run-tie-b']);
  });

  it('preserves open groups across a load() re-render', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    groupTrigger(root, 'player-count-filter').click();
    groupTrigger(root, 'aspect-filter').click();

    expect(groupTrigger(root, 'player-count-filter').getAttribute('aria-expanded')).toBe('true');
    expect(groupTrigger(root, 'aspect-filter').getAttribute('aria-expanded')).toBe('true');

    await harness.screen.load();

    expect(groupTrigger(root, 'player-count-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'player-count-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'aspect-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'aspect-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'status-filter').getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('false');
  });

  it('preserves open groups and restores summaries after "Limpiar filtros" from no-results', async () => {
    const harness = createHarness(makeFilterRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    toggleButton.click();
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');

    groupTrigger(root, 'status-filter').click();
    groupTrigger(root, 'aspect-filter').click();
    expect(groupTrigger(root, 'status-filter').getAttribute('aria-expanded')).toBe('true');
    expect(groupTrigger(root, 'aspect-filter').getAttribute('aria-expanded')).toBe('true');

    toggle(root, 'status-filter', 'ABANDONED');
    toggle(root, 'player-count-filter', '2');

    expect(stateOf(root)).toBe('no-results');
    expect(cardIds(root)).toEqual([]);
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');

    required(root, '[data-action="clear-filters"]').click();

    expect(stateOf(root)).toBe('ready');
    expect(queryAll(root, 'input[type="checkbox"]:checked')).toHaveLength(0);
    for (const role of GROUP_ROLES) {
      expect(checkedValues(root, role)).toEqual([]);
    }

    const rerenderedBar = required(root, '[data-role="filter-bar"]');
    const rerenderedToggle = filterToggle(rerenderedBar);
    expect(query(rerenderedToggle, '[data-role="filter-count"]')).toBeNull();
    expect(query(root, '[data-role="filter-count"]')).toBeNull();
    expect(rerenderedToggle.hasAttribute('aria-label')).toBe(false);
    expect(rerenderedToggle.getAttribute('aria-expanded')).toBe('true');

    for (const role of GROUP_ROLES) {
      expect(textOf(groupTrigger(root, role))).toBe(GROUP_NAMES[role]);
    }

    expect(groupTrigger(root, 'status-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'aspect-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'aspect-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'player-count-filter').getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'player-count-filter').dataset.expanded).toBe('false');
  });

  it('starts a freshly mounted screen with all group dropdowns closed', async () => {
    const first = createHarness(makeBaseRuns());
    await first.screen.load();

    const firstRoot = first.screen.element;
    groupTrigger(firstRoot, 'player-count-filter').click();
    groupTrigger(firstRoot, 'status-filter').click();
    expect(groupTrigger(firstRoot, 'player-count-filter').getAttribute('aria-expanded')).toBe('true');
    expect(groupTrigger(firstRoot, 'status-filter').getAttribute('aria-expanded')).toBe('true');

    const second = createHarness(makeBaseRuns());
    await second.screen.load();

    const secondRoot = second.screen.element;
    for (const role of GROUP_ROLES) {
      expect(groupTrigger(secondRoot, role).getAttribute('aria-expanded')).toBe('false');
      expect(optionsContainer(secondRoot, role).dataset.expanded).toBe('false');
    }

    const secondToggle = filterToggle(required(secondRoot, '[data-role="filter-bar"]'));
    expect(query(secondToggle, '[data-role="filter-count"]')).toBeNull();
  });
});

describe('createMyRunsScreen campaign filter', () => {
  const BASE_CAMPAIGN_OPTIONS = [
    { value: '001', label: 'La Tiranía de Cráneo Rojo' },
    { value: '002', label: 'Los Más Buscados de la Galaxia' },
    { value: '005', label: 'Génesis Mutante' },
  ];

  function filterToggle(root: HTMLElement): HTMLButtonElement {
    const element = required(root, '[data-role="filter-toggle"]');
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error('Expected <button data-role="filter-toggle">');
    }
    return element;
  }

  function groupTrigger(root: HTMLElement, role: FilterGroupRole): HTMLButtonElement {
    const legend = required(filterFieldset(root, role), 'legend');
    const element = required(legend, '[data-role="filter-group-toggle"]');
    if (!(element instanceof HTMLButtonElement)) {
      throw new Error(`Expected a group toggle button for ${role}`);
    }
    return element;
  }

  function optionsContainer(root: HTMLElement, role: FilterGroupRole): HTMLElement {
    return required(filterFieldset(root, role), '[data-role="filter-options"]');
  }

  it('derives campaign options from stored runs in id order and closes the group by default', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const panel = required(root, '[data-role="run-filter-panel"]');
    const campaignFieldset = filterFieldset(root, 'campaign-filter');
    const fieldsets = queryAll(panel, 'fieldset');

    expect(fieldsets).toHaveLength(4);
    expect(fieldsets[0]).toBe(campaignFieldset);

    const trigger = groupTrigger(root, 'campaign-filter');
    const options = optionsContainer(root, 'campaign-filter');
    expect(trigger.tagName).toBe('BUTTON');
    expect(textOf(trigger)).toBe('Campaña');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(options.id).not.toBe('');
    expect(trigger.getAttribute('aria-controls')).toBe(options.id);
    expect(options.dataset.expanded).toBe('false');

    expect(checkboxEntries(root, 'campaign-filter')).toEqual(BASE_CAMPAIGN_OPTIONS);
    expect(checkedValues(root, 'campaign-filter')).toEqual([]);
    expect(query(campaignFieldset, 'input[type="checkbox"][value="003"]')).toBeNull();
  });

  it('adds one final "Campaña no disponible" option and filters unresolved campaigns in OR', async () => {
    const harness = createHarness([
      ...makeBaseRuns(),
      makeValidRun({ runId: 'run-unknown-a', campaignId: '999', startDate: '2026-01-20' }),
      makeValidRun({ runId: 'run-unknown-b', campaignId: '998', startDate: '2026-01-15' }),
    ]);
    await harness.screen.load();

    const root = harness.screen.element;

    expect(checkboxEntries(root, 'campaign-filter')).toEqual([
      ...BASE_CAMPAIGN_OPTIONS,
      { value: UNKNOWN_CAMPAIGN_FILTER, label: 'Campaña no disponible' },
    ]);

    toggle(root, 'campaign-filter', UNKNOWN_CAMPAIGN_FILTER);

    expect(stateOf(root)).toBe('ready');
    expect(cardIds(root)).toEqual(['run-unknown-a', 'run-unknown-b']);

    toggle(root, 'campaign-filter', '005');

    expect(stateOf(root)).toBe('ready');
    expect(cardIds(root)).toEqual(['run-new', 'run-unknown-a', 'run-unknown-b']);
  });

  it('filters by campaign with OR within the group, updates summary and badge, and keeps controls mounted', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const filterBar = required(root, '[data-role="filter-bar"]');
    const toggleButton = filterToggle(filterBar);
    const panel = required(filterBar, '[data-role="run-filter-panel"]');
    const campaignTrigger = groupTrigger(root, 'campaign-filter');
    const campaignOptions = optionsContainer(root, 'campaign-filter');
    const campaignFieldset = filterFieldset(root, 'campaign-filter');
    const playerCountFieldset = filterFieldset(root, 'player-count-filter');
    const statusFieldset = filterFieldset(root, 'status-filter');
    const aspectFieldset = filterFieldset(root, 'aspect-filter');
    const campaign001Checkbox = checkbox(root, 'campaign-filter', '001');
    const campaign002Checkbox = checkbox(root, 'campaign-filter', '002');
    const genesisCheckbox = checkbox(root, 'campaign-filter', '005');
    const completedCheckbox = checkbox(root, 'status-filter', 'COMPLETED');

    toggleButton.click();
    campaignTrigger.click();

    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');
    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(campaignOptions.dataset.expanded).toBe('true');

    toggle(root, 'campaign-filter', '005');

    expect(cardIds(root)).toEqual(['run-new']);
    expect(stateOf(root)).toBe('ready');
    expect(textOf(groupTrigger(root, 'campaign-filter'))).toBe('Campaña: Génesis Mutante');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('1');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (1 activo)');

    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(groupTrigger(root, 'campaign-filter')).toBe(campaignTrigger);
    expect(optionsContainer(root, 'campaign-filter')).toBe(campaignOptions);
    expect(filterFieldset(root, 'campaign-filter')).toBe(campaignFieldset);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCountFieldset);
    expect(filterFieldset(root, 'status-filter')).toBe(statusFieldset);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(root.contains(campaign001Checkbox)).toBe(true);
    expect(root.contains(campaign002Checkbox)).toBe(true);
    expect(root.contains(genesisCheckbox)).toBe(true);
    expect(genesisCheckbox.checked).toBe(true);
    expect(root.contains(completedCheckbox)).toBe(true);
    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(campaignOptions.dataset.expanded).toBe('true');
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');

    expect(checkboxEntries(root, 'campaign-filter')).toEqual(BASE_CAMPAIGN_OPTIONS);
    expect(campaign001Checkbox.checked).toBe(false);
    expect(campaign002Checkbox.checked).toBe(false);

    toggle(root, 'campaign-filter', '001');

    expect(cardIds(root)).toEqual(['run-new', 'run-tie-a', 'run-old']);
    expect(stateOf(root)).toBe('ready');
    expect(textOf(groupTrigger(root, 'campaign-filter'))).toBe(
      'Campaña: La Tiranía de Cráneo Rojo, Génesis Mutante',
    );
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');
    expect(required(root, '[data-role="filter-bar"]')).toBe(filterBar);
    expect(required(root, '[data-role="run-filter-panel"]')).toBe(panel);
    expect(required(filterBar, '[data-role="filter-toggle"]')).toBe(toggleButton);
    expect(groupTrigger(root, 'campaign-filter')).toBe(campaignTrigger);
    expect(optionsContainer(root, 'campaign-filter')).toBe(campaignOptions);
    expect(filterFieldset(root, 'campaign-filter')).toBe(campaignFieldset);
    expect(filterFieldset(root, 'player-count-filter')).toBe(playerCountFieldset);
    expect(filterFieldset(root, 'status-filter')).toBe(statusFieldset);
    expect(filterFieldset(root, 'aspect-filter')).toBe(aspectFieldset);
    expect(root.contains(campaign001Checkbox)).toBe(true);
    expect(campaign001Checkbox.checked).toBe(true);
    expect(root.contains(genesisCheckbox)).toBe(true);
    expect(root.contains(completedCheckbox)).toBe(true);
  });

  it('combines the campaign filter with other groups using AND, shows no results and clears without collapsing open groups', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const toggleButton = filterToggle(required(root, '[data-role="filter-bar"]'));
    toggleButton.click();
    groupTrigger(root, 'campaign-filter').click();
    groupTrigger(root, 'status-filter').click();

    toggle(root, 'campaign-filter', '002');
    toggle(root, 'status-filter', 'COMPLETED');

    expect(cardIds(root)).toEqual(['run-tie-b']);
    expect(stateOf(root)).toBe('ready');
    expect(textOf(groupTrigger(root, 'campaign-filter'))).toBe(
      'Campaña: Los Más Buscados de la Galaxia',
    );
    expect(textOf(groupTrigger(root, 'status-filter'))).toBe('Estado: Completada');
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('2');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (2 activos)');

    toggle(root, 'player-count-filter', '2');

    expect(stateOf(root)).toBe('no-results');
    expect(cardIds(root)).toEqual([]);
    expect(query(root, '[data-role="no-results"]')).not.toBeNull();
    expect(textOf(required(toggleButton, '[data-role="filter-count"]'))).toBe('3');
    expect(toggleButton.getAttribute('aria-label')).toBe('Filtros (3 activos)');

    required(root, '[data-action="clear-filters"]').click();

    expect(stateOf(root)).toBe('ready');
    expect(queryAll(root, 'input[type="checkbox"]:checked')).toHaveLength(0);
    expect(checkedValues(root, 'campaign-filter')).toEqual([]);
    expect(checkedValues(root, 'player-count-filter')).toEqual([]);
    expect(checkedValues(root, 'status-filter')).toEqual([]);
    expect(checkedValues(root, 'aspect-filter')).toEqual([]);

    const rerenderedBar = required(root, '[data-role="filter-bar"]');
    const rerenderedToggle = filterToggle(rerenderedBar);
    expect(query(root, '[data-role="filter-count"]')).toBeNull();
    expect(rerenderedToggle.hasAttribute('aria-label')).toBe(false);
    expect(rerenderedToggle.getAttribute('aria-expanded')).toBe('true');

    expect(textOf(groupTrigger(root, 'campaign-filter'))).toBe('Campaña');
    expect(textOf(groupTrigger(root, 'player-count-filter'))).toBe('Jugadores');
    expect(textOf(groupTrigger(root, 'status-filter'))).toBe('Estado');
    expect(textOf(groupTrigger(root, 'aspect-filter'))).toBe('Aspecto');

    expect(groupTrigger(root, 'campaign-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'campaign-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'status-filter').getAttribute('aria-expanded')).toBe('true');
    expect(optionsContainer(root, 'status-filter').dataset.expanded).toBe('true');
    expect(groupTrigger(root, 'player-count-filter').getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(root, 'player-count-filter').dataset.expanded).toBe('false');
  });

  it('preserves the open campaign group and selection across a load() re-render', async () => {
    const harness = createHarness(makeBaseRuns());
    await harness.screen.load();

    const root = harness.screen.element;
    const toggleButton = filterToggle(required(root, '[data-role="filter-bar"]'));
    toggleButton.click();
    groupTrigger(root, 'campaign-filter').click();
    toggle(root, 'campaign-filter', '001');

    await harness.screen.load();

    const rerenderedBar = required(root, '[data-role="filter-bar"]');
    const rerenderedToggle = filterToggle(rerenderedBar);
    const campaignTrigger = groupTrigger(root, 'campaign-filter');
    const options = optionsContainer(root, 'campaign-filter');

    expect(campaignTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(options.dataset.expanded).toBe('true');
    expect(checkbox(root, 'campaign-filter', '001').checked).toBe(true);
    expect(textOf(campaignTrigger)).toBe('Campaña: La Tiranía de Cráneo Rojo');
    expect(rerenderedToggle.getAttribute('aria-expanded')).toBe('true');
    expect(textOf(required(rerenderedToggle, '[data-role="filter-count"]'))).toBe('1');
  });

  it('starts a freshly mounted screen with the campaign group closed and no selection', async () => {
    const first = createHarness(makeBaseRuns());
    await first.screen.load();

    const firstRoot = first.screen.element;
    groupTrigger(firstRoot, 'campaign-filter').click();
    toggle(firstRoot, 'campaign-filter', '001');
    expect(groupTrigger(firstRoot, 'campaign-filter').getAttribute('aria-expanded')).toBe('true');
    expect(checkbox(firstRoot, 'campaign-filter', '001').checked).toBe(true);

    const second = createHarness(makeBaseRuns());
    await second.screen.load();

    const secondRoot = second.screen.element;
    const secondTrigger = groupTrigger(secondRoot, 'campaign-filter');
    expect(secondTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(optionsContainer(secondRoot, 'campaign-filter').dataset.expanded).toBe('false');
    expect(checkedValues(secondRoot, 'campaign-filter')).toEqual([]);
    expect(textOf(secondTrigger)).toBe('Campaña');

    const secondToggle = filterToggle(required(secondRoot, '[data-role="filter-bar"]'));
    expect(query(secondToggle, '[data-role="filter-count"]')).toBeNull();
    expect(secondToggle.hasAttribute('aria-label')).toBe(false);
  });
});
