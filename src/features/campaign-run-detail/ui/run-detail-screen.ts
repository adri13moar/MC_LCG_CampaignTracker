import type { CampaignRun, HeroAspect, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { withRetry } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { abandonRun, changeStatus, enterRun } from '../../run-lifecycle/domain/lifecycle';
import { applyCampaignTheme } from '../../shared-theme/theme/campaign-theme';
import { getHeroByHeroeId } from '../data/hero-catalog';
import { findScenarioKeyIssue, getCampaignScenarioDefinitions } from '../domain/scenario-definitions';
import type { CampaignScenarioDefinition } from '../domain/campaign-001-scenarios';
import type { ProgressError, ScenarioResultValue } from '../domain/scenario-progress';
import {
  recordCampaignScenarioResult,
  retryFailedScenario,
  setCampaignNotes,
  setPlayerAspect,
  setPlayerHp,
} from '../domain/scenario-progress';
import {
  appendPlayerControls,
  appendReversionControls,
  appendScenarioControls,
} from '../../campaign-001/ui/decision-controls';
import { openDraftAfterSuccess, reevaluateBasicUpgradeTier } from '../../campaign-001/domain/upgrades';

export interface RunDetailDeps {
  runId: string;
  repository: RunRepository;
  today: string;
  onBack: () => void;
  notify: (message: string) => void;
  confirm: (message: string) => boolean;
  tabSync: TabSync;
  campaignName?: string;
  coverUrl?: string;
}

export interface RunDetailScreen {
  element: HTMLElement;
  load(): Promise<void>;
  dispose(): void;
}

const RUN_STATUS_LABELS: Readonly<Record<CampaignRun['status'], string>> = {
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  ABANDONED: 'Abandonada',
  LOST: 'Derrotada',
};

const SCENARIO_STATUS_LABELS: Readonly<Record<ScenarioEntry['status'], string>> = {
  PENDING: 'Pendiente',
  CURRENT: 'Actual',
  SUCCESSFUL: 'Superado',
  FAILED: 'Fallido',
};

const DIFFICULTY_LABELS: Readonly<Record<CampaignRun['campaignDifficulty'], string>> = {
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
const ASPECT_OPTIONS: readonly HeroAspect[] = [
  'LEADERSHIP',
  'JUSTICE',
  'AGGRESSION',
  'PROTECTION',
  'POOL',
];

const LOAD_ERROR_MESSAGE = 'No se pudo cargar la partida.';
const SAVE_ERROR_MESSAGE = 'No se pudo guardar el cambio. Inténtalo de nuevo.';
const NOT_FOUND_MESSAGE = 'Esta partida ya no existe.';
const UNSUPPORTED_MESSAGE = 'Esta campaña todavía no tiene una vista de detalle disponible.';
const INCONSISTENT_MESSAGE = 'Los escenarios guardados no coinciden con la definición de la campaña.';
const ABANDON_CONFIRMATION = '¿Abandonar esta partida? Solo podrás recuperarla desde una copia de seguridad.';
const RETRY_LABEL = 'Reintentar';
const BACK_LABEL = 'Volver';
const SUCCEED_LABEL = 'Superado';
const FAIL_LABEL = 'Derrota final';
const ABANDON_LABEL = 'Abandonar';
const REOPEN_LABEL = 'Reabrir';

const PROGRESS_ERROR_MESSAGES: Readonly<Record<ProgressError, string>> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  SCENARIO_NOT_CURRENT: 'Ese escenario no está en curso.',
  SCENARIO_NOT_FAILED: 'Ese escenario no está fallido.',
  FAILED_NOT_ALLOWED: 'La derrota solo se puede registrar en el último escenario en Experto.',
  INVALID_HP: 'Los puntos de vida no son válidos.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  INVALID_ASPECT: 'El aspecto no es válido.',
  INVALID_NOTES: 'Las notas no pueden superar los 2000 caracteres.',
};

interface ScreenState {
  run: CampaignRun | undefined;
}

function createField(name: string, value: string): HTMLElement {
  const field = document.createElement('span');
  field.dataset.field = name;
  field.textContent = value;
  return field;
}

function createActionButton(action: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

export function createRunDetailScreen(deps: RunDetailDeps): RunDetailScreen {
  const element = document.createElement('section');
  element.dataset.role = 'run-detail';
  const state: ScreenState = { run: undefined };

  const unsubscribeTabSync = deps.tabSync.subscribe(() => {
    void load();
  });

  function createCampaignHeader(): HTMLElement {
    const header = document.createElement('header');
    header.dataset.role = 'campaign-header';

    if (deps.coverUrl === undefined) {
      const placeholder = document.createElement('span');
      placeholder.dataset.role = 'campaign-header-cover-placeholder';
      placeholder.dataset.field = 'cover-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.textContent = deps.campaignName ?? deps.runId;
      header.append(placeholder);
    }

    const heading = document.createElement('h1');
    heading.dataset.role = 'campaign-header-name';
    heading.dataset.field = 'campaign-name';
    heading.textContent = deps.campaignName ?? deps.runId;
    header.append(heading);
    return header;
  }

  function renderLoading(): void {
    element.dataset.state = 'loading';
    element.removeAttribute('data-error-kind');
    element.replaceChildren();

    const skeleton = document.createElement('div');
    skeleton.dataset.role = 'run-detail-skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    element.append(skeleton);
  }

  function renderMessageState(
    viewState: 'error' | 'not-found',
    message: string,
    errorKind?: 'load' | 'save',
  ): void {
    element.dataset.state = viewState;
    if (errorKind === undefined) {
      element.removeAttribute('data-error-kind');
    } else {
      element.dataset.errorKind = errorKind;
    }
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = viewState === 'error' ? 'error-state' : 'not-found-state';

    const text = document.createElement('p');
    text.textContent = message;
    container.append(text);

    if (viewState === 'error') {
      const retry = createActionButton('retry', RETRY_LABEL);
      retry.addEventListener('click', () => {
        void load();
      });
      container.append(retry);
    }

    const back = createActionButton('back', BACK_LABEL);
    back.addEventListener('click', deps.onBack);
    container.append(back);

    element.append(container);
  }

  function renderDefinitionState(
    viewState: 'unsupported' | 'inconsistent',
    message: string,
  ): void {
    element.dataset.state = viewState;
    element.removeAttribute('data-error-kind');
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = `${viewState}-state`;
    const text = document.createElement('p');
    text.textContent = message;
    const back = createActionButton('back', BACK_LABEL);
    back.addEventListener('click', deps.onBack);
    container.append(text, back);
    element.append(container);
  }

  function createPlayerPanel(run: CampaignRun, readOnly: boolean): HTMLElement {
    const panel = document.createElement('div');
    panel.dataset.role = 'player-panel';
    panel.dataset.player = String(run.playerCount);

    for (const player of run.players) {
      const entry = document.createElement('div');
      entry.dataset.role = 'player-entry';
      entry.dataset.player = String(player.playerNumber);

      const name = createField('hero-name', player.heroeName);
      entry.append(name);

      if (run.campaignDifficulty === 'EXPERT') {
        const hero = getHeroByHeroeId(player.heroeId);
        const baseHp = createField('base-hp', `HP impreso: ${hero?.heroePrintedHp ?? '—'}`);
        entry.append(baseHp);

        const hpLabel = document.createElement('label');
        hpLabel.textContent = 'HP actual';
        const hpInput = document.createElement('input');
        hpInput.type = 'number';
        hpInput.min = '0';
        hpInput.dataset.role = 'current-hp';
        hpInput.dataset.player = String(player.playerNumber);
        hpInput.value = player.currentHp === null ? '' : String(player.currentHp);
        hpInput.disabled = readOnly;
        hpInput.addEventListener('change', () => {
          const value = hpInput.value === '' ? null : Number(hpInput.value);
          void updateRun((current) => setPlayerHp(current, player.playerNumber, value));
        });
        hpLabel.append(hpInput);
        entry.append(hpLabel);
      }

      const aspectLabel = document.createElement('label');
      aspectLabel.textContent = 'Aspecto';
      const aspectSelect = document.createElement('select');
      aspectSelect.dataset.role = 'aspect';
      aspectSelect.dataset.player = String(player.playerNumber);
      for (const aspect of ASPECT_OPTIONS) {
        const option = document.createElement('option');
        option.value = aspect;
        option.textContent = ASPECT_LABELS[aspect];
        aspectSelect.append(option);
      }
      aspectSelect.value = player.aspect;
      aspectSelect.disabled = readOnly;
      aspectSelect.addEventListener('change', () => {
        void updateRun((current) =>
          setPlayerAspect(current, player.playerNumber, aspectSelect.value as HeroAspect),
        );
      });
      aspectLabel.append(aspectSelect);
      entry.append(aspectLabel);

      if (run.campaignId === '001') {
        appendPlayerControls(entry, run, player, readOnly, {
          apply: applyChange,
          notify: deps.notify,
        });
      }

      panel.append(entry);
    }

    return panel;
  }

  function createScenarioList(
    run: CampaignRun,
    readOnly: boolean,
    definitions: readonly CampaignScenarioDefinition[],
  ): HTMLElement {
    const list = document.createElement('ul');
    list.dataset.role = 'scenario-list';

    for (const scenario of definitions) {
      const entry = run.scenarios[scenario.key] ?? { status: 'PENDING' as const };
      const row = document.createElement('li');
      row.dataset.role = 'scenario-row';
      row.dataset.scenario = scenario.key;
      row.dataset.status = entry.status;

      row.append(
        createField('scenario-name', scenario.name),
        createField('scenario-status', SCENARIO_STATUS_LABELS[entry.status]),
      );

      if (run.campaignDifficulty === 'EXPERT' && entry.status === 'SUCCESSFUL' && entry.endingHp) {
        const endingHp = createField(
          'ending-hp',
          `HP al final: ${Object.entries(entry.endingHp)
            .map(([playerNumber, hp]) => `J${playerNumber} ${hp}`)
            .join(', ')}`,
        );
        endingHp.dataset.role = 'ending-hp';
        row.append(endingHp);
      }

      if (!readOnly && entry.status === 'CURRENT') {
        const succeed = createActionButton('succeed', SUCCEED_LABEL);
        succeed.dataset.scenario = scenario.key;
        succeed.addEventListener('click', () => {
          void submitScenarioResult(scenario.key, 'SUCCESSFUL');
        });
        row.append(succeed);

        const isFinalScenario = scenario.key === definitions[definitions.length - 1]?.key;
        const defeatAllowed = run.campaignId === '004' || run.campaignDifficulty === 'EXPERT';
        if (isFinalScenario && defeatAllowed) {
          const fail = createActionButton('fail', FAIL_LABEL);
          fail.dataset.scenario = scenario.key;
          fail.addEventListener('click', () => {
            void submitScenarioResult(scenario.key, 'FAILED');
          });
          row.append(fail);
        }
      }

      if (!readOnly && run.campaignId === '004' && entry.status === 'FAILED') {
        const retry = createActionButton('retry-scenario', RETRY_LABEL);
        retry.dataset.scenario = scenario.key;
        retry.addEventListener('click', () => {
          void retryScenario(scenario.key);
        });
        row.append(retry);
      }

      if (run.campaignId === '001') {
        // FR-043 is a narrow exception to FR-056: completed Scenario 4 bookkeeping
        // stays editable in a terminal run while the upgrade tier remains frozen.
        const scenarioReadOnly =
          readOnly && !(scenario.key === 'scenario4' && entry.status === 'SUCCESSFUL');
        appendScenarioControls(row, run, scenario.key, scenarioReadOnly, {
          apply: applyChange,
          notify: deps.notify,
        });
        appendReversionControls(row, run, scenario.key, {
          apply: applyChange,
          notify: deps.notify,
        });
      }

      list.append(row);
    }

    return list;
  }

  function renderReady(): void {
    const run = state.run;
    if (run === undefined) return;

    const definitions = getCampaignScenarioDefinitions(run.campaignId);
    if (definitions === undefined) {
      renderDefinitionState('unsupported', UNSUPPORTED_MESSAGE);
      return;
    }
    if (findScenarioKeyIssue(run.campaignId, Object.keys(run.scenarios)) !== undefined) {
      renderDefinitionState('inconsistent', INCONSISTENT_MESSAGE);
      return;
    }

    const { readOnly } = enterRun(run);
    element.dataset.state = 'ready';
    element.removeAttribute('data-error-kind');
    applyCampaignTheme(element, { kind: 'run-selection', campaignId: run.campaignId });
    element.replaceChildren();

    const summary = document.createElement('div');
    summary.dataset.role = 'run-summary';
    summary.append(
      createField('status', RUN_STATUS_LABELS[run.status]),
      createField('start-date', run.startDate),
      createField('difficulty', DIFFICULTY_LABELS[run.campaignDifficulty]),
      createField('player-count', String(run.playerCount)),
    );

    const notesLabel = document.createElement('label');
    notesLabel.textContent = 'Notas de campaña';
    const notes = document.createElement('textarea');
    notes.dataset.role = 'notes';
    notes.maxLength = 2000;
    notes.value = run.notes ?? '';
    notes.disabled = readOnly;
    notes.addEventListener('change', () => {
      void updateRun((current) => setCampaignNotes(current, notes.value));
    });
    notesLabel.append(notes);

    const actions = document.createElement('div');
    actions.dataset.role = 'detail-actions';
    const back = createActionButton('back', BACK_LABEL);
    back.addEventListener('click', deps.onBack);
    actions.append(back);

    if (readOnly) {
      const reopen = createActionButton('reopen', REOPEN_LABEL);
      reopen.addEventListener('click', () => {
        void changeRunStatus('IN_PROGRESS');
      });
      actions.append(reopen);
    } else {
      const abandon = createActionButton('abandon', ABANDON_LABEL);
      abandon.addEventListener('click', () => {
        void abandonCurrentRun();
      });
      actions.append(abandon);
    }

    element.append(
      createCampaignHeader(),
      summary,
      createPlayerPanel(run, readOnly),
      createScenarioList(run, readOnly, definitions),
      notesLabel,
      actions,
    );
  }

  function applyChange(next: CampaignRun): void {
    void persist(next.campaignId === '001' ? reevaluateBasicUpgradeTier(next) : next);
  }

  async function persist(next: CampaignRun): Promise<void> {
    try {
      await withRetry(() => deps.repository.put(next));
      state.run = next;
      renderReady();
    } catch {
      deps.notify(SAVE_ERROR_MESSAGE);
      renderMessageState('error', SAVE_ERROR_MESSAGE, 'save');
    }
  }

  function reportError(error: ProgressError): void {
    deps.notify(PROGRESS_ERROR_MESSAGES[error]);
  }

  async function updateRun(
    operation: (run: CampaignRun) => { ok: true; run: CampaignRun } | { ok: false; error: ProgressError },
  ): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    const result = operation(run);
    if (!result.ok) {
      reportError(result.error);
      return;
    }
    await persist(result.run);
  }

  async function submitScenarioResult(key: string, result: ScenarioResultValue): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    const outcome = recordCampaignScenarioResult(run, key, result, deps.today);
    if (!outcome.ok) {
      reportError(outcome.error);
      return;
    }
    const next = run.campaignId === '001' ? openDraftAfterSuccess(outcome.run, key) : outcome.run;
    await persist(next.campaignId === '001' ? reevaluateBasicUpgradeTier(next) : next);
  }

  async function retryScenario(key: string): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    const outcome = retryFailedScenario(run, key);
    if (!outcome.ok) {
      reportError(outcome.error);
      return;
    }
    await persist(outcome.run);
  }

  async function abandonCurrentRun(): Promise<void> {
    const run = state.run;
    if (run === undefined) return;
    if (!deps.confirm(ABANDON_CONFIRMATION)) return;

    try {
      await withRetry(() => abandonRun(deps.repository, run, deps.today));
      await load();
    } catch {
      deps.notify(SAVE_ERROR_MESSAGE);
      renderMessageState('error', SAVE_ERROR_MESSAGE, 'save');
    }
  }

  async function changeRunStatus(next: CampaignRun['status']): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    try {
      await withRetry(() => changeStatus(deps.repository, run, next, deps.today));
      await load();
    } catch {
      deps.notify(SAVE_ERROR_MESSAGE);
      renderMessageState('error', SAVE_ERROR_MESSAGE, 'save');
    }
  }

  async function load(): Promise<void> {
    renderLoading();
    try {
      const loaded = await deps.repository.get(deps.runId);
      if (loaded === undefined) {
        renderMessageState('not-found', NOT_FOUND_MESSAGE);
        return;
      }
      state.run = loaded;
      renderReady();
    } catch {
      renderMessageState('error', LOAD_ERROR_MESSAGE, 'load');
    }
  }

  return { element, load, dispose: unsubscribeTabSync };
}
