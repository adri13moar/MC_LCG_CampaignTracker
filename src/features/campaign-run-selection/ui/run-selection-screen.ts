import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunIdCounterStore } from '../../run-lifecycle/data/run-id-counter';
import { deleteRun, duplicateRun } from '../../run-lifecycle/domain/lifecycle';
import { formatScenarioProgress } from '../../run-lifecycle/domain/run-progress';
import {
  ASPECT_LABELS,
  DIFFICULTY_LABELS,
  STATUS_LABELS,
} from '../../run-lifecycle/domain/run-labels';
import { applyCampaignTheme } from '../../shared-theme/theme/campaign-theme';
import { isPlayableCampaign } from '../../campaign-run-creation/domain/playable-campaigns';
import { listRunsByCampaignId } from '../data/campaign-run-list-repository';
import { buildRunListEntries, sortRunListEntries } from '../domain/run-list';
import type { RunListEntry, SortDirection, SortField } from '../domain/run-list';

export interface RunSelectionDeps {
  campaignId: string;
  repository: RunRepository;
  today: string;
  counters: RunIdCounterStore;
  onCreateRun: (campaignId: string) => void;
  onEnterRun: (run: CampaignRun) => void;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
  campaignName?: string;
  coverUrl?: string;
}

export interface RunSelectionScreen {
  element: HTMLElement;
  load(): Promise<void>;
}

interface RunCardHandlers {
  onEnter: (run: CampaignRun) => void;
  onDuplicate: (run: CampaignRun) => void;
  onDelete: (run: CampaignRun) => void;
}

type ActionKind = 'duplicate' | 'delete';

interface ScreenState {
  runs: CampaignRun[];
  entries: RunListEntry[];
  sortField: SortField;
  sortDirection: SortDirection;
  failedAction: { kind: ActionKind; run: CampaignRun } | null;
}

const DEFAULT_SORT_FIELD: SortField = 'startDate';
const DEFAULT_SORT_DIRECTION: SortDirection = 'desc';
const SKELETON_COUNT = 3;
const LOAD_ERROR_MESSAGE = 'No se pudo cargar las partidas.';
const DUPLICATE_ERROR_MESSAGE = 'No se pudo duplicar la partida. Inténtalo de nuevo.';
const DELETE_CONFIRMATION =
  '¿Seguro que quieres eliminar la partida? Esta acción no se puede deshacer y solo podrás recuperarla desde una copia de seguridad.';
const DELETE_ERROR_MESSAGE = 'No se pudo eliminar la partida. Inténtalo de nuevo.';
const RETRY_LABEL = 'Reintentar';
const EMPTY_MESSAGE = 'Aún no hay partidas';
const NEW_RUN_LABEL = 'Nueva partida';
const CREATION_UNAVAILABLE_MESSAGE =
  'La creación de partidas para esta campaña aún no está disponible.';
const ENTER_LABEL = 'Entrar';
const DUPLICATE_LABEL = 'Duplicar';
const DELETE_LABEL = 'Eliminar';
const HEROES_EMPTY_MESSAGE = 'Sin héroes asignados';
const SORT_LABEL = 'Ordenar por';
const SORT_OPTIONS: readonly (readonly [SortField, string])[] = [
  ['playerCount', 'Jugadores'],
  ['startDate', 'Fecha'],
  ['aspect', 'Aspecto'],
  ['hero', 'Héroe'],
];
const SORT_DIRECTION_LABELS: Readonly<Record<SortDirection, string>> = {
  asc: 'Ascendente',
  desc: 'Descendente',
};

function createField(field: string, text: string): HTMLSpanElement {
  const element = document.createElement('span');
  element.dataset.field = field;
  element.textContent = text;
  return element;
}

