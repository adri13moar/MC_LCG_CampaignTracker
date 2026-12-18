import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import { getCampaignCreationFields } from '../../campaign-registry/domain/campaign-creation';
import { RunIdSequenceExhaustedError } from '../../run-lifecycle/data/run-id-counter';
import type { RunIdCounterStore } from '../../run-lifecycle/data/run-id-counter';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { CampaignRun, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import { isHeroAspect } from '../../run-lifecycle/domain/aspect-catalog';
import { getHeroAspectPolicy } from '../../run-lifecycle/domain/hero-aspect-policy';
import { createRun } from '../../run-lifecycle/domain/lifecycle';
import { createAspectChip } from '../../run-lifecycle/ui/aspect-chip';
import {
  appendAspectOptions,
  syncPairedAspectOptions,
} from '../../run-lifecycle/ui/aspect-options';
import { createCampaignHeader } from '../../shared-theme/ui/campaign-header';
import { applyCampaignTheme } from '../../shared-theme/theme/campaign-theme';
import type {
  CreationDraft,
  CreationFieldError,
  CreationFieldKey,
  PlayerDraft,
} from '../domain/creation-form';
import {
  createInitialDraft,
  heroOptionsFor,
  resizeDraftPlayers,
  toCreateRunInput,
  validateCreationDraft,
} from '../domain/creation-form';

export interface RunCreationDeps {
  campaignId: string;
  campaignName?: string;
  coverUrl?: string;
  today: string;
  heroCatalog: readonly HeroCatalogEntry[];
  scenarioKeys: readonly string[];
  repository: RunRepository;
  counters: RunIdCounterStore;
  onCreated: (run: CampaignRun) => void;
  onCancel: () => void;
}

export interface RunCreationScreen {
  element: HTMLElement;
  load(): Promise<void>;
}

const HEADING_LABEL = 'Nueva partida';
const START_DATE_LABEL = 'Fecha de inicio';
const PLAYER_COUNT_LABEL = 'Número de jugadores';
const CAMPAIGN_DIFFICULTY_LABEL = 'Dificultad de campaña';
const SCENARIO_DIFFICULTY_LABEL = 'Dificultad de escenarios';
const PLAYER_LABEL = 'Jugador';
const PLAYER_NAME_LABEL = 'Nombre del jugador';
const HERO_LABEL = 'Superhéroe';
const ASPECT_LABEL = 'Aspecto';
const CREATE_LABEL = 'Crear partida';
const CANCEL_LABEL = 'Cancelar';
const RETRY_LABEL = 'Reintentar';
const UNSELECTED_HERO_LABEL = 'Selecciona un superhéroe';
const UNSELECTED_ASPECT_LABEL = 'Selecciona un aspecto';
const EMPTY_CATALOG_MESSAGE = 'No hay superhéroes disponibles.';
const FORM_ERROR_SUMMARY = 'Revisa los campos marcados.';
const CREATE_ERROR_MESSAGE = 'No se pudo crear la partida. Inténtalo de nuevo.';
const EXHAUSTED_MESSAGE = 'No se pueden crear más partidas con este superhéroe y aspecto.';

const DIFFICULTY_OPTIONS: ReadonlyArray<{ value: 'NORMAL' | 'EXPERT'; label: string }> = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'EXPERT', label: 'Experto' },
];

const ERROR_MESSAGES: Readonly<Record<CreationFieldError, string>> = {
  REQUIRED_PLAYER_NAME: 'El nombre del jugador es obligatorio.',
  REQUIRED_HERO: 'Selecciona un superhéroe.',
  UNKNOWN_HERO: 'Selecciona un superhéroe.',
  DUPLICATE_HERO: 'Cada jugador debe usar un superhéroe distinto.',
  REQUIRED_ASPECT: 'Selecciona un aspecto.',
  DUPLICATE_ASPECT: 'Selecciona dos aspectos diferentes.',
  FUTURE_DATE: 'La fecha de inicio no puede ser futura.',
  INVALID_DATE: 'La fecha de inicio no es válida.',
};

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  role?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (role !== undefined) element.dataset.role = role;
  return element;
}

