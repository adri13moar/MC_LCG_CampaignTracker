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
import { applyCampaign007Outcome, clearCampaign007Result, scenario5ResultOptions } from '../../campaign-007/domain/outcome';
import { assignMissionForScenario } from '../../campaign-007/domain/missions';
import { CAMPAIGN_007_SCENARIOS } from '../../campaign-007/data/catalogs';
import { createCampaign004ReputationSection } from '../../campaign-004/ui/campaign-004-reputation';
import { createCampaign002Section } from '../../campaign-002/ui/campaign-002-section';
import { createCampaign003Section } from '../../campaign-003/ui/campaign-003-section';
import { createCampaign005Section } from '../../campaign-005/ui/campaign-005-section';
import { createCampaign006Section } from '../../campaign-006/ui/campaign-006-section';
import { createCampaign007Section } from '../../campaign-007/ui/campaign-007-section';
import { createCampaign008Section } from '../../campaign-008/ui/campaign-008-section';
import { createCampaign010Section } from '../../campaign-010/ui/campaign-010-section';
import { reopenCampaign010Run } from '../../campaign-010/domain/kingpin';
import { campaign002ResultGuard } from '../../campaign-002/domain/scenario-data';
import { normalizeCampaign002Run } from '../../campaign-002/domain/run-fields';
import { campaignScenarioPolicy } from '../domain/scenario-policies';
import { applyReputationTransition } from '../../campaign-004/domain/reputation';
import type {
  Campaign004MutationError,
  Campaign004MutationResult,
  ReputationMilestoneEvent,
} from '../../campaign-004/domain/reputation';
import { retryCampaign004Scenario } from '../../campaign-004/domain/frontier';
import type { Campaign004FrontierResult } from '../../campaign-004/domain/frontier';
import { storeFinalReputationScoreProposal } from '../../campaign-004/domain/scenario-assets';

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

/** The scenario number of the single CURRENT scenario, if the run has one. */
function currentCampaign007ScenarioNumber(run: CampaignRun): number | undefined {
  return CAMPAIGN_007_SCENARIOS.find(
    (scenario) => run.scenarios[scenario.key]?.status === 'CURRENT',
  )?.scenarioNumber;
}

