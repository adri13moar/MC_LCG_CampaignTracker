import type {
  CampaignRun,
  Difficulty,
  HeroAspect,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { duplicateRun } from '../../run-lifecycle/domain/lifecycle';
import { listRunsByCampaignId } from '../data/campaign-run-list-repository';
import { buildRunListEntries, sortRunListEntries } from '../domain/run-list';
import type { RunListEntry } from '../domain/run-list';

export interface RunSelectionDeps {
  campaignId: string;
  repository: RunRepository;
  today: string;
  newRunId: string;
  onCreateRun: (campaignId: string) => void;
  onEnterRun: (run: CampaignRun) => void;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
}

export interface RunSelectionScreen {
  element: HTMLElement;
  load(): Promise<void>;
}

const SKELETON_COUNT = 3;
const LOAD_ERROR_MESSAGE = 'No se pudo cargar las partidas.';
const DUPLICATE_ERROR_MESSAGE = 'No se pudo duplicar la partida. Inténtalo de nuevo.';
const RETRY_LABEL = 'Reintentar';
const EMPTY_MESSAGE = 'Aún no hay partidas';
const NEW_RUN_LABEL = 'Nueva partida';
const ENTER_LABEL = 'Entrar';
const DUPLICATE_LABEL = 'Duplicar';
const DELETE_LABEL = 'Eliminar';
const HEROES_EMPTY_MESSAGE = 'Sin héroes asignados';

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

function createHeroEntry(player: PlayerData): HTMLLIElement {
  const entry = document.createElement('li');
  entry.dataset.role = 'hero-entry';

  const name = document.createElement('span');
  name.dataset.role = 'hero-name';
  name.textContent = player.heroeName;

  const aspectChip = document.createElement('span');
  aspectChip.dataset.role = 'aspect-chip';
  aspectChip.dataset.value = player.aspect;
  aspectChip.textContent = ASPECT_LABELS[player.aspect];

  entry.append(name, aspectChip);
  return entry;
}

function renderRunCard(run: CampaignRun, onDuplicate: (run: CampaignRun) => void): HTMLLIElement {
  const card = document.createElement('li');
  card.dataset.role = 'run-card';
  card.dataset.runId = run.runId;

  const startDate = createField('start-date', run.startDate);
  const playerCount = createField('player-count', String(run.playerCount));
  const difficulty = createField('difficulty', DIFFICULTY_LABELS[run.campaignDifficulty]);
  difficulty.dataset.value = run.campaignDifficulty;

  const heroList = document.createElement('ul');
  heroList.dataset.role = 'hero-list';
  for (const player of run.players) {
    heroList.append(createHeroEntry(player));
  }

  const duplicateButton = createActionButton('duplicate', DUPLICATE_LABEL);
  duplicateButton.addEventListener('click', () => {
    onDuplicate(run);
  });

  const actions = document.createElement('div');
  actions.dataset.role = 'run-actions';
  actions.append(
    createActionButton('enter', ENTER_LABEL),
    duplicateButton,
    createActionButton('delete', DELETE_LABEL),
  );

  card.append(startDate, playerCount, difficulty, heroList);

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
  const state = {
    runs: [] as CampaignRun[],
    entries: [] as RunListEntry[],
    failedAction: null as { run: CampaignRun } | null,
  };

  function createNewRunButton(): HTMLButtonElement {
    const button = createActionButton('new-run', NEW_RUN_LABEL);
    button.addEventListener('click', () => {
      deps.onCreateRun(deps.campaignId);
    });
    return button;
  }

  function renderLoading(): void {
    element.dataset.state = 'loading';
    element.removeAttribute('data-error-kind');
    element.replaceChildren();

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

  function renderActionError(message: string, onRetry: () => void): void {
    element.dataset.state = 'error';
    element.dataset.errorKind = 'duplicate';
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

    const container = document.createElement('div');
    container.dataset.role = 'empty-state';

    const message = document.createElement('p');
    message.textContent = EMPTY_MESSAGE;

    container.append(message, createNewRunButton());
    element.append(container);
  }

  function renderReady(): void {
    element.dataset.state = 'ready';
    element.removeAttribute('data-error-kind');
    element.replaceChildren();

    const toolbar = document.createElement('div');
    toolbar.dataset.role = 'run-toolbar';
    toolbar.append(createNewRunButton());

    const list = document.createElement('ul');
    list.dataset.role = 'run-list';

    const runsById = new Map<string, CampaignRun>(
      state.runs.map((run): [string, CampaignRun] => [run.runId, run]),
    );

    for (const entry of state.entries) {
      const run = runsById.get(entry.runId);
      if (run === undefined) continue;
      list.append(renderRunCard(run, (source) => {
        void runDuplicate(source);
      }));
    }

    element.append(toolbar, list);
  }

  async function runDuplicate(run: CampaignRun): Promise<void> {
    renderLoading();

    try {
      await duplicateRun(deps.repository, run, { today: deps.today, newRunId: deps.newRunId });
    } catch {
      state.failedAction = { run };
      deps.notify(DUPLICATE_ERROR_MESSAGE);
      renderActionError(DUPLICATE_ERROR_MESSAGE, () => {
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

    await runDuplicate(failed.run);
  }

  async function load(): Promise<void> {
    renderLoading();

    try {
      const runs = await listRunsByCampaignId(deps.repository, deps.campaignId);
      state.runs = runs;
      state.entries = sortRunListEntries(
        buildRunListEntries(runs, deps.campaignId),
        'startDate',
        'desc',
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
