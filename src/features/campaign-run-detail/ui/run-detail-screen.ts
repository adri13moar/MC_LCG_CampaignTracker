import type { CampaignRun, HeroAspect, PlayerData, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import { isHeroAspect } from '../../run-lifecycle/domain/aspect-catalog';
import { getHeroAspectPolicy } from '../../run-lifecycle/domain/hero-aspect-policy';
import { DIFFICULTY_LABELS, STATUS_LABELS } from '../../run-lifecycle/domain/run-labels';
import { createAspectChip } from '../../run-lifecycle/ui/aspect-chip';
import {
  appendAspectOptions,
  syncPairedAspectOptions,
} from '../../run-lifecycle/ui/aspect-options';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { withRetry } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { abandonRun, changeStatus, enterRun } from '../../run-lifecycle/domain/lifecycle';
import { formatScenarioProgress } from '../../run-lifecycle/domain/run-progress';
import { createCampaignHeader } from '../../shared-theme/ui/campaign-header';
import { applyCampaignTheme } from '../../shared-theme/theme/campaign-theme';
import { getHeroByHeroeId } from '../data/hero-catalog';
import { findScenarioKeyIssue, getCampaignScenarioDefinitions } from '../../campaign-registry/domain/campaign-scenarios';
import type { CampaignScenarioDefinition } from '../../campaign-registry/domain/campaign-scenarios';
import type { ProgressError, ScenarioResultValue } from '../domain/scenario-progress';
import {
  prepareScenarioSuccessDraft,
  recordCampaignScenarioResult,
  retryFailedScenario,
  setCampaignNotes,
  setPlayerAspects,
  setPlayerHp,
} from '../domain/scenario-progress';
import { campaignScenarioPolicy } from '../../campaign-registry/domain/campaign-policies';
import type { ReputationMilestoneEvent } from '../../campaign-004/domain/reputation';
import { createPlayerCardsFrame } from '../../player-cards/ui/player-cards-frame';
import type { PlayerCardInput } from '../../player-cards/ui/player-cards-frame';
import { getCampaignDetailExtension } from './campaign-detail-registry';
import type {
  CampaignDetailContext,
  CampaignDetailExtension,
  CampaignDetailSection,
} from './campaign-detail-registry';
import { openScenarioSuccessDialog } from './scenario-success-dialog';
import { appendExpertHealControl } from './expert-heal-control';
import { createEndingHpChips } from './ending-hp-chip';

export interface RunDetailDeps {
  runId: string;
  repository: RunRepository;
  today: string;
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

const SCENARIO_STATUS_LABELS: Readonly<Record<ScenarioEntry['status'], string>> = {
  PENDING: 'Pendiente',
  CURRENT: 'Actual',
  SUCCESSFUL: 'Superado',
  FAILED: 'Fallido',
};

const LOAD_ERROR_MESSAGE = 'No se pudo cargar la partida.';
const SAVE_ERROR_MESSAGE = 'No se pudo guardar el cambio. Inténtalo de nuevo.';
const NOT_FOUND_MESSAGE = 'Esta partida ya no existe.';
const UNSUPPORTED_MESSAGE = 'Esta campaña todavía no tiene una vista de detalle disponible.';
const INCONSISTENT_MESSAGE = 'Los escenarios guardados no coinciden con la definición de la campaña.';
const ABANDON_CONFIRMATION = '¿Abandonar esta partida? Solo podrás recuperarla desde una copia de seguridad.';
const RETRY_LABEL = 'Reintentar';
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
  let disposed = false;
  let activeExtension: CampaignDetailExtension | undefined;
  let activeSection: CampaignDetailSection | undefined;
  let activeCampaignId: string | undefined;

  function disposeActiveSection(): void {
    const section = activeSection;
    activeSection = undefined;
    activeExtension = undefined;
    activeCampaignId = undefined;
    section?.dispose();
  }
  const context: CampaignDetailContext = {
    repository: deps.repository,
    save: (next, events) => persist(next, events),
    getCurrentRun: () => state.run,
    notify: deps.notify,
    reportProgressError: (error) => reportError(error),
    confirm: deps.confirm,
    today: deps.today,
    random: Math.random,
  };

  const unsubscribeTabSync = deps.tabSync.subscribe(() => {
    void load();
  });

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
    disposeActiveSection();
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

    element.append(container);
  }

  function renderDefinitionState(
    viewState: 'unsupported' | 'inconsistent',
    message: string,
  ): void {
    disposeActiveSection();
    element.dataset.state = viewState;
    element.removeAttribute('data-error-kind');
    element.replaceChildren();

    const container = document.createElement('div');
    container.dataset.role = `${viewState}-state`;
    const text = document.createElement('p');
    text.textContent = message;
    container.append(text);
    element.append(container);
  }

  function createPlayerCards(run: CampaignRun, readOnly: boolean): HTMLElement {
    function createAspectSelect(
      region: HTMLElement,
      playerNumber: number,
      role: 'aspect' | 'aspect-secondary',
      labelText: string,
      selected: HeroAspect | undefined,
    ): HTMLSelectElement {
      const label = document.createElement('label');
      label.textContent = labelText;
      const select = document.createElement('select');
      select.dataset.role = role;
      select.dataset.player = String(playerNumber);
      appendAspectOptions(select);
      select.value = selected ?? '';
      select.disabled = readOnly;
      label.append(select);
      region.append(label);
      return select;
    }

    function appendExpertHp(header: HTMLElement, player: PlayerData): void {
      const hero = getHeroByHeroeId(player.heroeId);
      const baseHp = createField('base-hp', `HP impreso: ${hero?.heroePrintedHp ?? '—'}`);
      header.append(baseHp);

      const expertHpEditing = getCampaignDetailExtension(run.campaignId)?.expertHpEditing;
      if (expertHpEditing === 'inline') {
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
        header.append(hpLabel);
      } else {
        const currentHp = document.createElement('span');
        currentHp.dataset.role = 'current-hp';
        currentHp.dataset.player = String(player.playerNumber);
        currentHp.textContent = `HP actual: ${player.currentHp === null ? '—' : player.currentHp}`;
        header.append(currentHp);
      }
    }

    function appendAspectControls(header: HTMLElement, player: PlayerData): void {
      const heroAspectPolicy = getHeroAspectPolicy(player.heroeId);
      if (heroAspectPolicy === 'MULTIASPECT') {
        header.append(createAspectChip([]));
      } else if (heroAspectPolicy === 'DUAL_DISTINCT') {
        const primary = createAspectSelect(
          header,
          player.playerNumber,
          'aspect',
          'Aspecto 1',
          player.aspects[0],
        );
        const secondary = createAspectSelect(
          header,
          player.playerNumber,
          'aspect-secondary',
          'Aspecto 2',
          player.aspects[1],
        );
        syncPairedAspectOptions(primary, secondary);
        const updatePair = (): void => {
          const aspects = [primary.value, secondary.value].filter(isHeroAspect);
          void updateRun((current) =>
            setPlayerAspects(current, player.playerNumber, aspects),
          );
        };
        primary.addEventListener('change', updatePair);
        secondary.addEventListener('change', updatePair);
      } else {
        const aspectSelect = createAspectSelect(
          header,
          player.playerNumber,
          'aspect',
          'Aspecto',
          player.aspects[0],
        );
        aspectSelect.addEventListener('change', () => {
          const value = aspectSelect.value;
          if (!isHeroAspect(value)) return;
          void updateRun((current) =>
            setPlayerAspects(current, player.playerNumber, [value]),
          );
        });
      }
    }

    const inputs: PlayerCardInput[] = run.players.map((player) => ({
      playerNumber: player.playerNumber,
      renderHeader: (header) => {
        header.append(createField('hero-name', player.heroeName));
        if (run.campaignDifficulty === 'EXPERT') {
          appendExpertHp(header, player);
        }
        appendAspectControls(header, player);
      },
      renderBody: (body) => {
        activeSection?.appendPlayerControls?.(body, run, player, readOnly);
        appendExpertHealControl(body, run, player, readOnly, {
          apply: (next) => persist(next),
          getCurrentRun: () => state.run,
          random: context.random,
        });
      },
    }));

    return createPlayerCardsFrame(inputs);
  }

  function createScenarioList(
    run: CampaignRun,
    readOnly: boolean,
    definitions: readonly CampaignScenarioDefinition[],
  ): HTMLElement {
    const list = document.createElement('ul');
    list.dataset.role = 'scenario-list';
    const extension = getCampaignDetailExtension(run.campaignId);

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
        row.append(createEndingHpChips(run, entry.endingHp, entry.endingAspects));
      }

      if (!readOnly && entry.status === 'CURRENT') {
        const scenario5Options = extension?.scenarioResultOptions?.(run, scenario.key);
        const allowSucceed =
          scenario5Options === undefined || scenario5Options.includes('SUCCESSFUL');
        const isFinalScenario = scenario.key === definitions[definitions.length - 1]?.key;
        const defeatAllowed =
          run.campaignDifficulty === 'EXPERT' ||
          campaignScenarioPolicy(run.campaignId)?.allowNormalFinalDefeat === true;
        const allowFail =
          scenario5Options === undefined
            ? isFinalScenario && defeatAllowed
            : scenario5Options.includes('FAILED');

        if (allowSucceed) {
          const succeed = createActionButton('succeed', SUCCEED_LABEL);
          succeed.dataset.scenario = scenario.key;
          succeed.addEventListener('click', () => {
            openScenarioSuccessModal(scenario.key, scenario.name, succeed);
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
        campaignScenarioPolicy(run.campaignId)?.allowsRetry === true
      ) {
        const retry = createActionButton('retry-scenario', RETRY_LABEL);
        retry.dataset.scenario = scenario.key;
        retry.addEventListener('click', () => {
          void retryScenario(scenario.key);
        });
        row.append(retry);
      }

      activeSection?.appendScenarioControls?.(row, run, scenario.key, readOnly);

      if (entry.status === 'SUCCESSFUL') {
        const summary = document.createElement('div');
        summary.dataset.role = 'scenario-options-summary';
        activeSection?.appendScenarioSummary?.(summary, run, scenario.key);
        if (summary.childNodes.length > 0) row.append(summary);

        const rewards = document.createElement('div');
        rewards.dataset.role = 'scenario-rewards-summary';
        activeSection?.appendScenarioRewardsSummary?.(rewards, run, scenario.key);
        if (rewards.childNodes.length > 0) row.append(rewards);
      }

      list.append(row);
    }

    return list;
  }

  function openScenarioSuccessModal(
    scenarioKey: string,
    scenarioName: string,
    opener: HTMLElement,
  ): void {
    const run = state.run;
    if (run === undefined) return;
    const prepared = prepareScenarioSuccessDraft(run, scenarioKey);
    if (!prepared.ok) {
      reportError(prepared.error);
      return;
    }
    const section = activeSection;
    const extension = getCampaignDetailExtension(run.campaignId);
    const appendRewards = section?.appendScenarioRewards;
    openScenarioSuccessDialog({
      scenarioName,
      run: prepared.run,
      opener,
      renderOptions: (container, draft, handlers) => {
        section?.appendScenarioOptions?.(container, draft, scenarioKey, handlers);
      },
      renderRewards:
        section === undefined ||
        appendRewards === undefined ||
        section.hasScenarioRewards?.(prepared.run, scenarioKey) === false
          ? undefined
          : (container, draft, handlers) => {
              appendRewards.call(section, container, draft, scenarioKey, handlers);
            },
      isSuccessBlocked: (draft) => section?.isSuccessBlocked?.(draft, scenarioKey),
      validate: (draft) => section?.validateScenarioSuccess?.(draft, scenarioKey),
      endingHp:
        run.campaignDifficulty === 'EXPERT' && extension?.expertHpEditing === 'success-dialog'
          ? {
              lookup: getHeroByHeroeId,
              errorMessage: (error) => PROGRESS_ERROR_MESSAGES[error],
            }
          : undefined,
      confirm: (draft) => submitScenarioResult(scenarioKey, 'SUCCESSFUL', draft),
    });
  }

  function renderReady(): void {
    if (disposed) return;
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

    const extension = getCampaignDetailExtension(run.campaignId);
    if (extension === undefined) {
      renderDefinitionState('unsupported', UNSUPPORTED_MESSAGE);
      return;
    }

    if (
      activeExtension !== extension ||
      activeCampaignId !== run.campaignId ||
      activeSection === undefined
    ) {
      disposeActiveSection();
      activeSection = extension.createSection(context);
      activeCampaignId = run.campaignId;
    }
    activeExtension = extension;

    const { readOnly } = enterRun(run);
    element.dataset.state = 'ready';
    element.removeAttribute('data-error-kind');
    applyCampaignTheme(element, { kind: 'run-selection', campaignId: run.campaignId });
    element.replaceChildren();

    const summary = document.createElement('div');
    summary.dataset.role = 'run-summary';
    summary.append(
      createField('status', STATUS_LABELS[run.status]),
      createField('start-date', run.startDate),
      createField('difficulty', DIFFICULTY_LABELS[run.campaignDifficulty]),
      createField('player-count', String(run.playerCount)),
      createField('scenarios-completed', formatScenarioProgress(run)),
    );

    const notesLabel = document.createElement('label');
    notesLabel.textContent = 'Notas de campaña';
    const notes = document.createElement('textarea');
    notes.dataset.role = 'notes';
    notes.maxLength = 2000;
    notes.value = run.notes ?? '';
    notes.disabled = readOnly && extension.allowsTerminalNotesEdit !== true;
    notes.addEventListener('change', () => {
      void updateRun((current) => setCampaignNotes(current, notes.value));
    });
    notesLabel.append(notes);

    const actions = document.createElement('div');
    actions.dataset.role = 'detail-actions';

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
      createCampaignHeader({
        campaignName: deps.campaignName,
        coverUrl: deps.coverUrl,
        fallbackName: deps.runId,
      }),
      summary,
      createPlayerCards(run, readOnly),
    ];
    if (activeSection?.element !== undefined) {
      activeSection.render?.(run, readOnly);
      content.push(activeSection.element);
    }

    if (extension.includeScenarioList !== false) {
      content.push(createScenarioList(run, readOnly, definitions));
    }
    content.push(notesLabel, actions);
    element.append(...content);
  }

  async function persist(
    next: CampaignRun,
    milestoneEvents: readonly ReputationMilestoneEvent[] = [],
  ): Promise<boolean> {
    const extension = getCampaignDetailExtension(next.campaignId);
    const normalized = extension?.prepareSave?.(next) ?? next;
    try {
      await withRetry(() => deps.repository.put(normalized));
    } catch {
      deps.notify(SAVE_ERROR_MESSAGE);
      renderMessageState('error', SAVE_ERROR_MESSAGE, 'save');
      return false;
    }
    if (disposed) return true;
    state.run = normalized;
    renderReady();
    activeSection?.showMilestones?.(milestoneEvents);
    return true;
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

  async function submitScenarioResult(
    key: string,
    result: ScenarioResultValue,
    draftRun?: CampaignRun,
  ): Promise<void> {
    const run = draftRun ?? state.run;
    if (run === undefined) return;

    const extension = getCampaignDetailExtension(run.campaignId);
    if (extension === undefined) {
      throw new Error(`No campaign detail extension registered for ${run.campaignId}.`);
    }

    const guard = extension.scenarioResultGuard?.(run, key, result);
    if (guard !== undefined) {
      deps.notify(guard);
      return;
    }

    if (extension.submitScenarioResult !== undefined) {
      await extension.submitScenarioResult(run, key, result, context);
      return;
    }

    const outcome = recordCampaignScenarioResult(run, key, result, deps.today);
    if (!outcome.ok) {
      reportError(outcome.error);
      return;
    }
    await persist(outcome.run);
  }

  async function retryScenario(key: string): Promise<void> {
    const run = state.run;
    if (run === undefined) return;

    const extension = getCampaignDetailExtension(run.campaignId);
    if (extension === undefined) {
      throw new Error(`No campaign detail extension registered for ${run.campaignId}.`);
    }

    if (extension.retryScenario !== undefined) {
      await extension.retryScenario(run, key, context);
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
      if (next === 'IN_PROGRESS') {
        const extension = getCampaignDetailExtension(run.campaignId);
        if (extension === undefined) {
          throw new Error(`No campaign detail extension registered for ${run.campaignId}.`);
        }
        if (extension.reopenRun !== undefined) {
          await extension.reopenRun(run, context);
        } else {
          await withRetry(() => changeStatus(deps.repository, run, next, deps.today));
        }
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
    if (disposed) return;
    renderLoading();
    try {
      const loaded = await deps.repository.get(deps.runId);
      if (disposed) return;
      if (loaded === undefined) {
        state.run = undefined;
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
      disposed = true;
      unsubscribeTabSync();
      disposeActiveSection();
    },
  };
}
