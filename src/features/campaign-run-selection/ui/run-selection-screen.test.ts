import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunIdCounterStore } from '../../run-lifecycle/data/run-id-counter';
import type {
  CampaignRun,
  CampaignStatus,
  Difficulty,
  HeroAspect,
} from '../../run-lifecycle/domain/campaign-run';
import { TODAY, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  MISSING_PLAYER_START_DATE,
  OTHER_CAMPAIGN_RUN_ID,
  SELECTION_CAMPAIGN_ID,
  SORTABLE_RUN_IDS,
  makeMixedCampaignRuns,
  makeNoPlayerRun,
  makeOtherCampaignRun,
  makeRunsForCampaign,
  makeSortableRuns,
  makeTwoPlayerRun,
} from '../domain/test-fixtures';
import { createRunSelectionScreen } from './run-selection-screen';
import type { RunSelectionDeps } from './run-selection-screen';

let mounted: HTMLElement | null = null;

interface ThemeMetadataDeps {
  campaignName?: string;
  coverUrl?: string;
}

type TestDeps = RunSelectionDeps & ThemeMetadataDeps;

function createDeps(
  repository: RunRepository,
  overrides: Partial<Omit<RunSelectionDeps, 'repository'>> & ThemeMetadataDeps = {},
): TestDeps {
  return {
    campaignId: SELECTION_CAMPAIGN_ID,
    repository,
    today: TODAY,
    counters: new InMemoryRunIdCounterStore(),
    onCreateRun: vi.fn<(campaignId: string) => void>(),
    onEnterRun: vi.fn<(run: CampaignRun) => void>(),
    confirm: vi.fn<(message: string) => boolean>(() => true),
    notify: vi.fn<(message: string) => void>(),
    ...overrides,
  };
}

function mount(element: HTMLElement): void {
  document.body.append(element);
  mounted = element;
}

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
  return element.textContent ?? '';
}

const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  NORMAL: 'Normal',
  EXPERT: 'Experto',
};

const ASPECT_LABELS: Readonly<Record<HeroAspect, string>> = {
  LEADERSHIP: 'Liderazgo',
  JUSTICE: 'Justicia',
  AGGRESSION: 'Agresión',
  PROTECTION: 'Protección',
  POOL: 'Pool',
};

const STATUSES: readonly CampaignStatus[] = ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST'];

const STATUS_LABELS: Readonly<Record<CampaignStatus, string>> = {
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  ABANDONED: 'Abandonada',
  LOST: 'Derrotada',
};

const STATUS_RUN_IDS: Readonly<Record<CampaignStatus, string>> = {
  IN_PROGRESS: '001-STATUS-IN-PROGRESS',
  COMPLETED: '001-STATUS-COMPLETED',
  ABANDONED: '001-STATUS-ABANDONED',
  LOST: '001-STATUS-LOST',
};

function cardFor(root: HTMLElement, runId: string): HTMLElement {
  return required(root, `[data-role="run-card"][data-run-id="${runId}"]`);
}

function idsOf(cards: readonly HTMLElement[]): string[] {
  return cards.map((card) => card.dataset.runId ?? '');
}

function expectCardFields(card: HTMLElement, run: CampaignRun, expectedProgress: string): void {
  expect(card.dataset.runId).toBe(run.runId);
  expect(textOf(required(card, '[data-field="start-date"]'))).toBe(run.startDate);
  expect(textOf(required(card, '[data-field="player-count"]'))).toBe(String(run.playerCount));
  expect(textOf(required(card, '[data-field="scenarios-completed"]'))).toBe(expectedProgress);

  const difficulty = required(card, '[data-field="difficulty"]');
  expect(difficulty.dataset.value).toBe(run.campaignDifficulty);
  expect(textOf(difficulty)).toBe(DIFFICULTY_LABELS[run.campaignDifficulty]);

  const heroEntries = queryAll(required(card, '[data-role="hero-list"]'), '[data-role="hero-entry"]');
  expect(heroEntries.length).toBe(run.players.length);
  run.players.forEach((player, index) => {
    const entry = heroEntries[index];
    if (entry === undefined) throw new Error(`Expected hero entry at index ${index}`);
    expect(textOf(required(entry, '[data-role="hero-name"]'))).toBe(player.heroeName);
    const chip = required(entry, '[data-role="aspect-chip"]');
    expect(chip.dataset.value).toBe(player.aspect);
    expect(textOf(chip)).toBe(ASPECT_LABELS[player.aspect]);
  });

  expect(textOf(required(card, '[data-action="enter"]'))).toBe('Entrar');
  expect(textOf(required(card, '[data-action="duplicate"]'))).toBe('Duplicar');
  expect(textOf(required(card, '[data-action="delete"]'))).toBe('Eliminar');
}

