import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { CampaignRun, Difficulty, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { NEW_RUN_ID, TODAY } from '../../run-lifecycle/domain/test-fixtures';
import {
  MISSING_PLAYER_START_DATE,
  OTHER_CAMPAIGN_RUN_ID,
  SELECTION_CAMPAIGN_ID,
  SORTABLE_RUN_IDS,
  makeMixedCampaignRuns,
  makeNoPlayerRun,
  makeOtherCampaignRun,
  makeRunsForCampaign,
  makeTwoPlayerRun,
} from '../domain/test-fixtures';
import { createRunSelectionScreen } from './run-selection-screen';
import type { RunSelectionDeps } from './run-selection-screen';

let mounted: HTMLElement | null = null;

function createDeps(repository: RunRepository): RunSelectionDeps {
  return {
    campaignId: SELECTION_CAMPAIGN_ID,
    repository,
    today: TODAY,
    newRunId: NEW_RUN_ID,
    onCreateRun: vi.fn<(campaignId: string) => void>(),
    onEnterRun: vi.fn<(run: CampaignRun) => void>(),
    confirm: vi.fn<(message: string) => boolean>(() => true),
    notify: vi.fn<(message: string) => void>(),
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

function cardFor(root: HTMLElement, runId: string): HTMLElement {
  return required(root, `[data-role="run-card"][data-run-id="${runId}"]`);
}

function idsOf(cards: readonly HTMLElement[]): string[] {
  return cards.map((card) => card.dataset.runId ?? '');
}

function expectCardFields(card: HTMLElement, run: CampaignRun): void {
  expect(card.dataset.runId).toBe(run.runId);
  expect(textOf(required(card, '[data-field="start-date"]'))).toBe(run.startDate);
  expect(textOf(required(card, '[data-field="player-count"]'))).toBe(String(run.playerCount));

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
      expectCardFields(cardFor(screen.element, run.runId), run);
    }
  });

  it('renders a no-player run with a heroes placeholder and no aspect chips', async () => {
    const run = makeNoPlayerRun();
    const repository = new InMemoryRunRepository([run]);
    const screen = createRunSelectionScreen(createDeps(repository));
    mount(screen.element);

    await screen.load();

    expect(screen.element.dataset.state).toBe('ready');

    const card = cardFor(screen.element, SORTABLE_RUN_IDS.missingPlayers);
    expectCardFields(card, run);
    expect(textOf(required(card, '[data-field="start-date"]'))).toBe(MISSING_PLAYER_START_DATE);
    expect(textOf(required(card, '[data-field="player-count"]'))).toBe('0');
    expect(queryAll(required(card, '[data-role="hero-list"]'), '[data-role="hero-entry"]')).toEqual(
      [],
    );
    expect(textOf(required(card, '[data-role="heroes-empty"]'))).toBe('Sin héroes asignados');
    expect(query(card, '[data-role="aspect-chip"]')).toBeNull();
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
  const DUPLICATED_RUN_ID = '001-DUPLICATE-001';

  it('duplicates a run through the lifecycle contract and refreshes the list on success', async () => {
    const seededRuns = makeMixedCampaignRuns();
    const source = seededRuns.find((run) => run.runId === SORTABLE_RUN_IDS.earlyLeadership);
    if (source === undefined) throw new Error('Expected the source run in the fixture');

    const repository = new InMemoryRunRepository(seededRuns);
    const getAll = vi.spyOn(repository, 'getAll');
    const put = vi.spyOn(repository, 'put');
    const deps: RunSelectionDeps = { ...createDeps(repository), newRunId: DUPLICATED_RUN_ID };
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
    const deps: RunSelectionDeps = { ...createDeps(repository), newRunId: DUPLICATED_RUN_ID };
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
    await expect(repository.get(DUPLICATED_RUN_ID)).resolves.toBeUndefined();
    expect(put).toHaveBeenCalledTimes(1);

    const getAllCallsBeforeRetry = getAll.mock.calls.length;
    required(actionError, '[data-action="retry"]').click();

    await vi.waitFor(() => {
      expect(screen.element.dataset.state).toBe('ready');
    });

    await expect(repository.get(DUPLICATED_RUN_ID)).resolves.toEqual({
      ...source,
      runId: DUPLICATED_RUN_ID,
      startDate: deps.today,
    });
    expect(put).toHaveBeenCalledTimes(2);
    expect(getAll.mock.calls.length).toBeGreaterThan(getAllCallsBeforeRetry);
  });
});