export function createRunCreationScreen(deps: RunCreationDeps): RunCreationScreen {
  const element = createElement('section', 'run-creation');
  applyCampaignTheme(element, { kind: 'run-creation', campaignId: deps.campaignId });

  let draft: CreationDraft = createInitialDraft(deps.campaignId, deps.today);
  let submitted = false;
  let saving = false;
  let cancelled = false;

  const banner = createCampaignHeader({
    campaignName: deps.campaignName,
    coverUrl: deps.coverUrl,
    fallbackName: deps.campaignId,
    headingTag: 'p',
  });
  const header = createElement('div', 'creation-header');
  const heading = createElement('h1', 'creation-heading');
  heading.tabIndex = -1;
  heading.textContent = HEADING_LABEL;
  header.append(heading);

  const cancelButton = createElement('button');
  cancelButton.type = 'button';
  cancelButton.dataset.action = 'cancel';
  cancelButton.textContent = CANCEL_LABEL;

  const form = createElement('form', 'creation-form');
  form.noValidate = true;

  const generalFields = createElement('div', 'creation-general');
  const catalogMessage = createElement('p', 'catalog-empty');
  catalogMessage.textContent = EMPTY_CATALOG_MESSAGE;
  catalogMessage.hidden = deps.heroCatalog.length > 0;

  const playersContainer = createElement('div', 'player-sections');
  const status = createElement('p', 'form-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const creationError = createElement('div', 'creation-error');
  creationError.setAttribute('role', 'alert');
  creationError.hidden = true;

  const actions = createElement('div', 'creation-actions');
  const createButton = createElement('button', 'create-run');
  createButton.type = 'button';
  createButton.dataset.action = 'create-run';
  createButton.textContent = CREATE_LABEL;
  actions.append(createButton, cancelButton);

  form.append(generalFields, playersContainer, status, creationError, actions);
  element.append(banner, header, form);

  function createField(
    labelText: string,
    control: HTMLElement,
    key?: CreationFieldKey,
  ): HTMLElement {
    const wrapper = createElement('div', 'creation-field');
    const label = createElement('label', 'creation-label');
    label.textContent = labelText;
    label.append(control);
    if (key !== undefined) control.dataset.fieldKey = key;

    wrapper.append(label);

    if (key !== undefined) {
      const error = createElement('p', 'field-error');
      error.dataset.fieldKey = key;
      error.setAttribute('aria-live', 'polite');
      error.hidden = true;
      wrapper.append(error);
    }

    return wrapper;
  }

  const startDateInput = document.createElement('input');
  startDateInput.type = 'date';
  startDateInput.className = 'input';
  startDateInput.dataset.field = 'start-date';
  startDateInput.value = draft.startDate;
  startDateInput.addEventListener('input', () => {
    draft = { ...draft, startDate: startDateInput.value };
    revalidateLive();
  });

  const playerCountSelect = document.createElement('select');
  playerCountSelect.className = 'select';
  playerCountSelect.dataset.field = 'player-count';
  for (let count = 1; count <= 4; count += 1) {
    const option = document.createElement('option');
    option.value = String(count);
    option.textContent = String(count);
    playerCountSelect.append(option);
  }
  playerCountSelect.value = String(draft.playerCount);
  playerCountSelect.addEventListener('change', () => {
    const count = Number(playerCountSelect.value);
    draft = resizeDraftPlayers(draft, count);
    renderPlayers();
    revalidateLive();
  });

  const campaignDifficultySelect = createDifficultySelect(
    'campaign-difficulty',
    draft.campaignDifficulty,
    (value) => {
      draft = { ...draft, campaignDifficulty: value };
    },
  );

  const scenarioDifficultySelect = createDifficultySelect(
    'scenario-difficulty',
    draft.scenarioDifficulty,
    (value) => {
      draft = { ...draft, scenarioDifficulty: value };
    },
  );

  generalFields.append(
    createField(START_DATE_LABEL, startDateInput, 'startDate'),
    createField(PLAYER_COUNT_LABEL, playerCountSelect),
    createField(CAMPAIGN_DIFFICULTY_LABEL, campaignDifficultySelect),
    createField(SCENARIO_DIFFICULTY_LABEL, scenarioDifficultySelect),
    catalogMessage,
  );

  for (const field of getCampaignCreationFields(draft.campaignId) ?? []) {
    const select = document.createElement('select');
    select.className = 'select';
    select.dataset.field = field.dataField;
    for (const choice of field.choices) {
      select.append(new Option(choice.label, choice.value));
    }
    select.value = draft.campaignOptions[field.key] ?? field.defaultValue;
    select.addEventListener('change', () => {
      draft = {
        ...draft,
        campaignOptions: { ...draft.campaignOptions, [field.key]: select.value },
      };
    });
    generalFields.append(createField(field.label, select));
  }

  function createDifficultySelect(
    fieldName: string,
    value: 'NORMAL' | 'EXPERT',
    onChange: (value: 'NORMAL' | 'EXPERT') => void,
  ): HTMLSelectElement {
    const select = document.createElement('select');
    select.className = 'select';
    select.dataset.field = fieldName;
    for (const option of DIFFICULTY_OPTIONS) {
      const element = document.createElement('option');
      element.value = option.value;
      element.textContent = option.label;
      select.append(element);
    }
    select.value = value;
    select.addEventListener('change', () => {
      onChange(select.value === 'EXPERT' ? 'EXPERT' : 'NORMAL');
    });
    return select;
  }

  function createPlayerSection(player: PlayerDraft, index: number): HTMLElement {
    const playerNumber = index + 1;
    const fieldset = createElement('fieldset', 'player-section');
    fieldset.dataset.playerNumber = String(playerNumber);

    const legend = document.createElement('legend');
    legend.textContent = `${PLAYER_LABEL} ${playerNumber}`;
    fieldset.append(legend);

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input';
    nameInput.dataset.field = 'player-name';
    nameInput.autocomplete = 'off';
    nameInput.value = player.playerName;
    nameInput.addEventListener('input', () => {
      updatePlayer(index, { playerName: nameInput.value });
      revalidateLive();
    });

    const heroSelect = document.createElement('select');
    heroSelect.className = 'select';
    heroSelect.dataset.field = 'hero';
    fillHeroOptions(heroSelect, index);
    heroSelect.addEventListener('change', () => {
      updatePlayer(index, {
        heroeId: heroSelect.value,
        aspect: null,
        secondaryAspect: null,
      });
      refreshHeroOptions();
      renderAspectControls();
      revalidateLive();
    });

    const aspectContainer = createElement('div', 'player-aspects');

    function renderAspectControls(): void {
      const current = draft.players[index];
      if (current === undefined) return;
      aspectContainer.replaceChildren(...createAspectControls(index, current));
    }

    renderAspectControls();

    fieldset.append(
      createField(
        `${PLAYER_NAME_LABEL} ${playerNumber}`,
        nameInput,
        `player${playerNumber}.playerName`,
      ),
      createField(HERO_LABEL, heroSelect, `player${playerNumber}.heroeId`),
      aspectContainer,
    );

    return fieldset;
  }

  function createAspectSelect(
    fieldName: 'aspect' | 'secondaryAspect',
    labelText: string,
    index: number,
    value: HeroAspect | null,
  ): HTMLElement {
    const playerNumber = index + 1;
    const select = document.createElement('select');
    select.className = 'select';
    select.dataset.field = fieldName;
    appendPlaceholder(select, UNSELECTED_ASPECT_LABEL);
    appendAspectOptions(select);
    select.value = value ?? '';
    select.addEventListener('change', () => {
      const next = isHeroAspect(select.value) ? select.value : null;
      const changes: Partial<PlayerDraft> =
        fieldName === 'aspect' ? { aspect: next } : { secondaryAspect: next };
      updatePlayer(index, changes);
      revalidateLive();
    });
    return createField(labelText, select, `player${playerNumber}.${fieldName}`);
  }

  function createAspectControls(index: number, player: PlayerDraft): HTMLElement[] {
    const policy = getHeroAspectPolicy(player.heroeId);
    if (policy === 'MULTIASPECT') {
      return [createAspectChip([])];
    }
    if (policy === 'DUAL_DISTINCT') {
      const primary = createAspectSelect(
        'aspect',
        `${ASPECT_LABEL} 1`,
        index,
        player.aspect,
      );
      const secondary = createAspectSelect(
        'secondaryAspect',
        `${ASPECT_LABEL} 2`,
        index,
        player.secondaryAspect,
      );
      const primarySelect = primary.querySelector<HTMLSelectElement>('select');
      const secondarySelect = secondary.querySelector<HTMLSelectElement>('select');
      if (primarySelect !== null && secondarySelect !== null) {
        const sync = (): void => syncPairedAspectOptions(primarySelect, secondarySelect);
        sync();
        primarySelect.addEventListener('change', sync);
        secondarySelect.addEventListener('change', sync);
      }
      return [primary, secondary];
    }
    return [createAspectSelect('aspect', ASPECT_LABEL, index, player.aspect)];
  }

  function appendPlaceholder(select: HTMLSelectElement, label: string): void {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = label;
    select.append(placeholder);
  }

  function fillHeroOptions(select: HTMLSelectElement, index: number): void {
    select.replaceChildren();
    appendPlaceholder(select, UNSELECTED_HERO_LABEL);
    for (const hero of heroOptionsFor(draft, index, deps.heroCatalog)) {
      const option = document.createElement('option');
      option.value = hero.heroeId;
      option.textContent = hero.heroeName;
      select.append(option);
    }
    const selected = draft.players[index]?.heroeId ?? '';
    select.value = selected;
  }

  function refreshHeroOptions(): void {
    for (const [index, section] of Array.from(playersContainer.children).entries()) {
      const select = section.querySelector<HTMLSelectElement>('[data-field="hero"]');
      if (select === null) continue;
      fillHeroOptions(select, index);
    }
  }

  function updatePlayer(index: number, changes: Partial<PlayerDraft>): void {
    const player = draft.players[index];
    if (player === undefined) return;
    const players = draft.players.map((candidate, position) =>
      position === index ? { ...player, ...changes } : candidate,
    );
    draft = { ...draft, players };
  }

  function renderPlayers(): void {
    playersContainer.replaceChildren();
    draft.players.forEach((player, index) => {
      playersContainer.append(createPlayerSection(player, index));
    });
  }

  function clearErrors(): void {
    for (const error of Array.from(element.querySelectorAll<HTMLElement>('[data-role="field-error"]'))) {
      error.textContent = '';
      error.hidden = true;
    }
    for (const control of Array.from(element.querySelectorAll<HTMLElement>('[data-field-key]'))) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
      control.classList.remove('input-error');
    }
    status.textContent = '';
  }

  function showFieldError(key: CreationFieldKey, code: CreationFieldError): void {
    const message = ERROR_MESSAGES[code];
    const error = element.querySelector<HTMLElement>(
      `[data-role="field-error"][data-field-key="${key}"]`,
    );
    if (error !== null) {
      error.textContent = message;
      error.hidden = false;
      error.id = `creation-error-${key}`;
    }
    const control = element.querySelector<HTMLElement>(`[data-field-key="${key}"]`);
    if (control !== null) {
      control.setAttribute('aria-invalid', 'true');
      control.classList.add('input-error');
      if (error !== null) control.setAttribute('aria-describedby', error.id);
    }
  }

  function renderValidation(): ReturnType<typeof validateCreationDraft> {
    const result = validateCreationDraft(draft, {
      today: deps.today,
      catalog: deps.heroCatalog,
    });

    clearErrors();

    if (result.errors.startDate !== undefined) {
      showFieldError('startDate', result.errors.startDate);
    }

    result.errors.players.forEach((playerErrors, index) => {
      const playerNumber = index + 1;
      if (playerErrors.playerName !== undefined) {
        showFieldError(`player${playerNumber}.playerName`, playerErrors.playerName);
      }
      if (playerErrors.heroeId !== undefined) {
        showFieldError(`player${playerNumber}.heroeId`, playerErrors.heroeId);
      }
      if (playerErrors.aspect !== undefined) {
        showFieldError(`player${playerNumber}.aspect`, playerErrors.aspect);
      }
      if (playerErrors.secondaryAspect !== undefined) {
        showFieldError(`player${playerNumber}.secondaryAspect`, playerErrors.secondaryAspect);
      }
    });

    if (!result.ok) {
      status.textContent = FORM_ERROR_SUMMARY;
    }

    return result;
  }

  function revalidateLive(): void {
    if (!submitted || saving) return;
    renderValidation();
  }

  function focusField(key: CreationFieldKey): void {
    const control = element.querySelector<HTMLElement>(`[data-field-key="${key}"]`);
    control?.focus();
  }

  function setSaving(next: boolean): void {
    saving = next;
    createButton.disabled = next || deps.heroCatalog.length === 0;
    form.setAttribute('aria-busy', String(next));
  }

  function clearCreationError(): void {
    creationError.hidden = true;
    creationError.replaceChildren();
  }

  function showCreationError(message: string): void {
    creationError.replaceChildren();
    creationError.hidden = false;

    const text = document.createElement('p');
    text.textContent = message;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.dataset.action = 'retry-creation';
    retry.textContent = RETRY_LABEL;
    retry.addEventListener('click', () => {
      void submit();
    });

    creationError.append(text, retry);
  }

  async function submit(): Promise<void> {
    if (saving || deps.heroCatalog.length === 0) return;

    submitted = true;
    const result = renderValidation();
    if (!result.ok) {
      if (result.firstInvalidField !== undefined) focusField(result.firstInvalidField);
      return;
    }

    clearCreationError();
    setSaving(true);

    try {
      const input = toCreateRunInput(draft, deps.heroCatalog, deps.scenarioKeys);
      const run = await createRun(deps.repository, input, {
        today: deps.today,
        counters: deps.counters,
      });
      if (!cancelled) deps.onCreated(run);
    } catch (error) {
      showCreationError(
        error instanceof RunIdSequenceExhaustedError ? EXHAUSTED_MESSAGE : CREATE_ERROR_MESSAGE,
      );
    } finally {
      setSaving(false);
    }
  }

  createButton.addEventListener('click', () => {
    void submit();
  });
  cancelButton.addEventListener('click', () => {
    cancelled = true;
    deps.onCancel();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void submit();
  });

  renderPlayers();
  setSaving(false);

  return {
    element,
    async load(): Promise<void> {
      heading.focus();
    },
  };
}