afterEach(() => {
  if (mounted !== null) {
    mounted.remove();
    mounted = null;
  }
});

describe('createRunSelectionScreen load states', () => {
  it('starts in the loading state with skeleton placeholders before load', () => {
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository()));
    mount(screen.element);

    expect(screen.element.dataset.state).toBe('loading');
    expect(queryAll(screen.element, '[data-role="run-skeleton"]').length).toBeGreaterThan(0);
  });

  it('shows the empty-state invitation and the new-run button after loading no runs', async () => {
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository()));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('empty');
    expect(textOf(required(screen.element, '[data-role="empty-state"]'))).toContain(
      'Aún no hay partidas',
    );
    expect(textOf(required(screen.element, '[data-action="new-run"]'))).toContain('Nueva partida');
  });

  it('recovers from a load failure through the retry button', async () => {
    const repository = new InMemoryRunRepository();
    const getAll = vi.spyOn(repository, 'getAll');
    getAll.mockRejectedValueOnce(new Error('storage unavailable'));
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('error');
    expect(textOf(required(screen.element, '[data-role="load-error"]'))).toContain(
      'No se pudo cargar las partidas.',
    );
    const retry = required(screen.element, '[data-action="retry"]');
    expect(textOf(retry)).toContain('Reintentar');

    const callsAfterFailure = getAll.mock.calls.length;
    expect(callsAfterFailure).toBeGreaterThan(0);

    retry.click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('empty');
    });
    expect(getAll.mock.calls.length).toBeGreaterThan(callsAfterFailure);
  });
});