function createActionButton(action: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function isSortField(value: string): value is SortField {
  return SORT_OPTIONS.some(([field]) => field === value);
}

/**
 * Stored aspects are plain strings, so unknown values must keep falling back to
 * the raw value until they are migrated to the `HeroAspect` union.
 */
function aspectLabel(raw: string): string {
  const labels: Readonly<Record<string, string | undefined>> = ASPECT_LABELS;
  return labels[raw] ?? raw;
}

function createHeroEntry(player: PlayerData): HTMLLIElement {
  const entry = document.createElement('li');
  entry.dataset.role = 'hero-entry';

  const name = document.createElement('span');
  name.dataset.role = 'hero-name';
  name.textContent = player.heroeName;

  const aspectChip = document.createElement('span');
  aspectChip.dataset.role = 'aspect-chip';
  aspectChip.dataset.value = player.aspect;
  aspectChip.textContent = aspectLabel(player.aspect);

  entry.append(name, aspectChip);
  return entry;
}

function renderRunCard(run: CampaignRun, handlers: RunCardHandlers): HTMLLIElement {
  const card = document.createElement('li');
  card.dataset.role = 'run-card';
  card.dataset.runId = run.runId;

  const startDate = createField('start-date', run.startDate);
  const playerCount = createField('player-count', String(run.playerCount));
  const difficulty = createField('difficulty', DIFFICULTY_LABELS[run.campaignDifficulty]);
  difficulty.dataset.value = run.campaignDifficulty;
  const status = createField('status', STATUS_LABELS[run.status]);
  status.dataset.value = run.status;
  const scenariosCompleted = createField('scenarios-completed', formatScenarioProgress(run));

  const heroList = document.createElement('ul');
  heroList.dataset.role = 'hero-list';
  for (const player of run.players) {
    heroList.append(createHeroEntry(player));
  }

  const enterButton = createActionButton('enter', ENTER_LABEL);
  enterButton.addEventListener('click', () => {
    handlers.onEnter(run);
  });

  const duplicateButton = createActionButton('duplicate', DUPLICATE_LABEL);
  duplicateButton.addEventListener('click', () => {
    handlers.onDuplicate(run);
  });

  const deleteButton = createActionButton('delete', DELETE_LABEL);
  deleteButton.addEventListener('click', () => {
    handlers.onDelete(run);
  });

  const actions = document.createElement('div');
  actions.dataset.role = 'run-actions';
  actions.append(enterButton, duplicateButton, deleteButton);

  card.append(startDate, playerCount, difficulty, status, scenariosCompleted, heroList);

  if (run.players.length === 0) {
    const heroesEmpty = document.createElement('p');
    heroesEmpty.dataset.role = 'heroes-empty';
    heroesEmpty.textContent = HEROES_EMPTY_MESSAGE;
    card.append(heroesEmpty);
  }

  card.append(actions);
  return card;
}

export function createRunSelectionScreen(deps: RunSelectionDeps): RunSelectionScreen {
  const element = document.createElement('section');
  element.dataset.role = 'run-selection';
  applyCampaignTheme(element, { kind: 'run-selection', campaignId: deps.campaignId });

  const state: ScreenState = {
    runs: [],
    entries: [],
    sortField: DEFAULT_SORT_FIELD,
    sortDirection: DEFAULT_SORT_DIRECTION,
    failedAction: null,
  };

  function createCampaignHeader(): HTMLElement | undefined {
    if (deps.campaignName === undefined && deps.coverUrl === undefined) return undefined;

    const name = deps.campaignName ?? deps.campaignId;
    const header = document.createElement('header');
    header.dataset.role = 'campaign-header';

    if (deps.coverUrl !== undefined) {
      const cover = document.createElement('img');
      cover.dataset.role = 'campaign-header-cover';
      cover.dataset.field = 'cover';
      cover.setAttribute('src', deps.coverUrl);
      cover.setAttribute('alt', name);
      cover.addEventListener(
        'error',
        () => {
          const placeholder = document.createElement('span');
          placeholder.dataset.role = 'campaign-header-cover-placeholder';
          placeholder.dataset.field = 'cover-placeholder';
          placeholder.setAttribute('aria-hidden', 'true');
          placeholder.textContent = name;
          cover.replaceWith(placeholder);
        },
        { once: true },
      );
      header.append(cover);
    } else {
      const placeholder = document.createElement('span');
      placeholder.dataset.role = 'campaign-header-cover-placeholder';
      placeholder.dataset.field = 'cover-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.textContent = name;
      header.append(placeholder);
    }

    const heading = document.createElement('h1');
    heading.dataset.role = 'campaign-header-name';
    heading.dataset.field = 'campaign-name';
    heading.textContent = name;
    header.append(heading);

    return header;
  }

  function appendCampaignHeader(): void {
    const header = createCampaignHeader();
    if (header !== undefined) element.append(header);
  }

  function createNewRunButton(): HTMLButtonElement {
    const button = createActionButton('new-run', NEW_RUN_LABEL);
    if (!isPlayableCampaign(deps.campaignId)) {
      button.disabled = true;
      button.dataset.disabledReason = 'creation-unavailable';
      return button;
    }
    button.addEventListener('click', () => {
      deps.onCreateRun(deps.campaignId);
    });
    return button;
  }

  function appendCreationAvailability(container: HTMLElement): void {
    if (isPlayableCampaign(deps.campaignId)) return;
    const message = document.createElement('p');
    message.dataset.role = 'creation-unavailable';
    message.textContent = CREATION_UNAVAILABLE_MESSAGE;
    container.append(message);
  }

  function renderLoading(preserveList = false): void {
    element.dataset.state = 'loading';
    element.removeAttribute('data-error-kind');
    if (preserveList) return;

    element.replaceChildren();
    appendCampaignHeader();

    for (let index = 0; index < SKELETON_COUNT; index += 1) {
      const skeleton = document.createElement('div');
      skeleton.dataset.role = 'run-skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      element.append(skeleton);
    }
  }

  function renderError(): void {
    element.dataset.state = 'error';
    element.dataset.errorKind = 'load';
    element.replaceChildren();
    appendCampaignHeader();

    const container = document.createElement('div');
    container.dataset.role = 'load-error';

    const message = document.createElement('p');
    message.textContent = LOAD_ERROR_MESSAGE;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.dataset.action = 'retry';
    retry.textContent = RETRY_LABEL;
    retry.addEventListener('click', () => {
      void load();
    });

    container.append(message, retry);
    element.append(container);
  }

  function renderActionError(
    kind: ActionKind,
    message: string,
    onRetry: () => void,
  ): void {
    element.dataset.state = 'error';
    element.dataset.errorKind = kind;
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = 'action-error';

    const text = document.createElement('p');
    text.textContent = message;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.dataset.action = 'retry';
    retry.textContent = RETRY_LABEL;
    retry.addEventListener('click', onRetry);

    container.append(text, retry);
    element.append(container);
  }

  function renderEmpty(): void {
    element.dataset.state = 'empty';
    element.removeAttribute('data-error-kind');
    element.replaceChildren();
    appendCampaignHeader();

    const container = document.createElement('div');
    container.dataset.role = 'empty-state';

    const message = document.createElement('p');
    message.textContent = EMPTY_MESSAGE;

    container.append(message, createNewRunButton());
    appendCreationAvailability(container);
    element.append(container);
  }

  function createSortControls(): HTMLElement[] {
    const label = document.createElement('label');
    label.textContent = SORT_LABEL;

    const select = document.createElement('select');
    select.dataset.role = 'sort-field';
    select.dataset.field = 'sort-field';
    for (const [value, text] of SORT_OPTIONS) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    }
    select.value = state.sortField;
    select.addEventListener('change', () => {
      if (!isSortField(select.value)) return;
      state.sortField = select.value;
      applySort();
    });
    label.append(select);

    const toggle = createActionButton(
      'toggle-sort-direction',
      SORT_DIRECTION_LABELS[state.sortDirection],
    );
    toggle.dataset.role = 'sort-direction-toggle';
    toggle.addEventListener('click', () => {
      state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
      toggle.textContent = SORT_DIRECTION_LABELS[state.sortDirection];
      applySort();
    });

    return [label, toggle];
  }

  function renderReady(): void {
    element.dataset.state = 'ready';
    element.removeAttribute('data-error-kind');
    element.replaceChildren();
    appendCampaignHeader();

    const toolbar = document.createElement('div');
    toolbar.dataset.role = 'run-toolbar';
    toolbar.append(...createSortControls(), createNewRunButton());
    appendCreationAvailability(toolbar);

    const list = document.createElement('ul');
    list.dataset.role = 'run-list';

    const runsById = new Map<string, CampaignRun>(
      state.runs.map((run): [string, CampaignRun] => [run.runId, run]),
    );

    for (const entry of state.entries) {
      const run = runsById.get(entry.runId);
      if (run === undefined) continue;
      list.append(renderRunCard(run, {
        onEnter: (source) => {
          deps.onEnterRun(source);
        },
        onDuplicate: (source) => {
          void runDuplicate(source);
        },
        onDelete: (source) => {
          void runDelete(source);
        },
      }));
    }

    element.append(toolbar, list);
  }

  function applySort(): void {
    state.entries = sortRunListEntries(
      buildRunListEntries(state.runs, deps.campaignId),
      state.sortField,
      state.sortDirection,
    );
    renderReady();
  }

  async function runDuplicate(run: CampaignRun): Promise<void> {
    renderLoading();

    try {
      await duplicateRun(deps.repository, run, { today: deps.today, counters: deps.counters });
    } catch {
      state.failedAction = { kind: 'duplicate', run };
      deps.notify(DUPLICATE_ERROR_MESSAGE);
      renderActionError('duplicate', DUPLICATE_ERROR_MESSAGE, () => {
        void retryFailedAction();
      });
      return;
    }

    state.failedAction = null;
    await load();
  }

  async function runDelete(run: CampaignRun): Promise<void> {
    if (!deps.confirm(DELETE_CONFIRMATION)) return;

    // Keep the cards visible until the deletion resolves; load() then replaces them.
    renderLoading(true);

    try {
      await deleteRun(deps.repository, run.runId);
    } catch {
      state.failedAction = { kind: 'delete', run };
      deps.notify(DELETE_ERROR_MESSAGE);
      renderActionError('delete', DELETE_ERROR_MESSAGE, () => {
        void retryFailedAction();
      });
      return;
    }

    state.failedAction = null;
    await load();
  }

  async function retryFailedAction(): Promise<void> {
    const failed = state.failedAction;
    if (failed === null) return;

    if (failed.kind === 'delete') {
      await runDelete(failed.run);
      return;
    }

    await runDuplicate(failed.run);
  }

  async function load(): Promise<void> {
    renderLoading();

    try {
      const runs = await listRunsByCampaignId(deps.repository, deps.campaignId);
      state.runs = runs;
      state.entries = sortRunListEntries(
        buildRunListEntries(runs, deps.campaignId),
        state.sortField,
        state.sortDirection,
      );
    } catch {
      renderError();
      return;
    }

    if (state.entries.length === 0) {
      renderEmpty();
      return;
    }

    renderReady();
  }

  renderLoading();

  return { element, load };
}