export function createRunDetailScreen(deps: RunDetailDeps): RunDetailScreen {
  const element = document.createElement('section');
  element.dataset.role = 'run-detail';
  const state: ScreenState = { run: undefined };
  const campaign004 = createCampaign004ReputationSection({
    apply: applyCampaign004Change,
    transition: applyCampaign004Frontier,
    confirm: deps.confirm,
  });
  const campaign002 = createCampaign002Section({
    save: (next) => persist(next),
    confirm: deps.confirm,
    notify: deps.notify,
  });
  const campaign003 = createCampaign003Section({
    save: (next) => persist(next),
    confirm: deps.confirm,
    notify: deps.notify,
  });
  const campaign005 = createCampaign005Section({
    save: (next) => persist(next),
    notify: deps.notify,
    random: Math.random,
  });
  const campaign006 = createCampaign006Section({
    save: (next) => persist(next),
    notify: deps.notify,
    confirm: deps.confirm,
    random: Math.random,
  });
  const campaign007 = createCampaign007Section({
    save: (next) => persist(next),
    notify: deps.notify,
    confirm: deps.confirm,
  });
  const campaign008 = createCampaign008Section({
    save: (next) => persist(next),
    notify: deps.notify,
    confirm: deps.confirm,
    random: Math.random,
  });
  const campaign010 = createCampaign010Section({
    save: (next) => persist(next),
    notify: deps.notify,
    today: deps.today,
    random: Math.random,
  });

  const unsubscribeTabSync = deps.tabSync.subscribe(() => {
    void load();
  });

  function createCampaignHeader(): HTMLElement {
    const header = document.createElement('header');
    header.dataset.role = 'campaign-header';

    const name = deps.campaignName ?? deps.runId;

    if (deps.coverUrl === undefined) {
      const placeholder = document.createElement('span');
      placeholder.dataset.role = 'campaign-header-cover-placeholder';
      placeholder.dataset.field = 'cover-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.textContent = name;
      header.append(placeholder);
    } else {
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
    }

    const heading = document.createElement('h1');
    heading.dataset.role = 'campaign-header-name';
    heading.dataset.field = 'campaign-name';
    heading.textContent = name;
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

      if (run.campaignId === '002') {
        campaign002.appendPlayerControls(entry, run, player, readOnly);
      }

      if (run.campaignId === '005') {
        campaign005.appendPlayerControls(entry, run, player, readOnly);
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
        const scenario5Options =
          run.campaignId === '007' && scenario.key === 'scenario5'
            ? scenario5ResultOptions(run)
            : undefined;
        const allowSucceed =
          scenario5Options === undefined || scenario5Options.includes('SUCCESSFUL');
        const isFinalScenario = scenario.key === definitions[definitions.length - 1]?.key;
        const defeatAllowed =
          run.campaignDifficulty === 'EXPERT' ||
          campaignScenarioPolicy(run.campaignId).allowNormalFinalDefeat;
        const allowFail =
          scenario5Options === undefined
            ? isFinalScenario && defeatAllowed
            : scenario5Options.includes('FAILED');

        if (allowSucceed) {
          const succeed = createActionButton('succeed', SUCCEED_LABEL);
          succeed.dataset.scenario = scenario.key;
          const blocked =
            run.campaignId === '005'
              ? campaign005.isSuccessBlocked(run, scenario.key)
              : run.campaignId === '006'
                ? campaign006.isSuccessBlocked(run, scenario.key)
                : run.campaignId === '008'
                  ? campaign008.isSuccessBlocked(run, scenario.key)
                  : undefined;
          succeed.disabled = blocked !== undefined;
          if (blocked !== undefined) succeed.title = blocked;
          succeed.addEventListener('click', () => {
            void submitScenarioResult(scenario.key, 'SUCCESSFUL');
          });
          row.append(succeed);
        }

        if (allowFail) {
          const fail = createActionButton('fail', FAIL_LABEL);
          fail.dataset.scenario = scenario.key;
          fail.addEventListener('click', () => {
            void submitScenarioResult(scenario.key, 'FAILED');
          });
          row.append(fail);
        }
      }

      if (
        !readOnly &&
        entry.status === 'FAILED' &&
        campaignScenarioPolicy(run.campaignId).allowsRetry
      ) {
        const retry = createActionButton('retry-scenario', RETRY_LABEL);
        retry.dataset.scenario = scenario.key;
        retry.addEventListener('click', () => {
          void retryScenario(scenario.key);
        });
        row.append(retry);
      }

      if (run.campaignId === '004') {
        campaign004.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '002') {
        campaign002.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '003') {
        campaign003.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '005') {
        campaign005.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '006') {
        campaign006.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '007') {
        campaign007.appendScenarioControls(row, run, scenario.key, readOnly);
      }

      if (run.campaignId === '008') {
        campaign008.appendScenarioControls(row, run, scenario.key, readOnly);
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
    if (run.campaignId !== '005') campaign005.dispose();
    if (run.campaignId !== '006') campaign006.dispose();
    if (run.campaignId !== '007') campaign007.dispose();
    if (run.campaignId !== '008') campaign008.dispose();
    if (run.campaignId !== '010') campaign010.dispose();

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
    notes.disabled = readOnly && run.campaignId !== '003';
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

    const content: HTMLElement[] = [
      createCampaignHeader(),
      summary,
      createPlayerPanel(run, readOnly),
    ];
    if (run.campaignId === '004') {
      campaign004.render(run, readOnly);
      content.push(campaign004.element);
    }

    if (run.campaignId === '002') {
      campaign002.render(run, readOnly);
      content.push(campaign002.element);
    }

    if (run.campaignId === '005') {
      campaign005.render(run, readOnly);
      content.push(campaign005.element);
    }

    if (run.campaignId === '006') {
      campaign006.render(run, readOnly);
      content.push(campaign006.element);
    }

    if (run.campaignId === '007') {
      campaign007.render(run, readOnly);
      content.push(campaign007.element);
    }

    if (run.campaignId === '008') {
      campaign008.render(run, readOnly);
      content.push(campaign008.element);
    }

    if (run.campaignId === '010') {
      campaign010.render(run, readOnly);
      content.push(campaign010.element);
    }

    if (run.campaignId !== '010') {
      content.push(createScenarioList(run, readOnly, definitions));
    }
    content.push(notesLabel, actions);
    element.append(...content);
  }

  function applyChange(next: CampaignRun): void {
    void persist(next.campaignId === '001' ? reevaluateBasicUpgradeTier(next) : next);
  }

  async function persist(
    next: CampaignRun,
    milestoneEvents: readonly ReputationMilestoneEvent[] = [],
  ): Promise<boolean> {
    const normalized = next.campaignId === '002' ? normalizeCampaign002Run(next) : next;
    try {
      await withRetry(() => deps.repository.put(normalized));
      state.run = normalized;
      renderReady();
      campaign004.showMilestones(milestoneEvents);
      return true;
    } catch {
      deps.notify(SAVE_ERROR_MESSAGE);
      renderMessageState('error', SAVE_ERROR_MESSAGE, 'save');
      return false;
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

  function reportCampaign004Error(error: Campaign004MutationError): void {
    const messages: Partial<Record<Campaign004MutationError, string>> = {
      RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
      UNKNOWN_SCENARIO: 'Escenario desconocido.',
      SCENARIO_NOT_CURRENT: 'Ese escenario no está en curso.',
      SCENARIO_NOT_FAILED: 'Ese escenario no está fallido.',
      INVALID_VICTORY_POINTS: 'Los puntos de Victoria deben ser un entero igual o mayor que 0.',
      UNKNOWN_COMMUNITY_CARD: 'La carta de Servicio Comunitario no es válida.',
      COMMUNITY_CARD_UNAVAILABLE: 'Esa carta ya está asignada a otro escenario.',
      COMMUNITY_CATALOG_UNAVAILABLE: 'No hay cartas de Servicio Comunitario disponibles.',
      INVALID_NIGHTMARE_COUNT: 'Pesadilla despierta debe ser un entero igual o mayor que 0.',
      UNKNOWN_VILLAIN: 'El villano no pertenece al catálogo de Asalto Siniestro.',
      VILLAIN_ALREADY_SELECTED: 'Ese villano ya está en la lista.',
      VILLAIN_LIMIT_REACHED: 'No puedes registrar más de seis villanos.',
      INVALID_FINAL_SCORE: 'La puntuación final debe ser un entero entre 0 y 25.',
      UNKNOWN_PLAYER: 'No se encontró al jugador.',
      ASSET_LOCKED: 'Esa carta todavía no está desbloqueada por la reputación.',
      ASSET_TOO_LONG: 'El nombre de la carta no puede superar los 50 caracteres.',
      SHIELD_TECH_LOCKED: 'Las Tecnologías de S.H.I.E.L.D. se desbloquean en el nivel 1.',
      SHIELD_CARD_UNAVAILABLE: 'Esa carta ya pertenece a otro jugador o no está disponible.',
      NO_OSBORN_THRESHOLD_PENDING: 'No hay ningún umbral de Tecnología de Osborn pendiente.',
      UNKNOWN_OSBORN_CARD: 'El accesorio de Osborn no es válido.',
      OSBORN_CARD_ALREADY_ADDED: 'Ese accesorio ya está registrado.',
      OSBORN_CATALOG_UNAVAILABLE: 'No hay catálogo de Tecnologías de Osborn disponible.',
      NO_SCENARIO_TO_RESET: 'No hay ningún escenario superado que reiniciar.',
      NO_SCENARIO_TO_START: 'No hay ningún escenario pendiente que empezar.',
      SCENARIO_ALREADY_CURRENT: 'Ya hay un escenario en curso.',
    };
    deps.notify(messages[error] ?? 'No se pudo aplicar el cambio de campaña.');
  }

  async function applyCampaign004Change(
    operation: (run: CampaignRun) => Campaign004MutationResult,
  ): Promise<boolean> {
    const run = state.run;
    if (run === undefined) return false;
    const outcome = operation(run);
    if (!outcome.ok) {
      reportCampaign004Error(outcome.error);
      return false;
    }
    const transition = applyReputationTransition(run, outcome.run);
    return persist(transition.run, transition.events);
  }

  async function applyCampaign004Frontier(result: Campaign004FrontierResult): Promise<boolean> {
    if (!result.ok) {
      reportCampaign004Error(result.error);
      return false;
    }
    return persist(result.run, result.events);
  }

  async function submitScenarioResult(key: string, result: ScenarioResultValue): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    if (run.campaignId === '002') {
      const guard = campaign002ResultGuard(run, key, result);
      if (guard !== undefined) {
        deps.notify('Registra los Contadores de Evasión antes de superar el escenario.');
        return;
      }
    }

    if (run.campaignId === '007' && key === 'scenario5') {
      if (!scenario5ResultOptions(run).includes(result)) {
        deps.notify(
          'El resultado del escenario 5 depende del resultado de la misión «Proteger al Profesor».',
        );
        return;
      }
    }

    const prepared = run.campaignId === '004' && key === 'scenario5' && result === 'SUCCESSFUL'
      ? storeFinalReputationScoreProposal(run)
      : run;
    const outcome = recordCampaignScenarioResult(prepared, key, result, deps.today);
    if (!outcome.ok) {
      reportError(outcome.error);
      return;
    }
    if (run.campaignId === '004') {
      const transition = applyReputationTransition(run, outcome.run);
      await persist(transition.run, transition.events);
      return;
    }
    if (run.campaignId === '007') {
      let next = applyCampaign007Outcome(outcome.run, key, result, deps.today);
      const nextScenarioNumber = currentCampaign007ScenarioNumber(next);
      if (nextScenarioNumber !== undefined) {
        const assigned = assignMissionForScenario(next, nextScenarioNumber);
        if (assigned.ok) next = assigned.run;
      }
      await persist(next);
      return;
    }
    if (
      run.campaignId === '002' ||
      run.campaignId === '003' ||
      run.campaignId === '005' ||
      run.campaignId === '006' ||
      run.campaignId === '008'
    ) {
      await persist(outcome.run);
      return;
    }

    const next = openDraftAfterSuccess(outcome.run, key);
    await persist(reevaluateBasicUpgradeTier(next));
  }

  async function retryScenario(key: string): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    if (run.campaignId === '004') {
      await applyCampaign004Frontier(retryCampaign004Scenario(run, key));
      return;
    }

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
      if (run.campaignId === '010' && next === 'IN_PROGRESS') {
        await withRetry(() => reopenCampaign010Run(deps.repository, run));
      } else if (run.campaignId === '007' && next === 'IN_PROGRESS') {
        const reopened = await withRetry(() => changeStatus(deps.repository, run, next, deps.today));
        await withRetry(() => deps.repository.put(clearCampaign007Result(reopened)));
      } else {
        await withRetry(() => changeStatus(deps.repository, run, next, deps.today));
      }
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

  return {
    element,
    load,
    dispose(): void {
      unsubscribeTabSync();
      campaign004.dispose();
      campaign002.dispose();
      campaign003.dispose();
      campaign005.dispose();
      campaign006.dispose();
      campaign007.dispose();
      campaign008.dispose();
      campaign010.dispose();
    },
  };
}