describe('createRunSelectionScreen run cards', () => {
  it('renders run cards with all required fields for the selected campaign', async () => {
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');

    const expectedRuns = makeRunsForCampaign(SELECTION_CAMPAIGN_ID);
    const cards = queryAll(screen.element, '[data-role="run-card"]');
    expect(idsOf(cards).slice().sort()).toEqual(expectedRuns.map((run) => run.runId).sort());
    expect(query(screen.element, `[data-run-id="${OTHER_CAMPAIGN_RUN_ID}"]`)).toBeNull();

    for (const run of expectedRuns) {
      expectCardFields(cardFor(screen.element, run.runId), run, '0/2');
    }
  });

  it('orders the summary as players, difficulty, scenarios and date, with the status on the heroes row', async () => {
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    const [run] = makeRunsForCampaign(SELECTION_CAMPAIGN_ID);
    if (run === undefined) throw new Error('Expected a fixture run');
    const card = cardFor(screen.element, run.runId);
    const fields = Array.from(card.children)
      .filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement && child.dataset.field !== undefined,
      )
      .map((child) => child.dataset.field);
    expect(fields).toEqual([
      'player-count',
      'difficulty',
      'scenarios-completed',
      'start-date',
    ]);

    const heroesRow = required(card, '[data-role="heroes-row"]');
    expect(required(heroesRow, '[data-field="status"]').dataset.value).toBe(run.status);
    expect(required(heroesRow, '[data-role="hero-list"]')).not.toBeNull();
  });

  it('renders a no-player run with a heroes placeholder and no aspect chips', async () => {
    const run = makeNoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');

    const card = cardFor(screen.element, SORTABLE_RUN_IDS.missingPlayers);
    expectCardFields(card, run, '0/2');
    expect(textOf(required(card, '[data-field="start-date"]'))).toBe(MISSING_PLAYER_START_DATE);
    expect(textOf(required(card, '[data-field="player-count"]'))).toBe('0');
    expect(queryAll(required(card, '[data-role="hero-list"]'), '[data-role="hero-entry"]')).toEqual(
      [],
    );
    expect(textOf(required(card, '[data-role="heroes-empty"]'))).toBe('Sin héroes asignados');
    expect(query(card, '[data-role="aspect-chip"]')).toBeNull();
  });

  it('shows 3/5 when three of the five stored scenarios are successful', async () => {
    const run = makeValidRun({
      campaignId: SELECTION_CAMPAIGN_ID,
      runId: '001-PROGRESS-SUMMARY-001',
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');
    const card = cardFor(screen.element, run.runId);
    expect(textOf(required(card, '[data-field="scenarios-completed"]'))).toBe('3/5');
  });

  it('keeps the empty state when only other campaigns have runs', async () => {
    const repository = new InMemoryRunRepository([makeOtherCampaignRun()]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('empty');
    expect(textOf(required(screen.element, '[data-role="empty-state"]'))).toContain(
      'Aún no hay partidas',
    );
    expect(textOf(required(screen.element, '[data-action="new-run"]'))).toContain('Nueva partida');
    expect(queryAll(screen.element, '[data-role="run-card"]')).toEqual([]);
    expect(query(screen.element, `[data-run-id="${OTHER_CAMPAIGN_RUN_ID}"]`)).toBeNull();
  });
});

describe('createRunSelectionScreen new-run action', () => {
  it('shows a toolbar new-run button in the ready state that calls onCreateRun', async () => {
    const repository = new InMemoryRunRepository(makeRunsForCampaign(SELECTION_CAMPAIGN_ID));
    const deps = createDeps(repository);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');

    const button = required(screen.element, '[data-role="run-toolbar"] [data-action="new-run"]');
    expect(textOf(button)).toContain('Nueva partida');

    button.click();

    expect(deps.onCreateRun).toHaveBeenCalledTimes(1);
    expect(deps.onCreateRun).toHaveBeenCalledWith(SELECTION_CAMPAIGN_ID);
  });

  it('calls onCreateRun from the empty-state new-run button', async () => {
    const repository = new InMemoryRunRepository();
    const deps = createDeps(repository);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('empty');

    const button = required(screen.element, '[data-role="empty-state"] [data-action="new-run"]');
    expect(textOf(button)).toContain('Nueva partida');

    button.click();

    expect(deps.onCreateRun).toHaveBeenCalledTimes(1);
    expect(deps.onCreateRun).toHaveBeenCalledWith(SELECTION_CAMPAIGN_ID);
  });

  it('does not write to persistence when either new-run button is clicked', async () => {
    const readyRepository = new InMemoryRunRepository(makeRunsForCampaign(SELECTION_CAMPAIGN_ID));
    const emptyRepository = new InMemoryRunRepository();
    const readyPut = vi.spyOn(readyRepository, 'put');
    const readyDelete = vi.spyOn(readyRepository, 'delete');
    const emptyPut = vi.spyOn(emptyRepository, 'put');
    const emptyDelete = vi.spyOn(emptyRepository, 'delete');

    const readyDeps = createDeps(readyRepository);
    const readyScreen = createRunSelectionScreen(readyDeps);
    mount(readyScreen.element);
    await readyScreen.load();
    required(readyScreen.element, '[data-role="run-toolbar"] [data-action="new-run"]').click();
    readyScreen.element.remove();

    const emptyDeps = createDeps(emptyRepository);
    const emptyScreen = createRunSelectionScreen(emptyDeps);
    mount(emptyScreen.element);
    await emptyScreen.load();
    required(emptyScreen.element, '[data-role="empty-state"] [data-action="new-run"]').click();

    expect(readyPut).not.toHaveBeenCalled();
    expect(readyDelete).not.toHaveBeenCalled();
    expect(emptyPut).not.toHaveBeenCalled();
    expect(emptyDelete).not.toHaveBeenCalled();
  });
});

describe('createRunSelectionScreen duplicate action', () => {
  const DUPLICATED_RUN_ID = '001-SMPP-LEADERSHIP-003';
  const FIRST_FREE_RUN_ID = '001-SMPP-LEADERSHIP-002';
  const SECOND_FREE_RUN_ID = '001-SMPP-LEADERSHIP-003';

  it('duplicates a run through the lifecycle contract and refreshes the list on success', async () => {
    const seededRuns = makeMixedCampaignRuns();
    const source = seededRuns.find((run) => run.runId === SORTABLE_RUN_IDS.earlyLeadership);
    if (source === undefined) throw new Error('Expected the source run in the fixture');

    const repository = new InMemoryRunRepository(seededRuns);
    const getAll = vi.spyOn(repository, 'getAll');
    const put = vi.spyOn(repository, 'put');
    const deps: RunSelectionDeps = { ...createDeps(repository) };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.earlyLeadership),
      '[data-action="duplicate"]',
    ).click();

    await vi.waitFor(() => {
      expect(
        query(screen.element, `[data-role="run-card"][data-run-id="${DUPLICATED_RUN_ID}"]`),
      ).not.toBeNull();
    });

    expect(put).toHaveBeenCalledTimes(1);
    const duplicated = await repository.get(DUPLICATED_RUN_ID);
    expect(duplicated?.runId).toBe(DUPLICATED_RUN_ID);
    expect(duplicated?.startDate).toBe(deps.today);
    expect(duplicated).toEqual({
      ...source,
      runId: DUPLICATED_RUN_ID,
      startDate: deps.today,
    });
    expect(getAll.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(screen.element.dataset.state).toBe('ready');
    expect(cardFor(screen.element, DUPLICATED_RUN_ID)).toBeDefined();
    expect(deps.onEnterRun).not.toHaveBeenCalled();
  });

  it('reports a retryable Spanish error when duplication fails', async () => {
    const source = makeTwoPlayerRun();
    const repository = new InMemoryRunRepository([source]);
    const originalPut = repository.put.bind(repository);
    const put = vi.spyOn(repository, 'put');
    put.mockImplementationOnce(async () => {
      throw new Error('storage full');
    });
    put.mockImplementation(async (run) => originalPut(run));
    const getAll = vi.spyOn(repository, 'getAll');
    const deps: RunSelectionDeps = { ...createDeps(repository) };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.earlyLeadership),
      '[data-action="duplicate"]',
    ).click();

    await vi.waitFor(() => {
      expect(query(screen.element, '[data-role="action-error"]')).not.toBeNull();
    });

    expect(screen.element.dataset.state).toBe('error');
    expect(screen.element.dataset.errorKind).toBe('duplicate');

    const actionError = required(screen.element, '[data-role="action-error"]');
    const message = textOf(required(actionError, 'p'));
    expect(message).toMatch(/duplicar/i);
    expect(message).toMatch(/no se pudo/i);
    expect(textOf(required(actionError, '[data-action="retry"]'))).toBe('Reintentar');
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(message);
    await expect(repository.get(FIRST_FREE_RUN_ID)).resolves.toBeUndefined();
    expect(put).toHaveBeenCalledTimes(1);

    const getAllCallsBeforeRetry = getAll.mock.calls.length;
    required(actionError, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('ready');
    });

    await expect(repository.get(SECOND_FREE_RUN_ID)).resolves.toEqual({
      ...source,
      runId: SECOND_FREE_RUN_ID,
      startDate: deps.today,
    });
    expect(put).toHaveBeenCalledTimes(2);
    expect(getAll.mock.calls.length).toBeGreaterThan(getAllCallsBeforeRetry);
  });
});

