import type { CampaignCatalogEntry } from '../../campaign-selection/domain/campaign-catalog';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { CAMPAIGN_STATUSES } from '../../run-lifecycle/domain/campaign-run';
import type {
  CampaignRun,
  CampaignStatus,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import { formatScenarioProgress } from '../../run-lifecycle/domain/run-progress';
import {
  ASPECT_LABELS,
  DIFFICULTY_LABELS,
  STATUS_LABELS,
} from '../../run-lifecycle/domain/run-labels';
import {
  DEFAULT_MY_RUN_FILTERS,
  buildCampaignFilterOptions,
  buildMyRunEntries,
  filterMyRunEntries,
  hasActiveFilters,
  sortMyRunEntries,
} from '../domain/my-run-list';
import type { MyRunEntry, MyRunFilters, StatusFilter } from '../domain/my-run-list';

export interface MyRunsScreenDeps {
  readonly repository: RunRepository;
  readonly loadCatalog: () => Promise<CampaignCatalogEntry[]>;
  readonly onEnterRun: (run: CampaignRun, campaignName: string | undefined) => void;
  readonly onOpenCampaigns: () => void;
}

export interface MyRunsScreen {
  readonly element: HTMLElement;
  load(): Promise<void>;
}

interface ScreenState {
  entries: MyRunEntry[];
  filters: MyRunFilters;
}

interface FilterOption {
  readonly value: string;
  readonly label: string;
}

const HEADING_TEXT = 'Mis partidas';
const SKELETON_COUNT = 3;
const ALL_OPTION_VALUE = 'ALL';
const ALL_OPTION_LABEL = 'Todas';
const STATUS_FILTER_LABEL = 'Estado';
const CAMPAIGN_FILTER_LABEL = 'Campaña';
const ENTER_LABEL = 'Entrar';
const RETRY_LABEL = 'Reintentar';
const LOAD_ERROR_MESSAGE = 'No se pudo cargar las partidas.';
const EMPTY_MESSAGE = 'Aún no hay partidas';
const OPEN_CAMPAIGNS_LABEL = 'Ir a Campañas';
const NO_RESULTS_MESSAGE = 'No hay partidas que coincidan con los filtros.';
const CLEAR_FILTERS_LABEL = 'Limpiar filtros';
const HEROES_EMPTY_MESSAGE = 'Sin héroes asignados';

const STATUS_FILTER_OPTIONS: readonly FilterOption[] = [
  { value: ALL_OPTION_VALUE, label: ALL_OPTION_LABEL },
  ...CAMPAIGN_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
];

function isCampaignStatus(value: string): value is CampaignStatus {
  return CAMPAIGN_STATUSES.some((status) => status === value);
}

function toStatusFilter(value: string): StatusFilter | null {
  if (value === ALL_OPTION_VALUE) return ALL_OPTION_VALUE;
  return isCampaignStatus(value) ? value : null;
}

function createField(field: string, text: string): HTMLSpanElement {
  const element = document.createElement('span');
  element.dataset.field = field;
  element.textContent = text;
  return element;
}

function createOption(value: string, label: string): HTMLOptionElement {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  return option;
}

function createActionButton(action: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function createFilterLabel(labelText: string, control: HTMLSelectElement): HTMLLabelElement {
  const label = document.createElement('label');
  label.className = 'my-runs__filter';

  const text = document.createElement('span');
  text.className = 'my-runs__filter-label';
  text.textContent = labelText;

  label.append(text, control);
  return label;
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

  const aspect = document.createElement('span');
  aspect.dataset.role = 'aspect-chip';
  aspect.dataset.value = player.aspect;
  aspect.textContent = aspectLabel(player.aspect);

  entry.append(name, aspect);
  return entry;
}

export function createMyRunsScreen(deps: MyRunsScreenDeps): MyRunsScreen {
  const element = document.createElement('section');
  element.className = 'my-runs';
  element.dataset.role = 'my-runs';

  const heading = document.createElement('h1');
  heading.className = 'my-runs__title';
  heading.textContent = HEADING_TEXT;

  // The heading and this container survive every render; only its children change.
  const content = document.createElement('div');
  content.className = 'my-runs__content';

  element.append(heading, content);

  const state: ScreenState = {
    entries: [],
    filters: { ...DEFAULT_MY_RUN_FILTERS },
  };

  let statusSelect: HTMLSelectElement | null = null;
  let campaignSelect: HTMLSelectElement | null = null;
  let list: HTMLUListElement | null = null;
  let noResults: HTMLElement | null = null;

  // Every render starts from an empty container with no live control references.
  function beginRender(nextState: string): void {
    element.dataset.state = nextState;
    content.replaceChildren();
    statusSelect = null;
    campaignSelect = null;
    list = null;
    noResults = null;
  }

  function createRunCard(entry: MyRunEntry): HTMLLIElement {
    const { run, campaignKey, campaignName } = entry;

    const card = document.createElement('li');
    card.dataset.role = 'run-card';
    card.dataset.runId = run.runId;

    const campaign = createField('campaign-name', campaignName);
    campaign.dataset.role = 'campaign-name';

    const status = createField('status', STATUS_LABELS[run.status]);
    status.dataset.value = run.status;

    const startDate = createField('start-date', run.startDate);
    const playerCount = createField('player-count', String(run.playerCount));

    const difficulty = createField('difficulty', DIFFICULTY_LABELS[run.campaignDifficulty]);
    difficulty.dataset.value = run.campaignDifficulty;

    const scenariosCompleted = createField('scenarios-completed', formatScenarioProgress(run));

    const heroList = document.createElement('ul');
    heroList.dataset.role = 'hero-list';
    run.players.forEach((player) => {
      heroList.append(createHeroEntry(player));
    });

    card.append(campaign, status, startDate, playerCount, difficulty, scenariosCompleted, heroList);

    if (run.players.length === 0) {
      const heroesEmpty = document.createElement('p');
      heroesEmpty.dataset.role = 'heroes-empty';
      heroesEmpty.textContent = HEROES_EMPTY_MESSAGE;
      card.append(heroesEmpty);
    }

    const actions = document.createElement('div');
    actions.dataset.role = 'run-actions';

    const enter = createActionButton('enter', ENTER_LABEL);
    enter.setAttribute(
      'aria-label',
      `Entrar en ${campaignName} (${STATUS_LABELS[run.status]})`,
    );
    enter.addEventListener('click', () => {
      deps.onEnterRun(run, campaignKey === null ? undefined : campaignName);
    });

    actions.append(enter);
    card.append(actions);

    return card;
  }

  function createNoResultsPanel(): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = 'my-runs__state my-runs__state--no-results';
    panel.dataset.role = 'no-results';

    const message = document.createElement('p');
    message.textContent = NO_RESULTS_MESSAGE;

    const clear = createActionButton('clear-filters', CLEAR_FILTERS_LABEL);
    clear.addEventListener('click', () => {
      state.filters = { ...DEFAULT_MY_RUN_FILTERS };
      if (statusSelect !== null) statusSelect.value = state.filters.status;
      if (campaignSelect !== null) campaignSelect.value = state.filters.campaign;
      applyFilters();
    });

    panel.append(message, clear);
    return panel;
  }

  function applyFilters(): void {
    const listElement = list;
    if (listElement === null) return;

    const entries = filterMyRunEntries(state.entries, state.filters);
    listElement.replaceChildren(...entries.map(createRunCard));

    if (noResults !== null) {
      noResults.remove();
      noResults = null;
    }

    if (entries.length === 0 && hasActiveFilters(state.filters)) {
      element.dataset.state = 'no-results';
      noResults = createNoResultsPanel();
      content.append(noResults);
      return;
    }

    element.dataset.state = 'ready';
  }

  function createStatusSelect(): HTMLSelectElement {
    const select = document.createElement('select');
    select.dataset.role = 'status-filter';
    STATUS_FILTER_OPTIONS.forEach(({ value, label }) => {
      select.append(createOption(value, label));
    });
    select.value = state.filters.status;
    select.addEventListener('change', () => {
      const status = toStatusFilter(select.value);
      if (status === null) return;
      state.filters = { ...state.filters, status };
      applyFilters();
    });
    return select;
  }

  function createCampaignSelect(): HTMLSelectElement {
    const select = document.createElement('select');
    select.dataset.role = 'campaign-filter';
    select.append(createOption(ALL_OPTION_VALUE, ALL_OPTION_LABEL));
    buildCampaignFilterOptions(state.entries).forEach(({ value, label }) => {
      select.append(createOption(value, label));
    });

    select.value = state.filters.campaign;
    if (select.value !== state.filters.campaign) {
      // A reload may remove the campaign the filter pointed at.
      state.filters = { ...state.filters, campaign: ALL_OPTION_VALUE };
      select.value = ALL_OPTION_VALUE;
    }

    select.addEventListener('change', () => {
      state.filters = { ...state.filters, campaign: select.value };
      applyFilters();
    });

    return select;
  }

  function renderLoading(): void {
    beginRender('loading');

    for (let index = 0; index < SKELETON_COUNT; index += 1) {
      const skeleton = document.createElement('div');
      skeleton.className = 'my-runs__skeleton';
      skeleton.dataset.role = 'run-skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      content.append(skeleton);
    }
  }

  function renderError(): void {
    beginRender('error');

    const panel = document.createElement('div');
    panel.className = 'my-runs__state my-runs__state--error';
    panel.dataset.role = 'load-error';

    const message = document.createElement('p');
    message.textContent = LOAD_ERROR_MESSAGE;

    const retry = createActionButton('retry', RETRY_LABEL);
    retry.addEventListener('click', () => {
      void load();
    });

    panel.append(message, retry);
    content.append(panel);
  }

  function renderEmpty(): void {
    beginRender('empty');

    const panel = document.createElement('div');
    panel.className = 'my-runs__state';
    panel.dataset.role = 'empty-state';

    const message = document.createElement('p');
    message.textContent = EMPTY_MESSAGE;

    const openCampaigns = createActionButton('open-campaigns', OPEN_CAMPAIGNS_LABEL);
    openCampaigns.addEventListener('click', () => {
      deps.onOpenCampaigns();
    });

    panel.append(message, openCampaigns);
    content.append(panel);
  }

  function renderReady(): void {
    beginRender('ready');

    statusSelect = createStatusSelect();
    campaignSelect = createCampaignSelect();

    const filterBar = document.createElement('div');
    filterBar.className = 'my-runs__filter-bar';
    filterBar.dataset.role = 'filter-bar';
    filterBar.append(
      createFilterLabel(STATUS_FILTER_LABEL, statusSelect),
      createFilterLabel(CAMPAIGN_FILTER_LABEL, campaignSelect),
    );

    list = document.createElement('ul');
    list.className = 'my-runs__list';
    list.dataset.role = 'run-list';

    content.append(filterBar, list);
    applyFilters();
  }

  async function load(): Promise<void> {
    renderLoading();

    try {
      const [runs, catalog] = await Promise.all([deps.repository.getAll(), deps.loadCatalog()]);
      state.entries = sortMyRunEntries(buildMyRunEntries(runs, catalog));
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