describe('createRunSelectionScreen delete action', () => {
  const DELETE_CONFIRMATION =
    '¿Seguro que quieres eliminar la partida? Esta acción no se puede deshacer y solo podrás recuperarla desde una copia de seguridad.';
  const DELETE_ERROR_MESSAGE = 'No se pudo eliminar la partida. Inténtalo de nuevo.';

  it('asks for the generic backup warning before deleting and does nothing when cancelled', async () => {
    const seededRuns = makeRunsForCampaign(SELECTION_CAMPAIGN_ID);
    const run = seededRuns.find(
      (candidate) => candidate.runId === SORTABLE_RUN_IDS.earlyLeadership,
    );
    if (run === undefined) throw new Error('Expected the source run in the fixture');

    const repository = new InMemoryRunRepository(seededRuns);
    const getAll = vi.spyOn(repository, 'getAll');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const deps = createDeps(repository);
    deps.confirm = vi.fn<(message: string) => boolean>(() => false);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();
    expect(getAll).toHaveBeenCalledTimes(1);

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.earlyLeadership),
      '[data-action="delete"]',
    ).click();

    await vi.waitFor(() => {
      expect(deps.confirm).toHaveBeenCalledTimes(1);
    });

    expect(deps.confirm).toHaveBeenCalledWith(DELETE_CONFIRMATION);
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    await expect(repository.get(run.runId)).resolves.toEqual(run);
    expect(screen.element.dataset.state).toBe('ready');
    expect(getAll).toHaveBeenCalledTimes(1);
    expect(deps.onEnterRun).not.toHaveBeenCalled();
  });

  it('deletes after confirmation and refreshes the list', async () => {
    const runId = SORTABLE_RUN_IDS.earlyLeadership;
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());
    const getAll = vi.spyOn(repository, 'getAll');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const deps = createDeps(repository);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();
    const cardsBefore = queryAll(screen.element, '[data-role="run-card"]').length;

    required(cardFor(screen.element, runId), '[data-action="delete"]').click();

    await vi.waitFor(() => {
      expect(query(screen.element, `[data-role="run-card"][data-run-id="${runId}"]`)).toBeNull();
    });

    expect(deleteSpy).toHaveBeenCalledTimes(1);
    expect(deleteSpy).toHaveBeenCalledWith(runId);
    expect(getAll.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(screen.element.dataset.state).toBe('ready');
    expect(queryAll(screen.element, '[data-role="run-card"]').length).toBe(cardsBefore - 1);
    await expect(repository.get(runId)).resolves.toBeUndefined();
    expect(deps.onEnterRun).not.toHaveBeenCalled();
  });

  it('reports a retryable Spanish error when deletion fails', async () => {
    const run = makeTwoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const originalDelete = repository.delete.bind(repository);
    const deleteSpy = vi.spyOn(repository, 'delete');
    deleteSpy.mockImplementationOnce(async () => {
      throw new Error('storage locked');
    });
    deleteSpy.mockImplementation(async (id) => originalDelete(id));
    const deps = createDeps(repository);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    required(cardFor(screen.element, run.runId), '[data-action="delete"]').click();

    await vi.waitFor(() => {
      expect(query(screen.element, '[data-role="action-error"]')).not.toBeNull();
    });

    expect(screen.element.dataset.state).toBe('error');
    expect(screen.element.dataset.errorKind).toBe('delete');

    const actionError = required(screen.element, '[data-role="action-error"]');
    const message = textOf(required(actionError, 'p'));
    expect(message).toBe(DELETE_ERROR_MESSAGE);
    expect(message).toMatch(/eliminar/i);
    expect(message).toMatch(/no se pudo/i);
    expect(textOf(required(actionError, '[data-action="retry"]'))).toBe('Reintentar');
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(message);
    expect(deps.confirm).toHaveBeenCalledTimes(1);
    expect(deps.confirm).toHaveBeenCalledWith(DELETE_CONFIRMATION);
    await expect(repository.get(run.runId)).resolves.toEqual(run);
    expect(deleteSpy).toHaveBeenCalledTimes(1);

    required(actionError, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('empty');
    });

    expect(deps.confirm).toHaveBeenCalledTimes(2);
    expect(deleteSpy).toHaveBeenCalledTimes(2);
    await expect(repository.get(run.runId)).resolves.toBeUndefined();
    const emptyState = required(screen.element, '[data-role="empty-state"]');
    expect(textOf(emptyState)).toContain('Aún no hay partidas');
    expect(textOf(emptyState)).toContain('Nueva partida');
    expect(queryAll(screen.element, '[data-role="run-card"]')).toEqual([]);
    expect(deps.notify).toHaveBeenCalledTimes(1);
  });
});

describe('createRunSelectionScreen enter navigation', () => {
  it('only the enter button triggers the navigation callback', async () => {
    const seededRuns = makeMixedCampaignRuns();
    const source = seededRuns.find(
      (run) => run.runId === SORTABLE_RUN_IDS.earlyLeadership,
    );
    if (source === undefined) throw new Error('Expected the source run in the fixture');

    const repository = new InMemoryRunRepository(seededRuns);
    const deps: RunSelectionDeps = {
      ...createDeps(repository),
      confirm: vi.fn<(message: string) => boolean>(() => false),
    };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.earlyLeadership),
      '[data-action="enter"]',
    ).click();

    expect(deps.onEnterRun).toHaveBeenCalledTimes(1);
    expect(deps.onEnterRun).toHaveBeenCalledWith(source);

    cardFor(screen.element, SORTABLE_RUN_IDS.lateJustice).click();

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.latePool),
      '[data-action="delete"]',
    ).click();

    required(
      cardFor(screen.element, SORTABLE_RUN_IDS.lateAggression),
      '[data-action="duplicate"]',
    ).click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('ready');
    });
    expect(deps.onEnterRun).toHaveBeenCalledTimes(1);
  });
});

describe('createRunSelectionScreen sort controls', () => {
  const IDS = SORTABLE_RUN_IDS;

  const SORT_FIELD_SELECTOR =
    '[data-role="run-toolbar"] select[data-role="sort-field"][data-field="sort-field"]';
  const SORT_DIRECTION_SELECTOR =
    '[data-role="run-toolbar"] [data-role="sort-direction-toggle"][data-action="toggle-sort-direction"]';

  const START_DATE_DESC = [
    IDS.lateJustice,
    IDS.lateAggression,
    IDS.latePool,
    IDS.midProtection,
    IDS.midJusticeTie,
    IDS.earlyLeadership,
    IDS.earlyLeadershipTie,
    IDS.missingPlayers,
  ];

  const PLAYER_COUNT_DESC = [
    IDS.lateJustice,
    IDS.lateAggression,
    IDS.latePool,
    IDS.earlyLeadership,
    IDS.earlyLeadershipTie,
    IDS.midProtection,
    IDS.midJusticeTie,
    IDS.missingPlayers,
  ];

  const PLAYER_COUNT_ASC = [
    IDS.missingPlayers,
    IDS.midProtection,
    IDS.midJusticeTie,
    IDS.earlyLeadership,
    IDS.earlyLeadershipTie,
    IDS.latePool,
    IDS.lateJustice,
    IDS.lateAggression,
  ];

  const HERO_DESC = [
    IDS.latePool,
    IDS.earlyLeadership,
    IDS.earlyLeadershipTie,
    IDS.midProtection,
    IDS.lateAggression,
    IDS.lateJustice,
    IDS.midJusticeTie,
    IDS.missingPlayers,
  ];

  function sortFieldSelectOf(root: HTMLElement): HTMLSelectElement {
    const select = query(root, SORT_FIELD_SELECTOR);
    if (!(select instanceof HTMLSelectElement)) {
      throw new Error('Expected a sort field select inside the run toolbar');
    }
    return select;
  }

  function visibleIdsOf(root: HTMLElement): string[] {
    return idsOf(queryAll(root, '[data-role="run-card"]'));
  }

  it('renders sort controls with startDate descending by default', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');

    const toolbar = required(screen.element, '[data-role="run-toolbar"]');
    const select = sortFieldSelectOf(toolbar);
    expect(select.value).toBe('startDate');
    expect(
      Array.from(select.options, (option) => [option.value, option.textContent?.trim() ?? '']),
    ).toEqual([
      ['playerCount', 'Jugadores'],
      ['startDate', 'Fecha'],
      ['aspect', 'Aspecto'],
      ['hero', 'Héroe'],
      ['status', 'Estado'],
    ]);

    const toggle = required(toolbar, SORT_DIRECTION_SELECTOR);
    expect(textOf(toggle)).toBe('Descendente');

    expect(visibleIdsOf(screen.element)).toEqual(START_DATE_DESC);
  });

  it('reorders cards when the sort field changes and when direction is toggled', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const getAll = vi.spyOn(repository, 'getAll');
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();
    expect(getAll).toHaveBeenCalledTimes(1);

    const select = sortFieldSelectOf(screen.element);
    select.value = 'playerCount';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(visibleIdsOf(screen.element)).toEqual(PLAYER_COUNT_DESC);

    required(screen.element, SORT_DIRECTION_SELECTOR).click();
    expect(textOf(required(screen.element, SORT_DIRECTION_SELECTOR))).toBe('Ascendente');
    expect(visibleIdsOf(screen.element)).toEqual(PLAYER_COUNT_ASC);

    required(screen.element, SORT_DIRECTION_SELECTOR).click();
    expect(textOf(required(screen.element, SORT_DIRECTION_SELECTOR))).toBe('Descendente');
    expect(visibleIdsOf(screen.element)).toEqual(PLAYER_COUNT_DESC);

    expect(getAll).toHaveBeenCalledTimes(1);
  });

  it('sorts by the first hero name when the hero field is selected', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    const select = sortFieldSelectOf(screen.element);
    select.value = 'hero';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(visibleIdsOf(screen.element)).toEqual(HERO_DESC);
  });

  it('sorts by the fixed status order and hides the direction toggle while status is selected', async () => {
    const runs = [
      makeTwoPlayerRun({
        runId: STATUS_RUN_IDS.IN_PROGRESS,
        status: 'IN_PROGRESS',
        startDate: '2026-11-05',
      }),
      makeTwoPlayerRun({
        runId: STATUS_RUN_IDS.COMPLETED,
        status: 'COMPLETED',
        startDate: '2026-11-08',
      }),
      makeTwoPlayerRun({
        runId: STATUS_RUN_IDS.LOST,
        status: 'LOST',
        startDate: '2026-11-02',
      }),
      makeTwoPlayerRun({
        runId: STATUS_RUN_IDS.ABANDONED,
        status: 'ABANDONED',
        startDate: '2026-11-10',
      }),
    ];
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository(runs)));
    mount(screen.element);

    await screen.load();

    const select = sortFieldSelectOf(screen.element);
    select.value = 'status';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(visibleIdsOf(screen.element)).toEqual([
      STATUS_RUN_IDS.IN_PROGRESS,
      STATUS_RUN_IDS.COMPLETED,
      STATUS_RUN_IDS.LOST,
      STATUS_RUN_IDS.ABANDONED,
    ]);
    expect(query(screen.element, '[data-role="sort-direction-toggle"]')).toBeNull();

    const restoredSelect = sortFieldSelectOf(screen.element);
    restoredSelect.value = 'startDate';
    restoredSelect.dispatchEvent(new Event('change', { bubbles: true }));

    expect(query(screen.element, '[data-role="sort-direction-toggle"]')).not.toBeNull();
    expect(visibleIdsOf(screen.element)).toEqual([
      STATUS_RUN_IDS.ABANDONED,
      STATUS_RUN_IDS.COMPLETED,
      STATUS_RUN_IDS.IN_PROGRESS,
      STATUS_RUN_IDS.LOST,
    ]);
  });
});

describe('createRunSelectionScreen filters', () => {
  function toggle(
    root: HTMLElement,
    groupRole: string,
    value: string,
    checked = true,
  ): void {
    const checkbox = query(
      root,
      `[data-role="${groupRole}"] input[type="checkbox"][value="${value}"]`,
    );
    if (!(checkbox instanceof HTMLInputElement)) {
      throw new Error(
        `Expected checkbox input[type="checkbox"][value="${value}"] inside [data-role="${groupRole}"]`,
      );
    }
    checkbox.checked = checked;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function visibleIdsOf(root: HTMLElement): string[] {
    return idsOf(queryAll(root, '[data-role="run-card"]'));
  }

  it('renders the filter panel in the run layout with every filter defaulting to all', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    const layout = required(screen.element, '[data-role="run-filter-layout"]');
    const panel = required(layout, '[data-role="run-filter-panel"]');
    expect(required(layout, '[data-role="run-list"]')).not.toBeNull();
    expect(query(screen.element, '[data-role="run-toolbar"] [data-role="run-filter-panel"]')).toBeNull();
    expect(query(panel, 'fieldset[data-role="player-count-filter"]')).not.toBeNull();
    expect(query(panel, 'fieldset[data-role="status-filter"]')).not.toBeNull();
    expect(query(panel, 'fieldset[data-role="aspect-filter"]')).not.toBeNull();
    expect(panel.querySelectorAll('input[type="checkbox"]:checked')).toHaveLength(0);
  });

  it('filters runs by player count', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    toggle(screen.element, 'player-count-filter', '2');

    expect(visibleIdsOf(screen.element).slice().sort()).toEqual(
      [SORTABLE_RUN_IDS.earlyLeadership, SORTABLE_RUN_IDS.earlyLeadershipTie].sort(),
    );
  });

  it('filters runs by aspect across every player in the run', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    toggle(screen.element, 'aspect-filter', 'JUSTICE');

    expect(visibleIdsOf(screen.element).slice().sort()).toEqual(
      [
        SORTABLE_RUN_IDS.lateJustice,
        SORTABLE_RUN_IDS.midJusticeTie,
        SORTABLE_RUN_IDS.latePool,
        SORTABLE_RUN_IDS.lateAggression,
      ].sort(),
    );
  });

  it('combines filters with AND and shows the no-results state when nothing matches', async () => {
    const repository = new InMemoryRunRepository(makeSortableRuns());
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    toggle(screen.element, 'player-count-filter', '4');
    toggle(screen.element, 'aspect-filter', 'JUSTICE');

    expect(visibleIdsOf(screen.element).slice().sort()).toEqual(
      [SORTABLE_RUN_IDS.lateJustice, SORTABLE_RUN_IDS.lateAggression].sort(),
    );

    toggle(screen.element, 'status-filter', 'COMPLETED');

    expect(visibleIdsOf(screen.element)).toEqual([]);
    expect(textOf(required(screen.element, '[data-role="no-results"]'))).toContain(
      'No hay partidas que coincidan con los filtros.',
    );
    expect(
      query(
        required(screen.element, '[data-role="run-filter-layout"]'),
        '[data-role="run-filter-panel"]',
      ),
    ).not.toBeNull();
  });

  it('filters runs by each campaign status', async () => {
    const runs = STATUSES.map((status) =>
      makeTwoPlayerRun({
        runId: STATUS_RUN_IDS[status],
        status,
        startDate: '2026-11-05',
      }),
    );
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository(runs)));
    mount(screen.element);

    await screen.load();

    for (const status of STATUSES) {
      toggle(screen.element, 'status-filter', status);

      expect(visibleIdsOf(screen.element), status).toEqual([STATUS_RUN_IDS[status]]);

      toggle(screen.element, 'status-filter', status, false);
    }
  });
});

describe('createRunSelectionScreen visual hooks', () => {
  it('applies the selected campaign theme to the screen root', () => {
    const deps = createDeps(new InMemoryRunRepository());
    const screen = createRunSelectionScreen(deps);

    expect(screen.element.dataset.campaign).toBe(deps.campaignId);
  });

  it('renders an optional themed campaign header when catalog metadata is supplied', async () => {
    const campaignName = 'La Tiranía de Cráneo Rojo';
    const coverUrl = '/campaigns/001/cover.webp';
    const themedDeps = createDeps(new InMemoryRunRepository([makeTwoPlayerRun()]), {
      campaignName,
      coverUrl,
    });
    const themedScreen = createRunSelectionScreen(themedDeps);

    await themedScreen.load();

    const header = required(themedScreen.element, '[data-role="campaign-header"]');
    const name = required(header, '[data-role="campaign-header-name"][data-field="campaign-name"]');
    expect(textOf(name)).toBe(campaignName);

    const cover = required(header, '[data-role="campaign-header-cover"][data-field="cover"]');
    expect(cover.getAttribute('src')).toBe(coverUrl);
    expect(cover.getAttribute('alt')).toBe(campaignName);

    const plainScreen = createRunSelectionScreen(createDeps(new InMemoryRunRepository()));
    mount(plainScreen.element);
    await plainScreen.load();

    expect(query(plainScreen.element, '[data-role="campaign-header"]')).toBeNull();
  });

  it('replaces a failed campaign header cover with a non-blocking placeholder', async () => {
    const campaignName = 'La Tiranía de Cráneo Rojo';
    const coverUrl = '/campaigns/001/cover.webp';
    const screen = createRunSelectionScreen(
      createDeps(new InMemoryRunRepository([makeTwoPlayerRun()]), { campaignName, coverUrl }),
    );
    mount(screen.element);

    await screen.load();

    const header = required(screen.element, '[data-role="campaign-header"]');
    const cover = required(header, '[data-role="campaign-header-cover"]');

    cover.dispatchEvent(new Event('error'));

    expect(query(header, '[data-role="campaign-header-cover"]')).toBeNull();
    const placeholder = required(
      header,
      '[data-role="campaign-header-cover-placeholder"][data-field="cover-placeholder"]',
    );
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    expect(textOf(placeholder)).toBe(campaignName);
    expect(textOf(required(header, '[data-role="campaign-header-name"]'))).toBe(campaignName);
  });

  it('shows Spanish status text in each run card', async () => {
    const runs = STATUSES.map((status) =>
      makeValidRun({
        runId: STATUS_RUN_IDS[status],
        campaignId: SELECTION_CAMPAIGN_ID,
        status,
      }),
    );
    const screen = createRunSelectionScreen(createDeps(new InMemoryRunRepository(runs)));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');
    for (const status of STATUSES) {
      const card = cardFor(screen.element, STATUS_RUN_IDS[status]);
      const statusField = required(card, `[data-field="status"][data-value="${status}"]`);
      expect(textOf(statusField)).toBe(STATUS_LABELS[status]);
      expect(textOf(required(card, '[data-field="scenarios-completed"]'))).toBe('0/2');
    }
  });

  it('exposes aspect chip and empty-hero hooks for visual styling', async () => {
    const repository = new InMemoryRunRepository([makeTwoPlayerRun(), makeNoPlayerRun()]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    const chip = required(
      cardFor(screen.element, SORTABLE_RUN_IDS.earlyLeadership),
      '[data-role="aspect-chip"][data-value="LEADERSHIP"]',
    );
    expect(textOf(chip)).toBe('Liderazgo');

    const emptyCard = cardFor(screen.element, SORTABLE_RUN_IDS.missingPlayers);
    expect(query(emptyCard, '[data-role="heroes-empty"]')).not.toBeNull();
  });

  it('falls back to the stored aspect value when a legacy run has an unknown aspect', async () => {
    const legacyRunId = '001-SMPP-MYSTIC-001';
    const run = makeValidRun({
      campaignId: SELECTION_CAMPAIGN_ID,
      runId: legacyRunId,
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'MYSTIC' as unknown as HeroAspect,
          currentHp: null,
        },
      ],
    });
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    const chip = required(cardFor(screen.element, legacyRunId), '[data-role="aspect-chip"]');
    expect(chip.dataset.value).toBe('MYSTIC');
    expect(textOf(chip)).toBe('MYSTIC');
  });
});

describe('createRunSelectionScreen creation availability', () => {
  const CREATION_UNAVAILABLE_MESSAGE =
    'La creación de partidas para esta campaña aún no está disponible.';

  it('disables Nueva partida and explains why for campaigns without a run detail', async () => {
    const repository = new InMemoryRunRepository([
      makeValidRun({ campaignId: '009', runId: '009-SMPP-LEADERSHIP-001' }),
    ]);
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '009' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="run-toolbar"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(textOf(required(screen.element, '[data-role="creation-unavailable"]'))).toContain(
      CREATION_UNAVAILABLE_MESSAGE,
    );
  });

  it('keeps Nueva partida enabled for playable campaigns', async () => {
    const repository = new InMemoryRunRepository(makeRunsForCampaign(SELECTION_CAMPAIGN_ID));
    const deps = createDeps(repository);
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="run-toolbar"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('keeps Nueva partida enabled for campaign 008', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '008' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);
    await screen.load();
    const button = required(screen.element, '[data-role="empty-state"] [data-action="new-run"]') as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('keeps Nueva partida enabled for campaign 006', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '006' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="empty-state"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('keeps Nueva partida enabled for campaign 005', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '005' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="empty-state"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('keeps Nueva partida enabled for campaign 003', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '003' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="empty-state"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('keeps Nueva partida enabled for campaign 002', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '002' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="empty-state"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(screen.element.querySelector('[data-role="creation-unavailable"]')).toBeNull();
  });

  it('disables the empty-state action and explains why for unavailable campaigns', async () => {
    const repository = new InMemoryRunRepository();
    const deps: RunSelectionDeps = { ...createDeps(repository), campaignId: '009' };
    const screen = createRunSelectionScreen(deps);
    mount(screen.element);

    await screen.load();

    const button = required(
      screen.element,
      '[data-role="empty-state"] [data-action="new-run"]',
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(textOf(required(screen.element, '[data-role="creation-unavailable"]'))).toContain(
      CREATION_UNAVAILABLE_MESSAGE,
    );
  });
});
