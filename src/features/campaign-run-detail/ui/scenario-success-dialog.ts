import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { openThemedDialog } from '../../shared-theme/ui/themed-dialog';
import { getHeroByHeroeId } from '../data/hero-catalog';
import type { HeroLookup, ProgressError } from '../domain/scenario-progress';
import { resolveEndingHpInputs } from '../domain/scenario-progress';
import type { ScenarioOptionsHandlers } from './campaign-detail-registry';

export interface ScenarioSuccessDialogDeps {
  scenarioName: string;
  run: CampaignRun;
  opener: HTMLElement | null;
  renderOptions(
    container: HTMLElement,
    draft: CampaignRun,
    handlers: ScenarioOptionsHandlers,
  ): void;
  renderRewards?(
    container: HTMLElement,
    draft: CampaignRun,
    handlers: ScenarioOptionsHandlers,
  ): void;
  isSuccessBlocked?(draft: CampaignRun): string | undefined;
  validate?(draft: CampaignRun): string | undefined;
  endingHp?: {
    lookup?: HeroLookup;
    errorMessage(error: ProgressError): string;
  };
  confirm(draft: CampaignRun): Promise<void> | void;
}

export interface ScenarioSuccessDialogHandle {
  close(): void;
}

const TITLE_ID = 'scenario-success-dialog-title';
const INPUTS_STEP_HEADING = 'Registro del escenario';
const REWARDS_STEP_HEADING = 'Recompensas del escenario';

interface FocusSnapshot {
  tagName: string;
  dataset: Record<string, string>;
}

function captureFocus(root: HTMLElement): FocusSnapshot | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return null;
  const dataset: Record<string, string> = {};
  for (const [key, value] of Object.entries(active.dataset)) {
    if (value !== undefined) dataset[key] = value;
  }
  if (Object.keys(dataset).length === 0) return null;
  return { tagName: active.tagName, dataset };
}

function matchesSnapshot(element: HTMLElement, snapshot: FocusSnapshot): boolean {
  if (element.tagName !== snapshot.tagName) return false;
  return Object.entries(snapshot.dataset).every(
    ([key, value]) => element.dataset[key] === value,
  );
}

function restoreFocus(root: HTMLElement, snapshot: FocusSnapshot | null): void {
  if (snapshot === null) return;
  const candidates = root.querySelectorAll<HTMLElement>('input, select, textarea, button');
  for (const candidate of candidates) {
    if (!matchesSnapshot(candidate, snapshot)) continue;
    if (candidate instanceof HTMLButtonElement && candidate.disabled) continue;
    if (candidate instanceof HTMLInputElement && candidate.disabled) continue;
    if (candidate instanceof HTMLSelectElement && candidate.disabled) continue;
    if (candidate instanceof HTMLTextAreaElement && candidate.disabled) continue;
    candidate.focus();
    return;
  }
}

function findInitialControl(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('input, select, textarea, button');
}

export function openScenarioSuccessDialog(
  deps: ScenarioSuccessDialogDeps,
): ScenarioSuccessDialogHandle {
  let draft = deps.run;
  let closed = false;
  let confirming = false;
  const twoStep = deps.renderRewards !== undefined;
  let step: 'inputs' | 'rewards' = 'inputs';
  let canGoBack = false;

  const endingHpDep = deps.endingHp;
  const endingHpRaw: Record<number, string> = {};
  if (endingHpDep !== undefined) {
    const lookup = endingHpDep.lookup ?? getHeroByHeroeId;
    for (const player of draft.players) {
      const hero = lookup(player.heroeId);
      const initialHp = player.currentHp ?? hero?.heroePrintedHp;
      endingHpRaw[player.playerNumber] = initialHp === undefined ? '' : String(initialHp);
    }
  }

  const dialog = document.createElement('dialog');
  dialog.dataset.role = 'scenario-success-dialog';
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', TITLE_ID);

  const title = document.createElement('h2');
  title.id = TITLE_ID;
  title.textContent = `Superado — ${deps.scenarioName}`;
  dialog.append(title);

  const body = document.createElement('div');
  body.dataset.role = 'scenario-success-options';
  const stepContainer = document.createElement('div');
  stepContainer.dataset.role = 'scenario-success-step';
  const stepHeading = document.createElement('h3');
  stepHeading.dataset.role = 'scenario-success-step-heading';
  const rewardsBody = document.createElement('div');
  rewardsBody.dataset.role = 'scenario-success-rewards';

  if (twoStep) {
    stepContainer.dataset.step = 'inputs';
    stepHeading.textContent = INPUTS_STEP_HEADING;
    stepContainer.append(stepHeading, body);
    dialog.append(stepContainer);
  } else {
    dialog.append(body);
  }

  const messageContainer = document.createElement('div');
  messageContainer.dataset.role = 'scenario-success-message';
  dialog.append(messageContainer);

  const actions = document.createElement('div');
  actions.dataset.role = 'scenario-success-actions';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.dataset.action = 'cancel-success';
  cancelButton.textContent = 'Cancelar';
  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.dataset.action = 'confirm-success';
  confirmButton.textContent = 'Superado';
  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.dataset.action = 'next-step';
  nextButton.textContent = 'Continuar';
  const previousButton = document.createElement('button');
  previousButton.type = 'button';
  previousButton.dataset.action = 'previous-step';
  previousButton.textContent = 'Atrás';
  dialog.append(actions);

  function showMessage(message: string): void {
    messageContainer.replaceChildren();
    if (message === '') return;
    const paragraph = document.createElement('p');
    paragraph.dataset.role = 'success-blocked';
    paragraph.textContent = message;
    messageContainer.append(paragraph);
  }

  function externalBlock(): string | undefined {
    return deps.isSuccessBlocked?.(draft);
  }

  function activeGateButton(): HTMLButtonElement {
    if (!twoStep) return confirmButton;
    return step === 'inputs' ? nextButton : confirmButton;
  }

  function refreshBlocked(): void {
    const blocked = externalBlock();
    const gate = activeGateButton();
    gate.disabled = confirming || blocked !== undefined;
    if (blocked === undefined) {
      gate.removeAttribute('title');
    } else {
      gate.title = blocked;
    }
    showMessage(blocked ?? '');
  }

  const handlers: ScenarioOptionsHandlers = {
    apply(nextRun: CampaignRun): void {
      draft = nextRun;
      if (twoStep && step === 'rewards') {
        renderRewardsStep(false);
      } else {
        renderBody(false);
      }
    },
    notify(message: string): void {
      showMessage(message);
    },
  };

  function renderEndingHpFields(container: HTMLElement): void {
    if (endingHpDep === undefined) return;
    const lookup = endingHpDep.lookup ?? getHeroByHeroeId;
    const fieldset = document.createElement('fieldset');
    fieldset.dataset.role = 'ending-hp-fields';
    const legend = document.createElement('legend');
    legend.textContent = 'HP al final';
    fieldset.append(legend);
    const endingHpInstruction = document.createElement('p');
    endingHpInstruction.dataset.role = 'ending-hp-instruction';
    endingHpInstruction.textContent = 'En Experto, indica la salud restante de cada superhéroe al ganar.';
    fieldset.append(endingHpInstruction);

    for (const player of draft.players) {
      const hero = lookup(player.heroeId);
      const label = document.createElement('label');
      label.textContent = `J${player.playerNumber} — ${player.heroeName}`;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      if (hero !== undefined) input.max = String(hero.heroePrintedHp);
      input.dataset.role = 'ending-hp-input';
      input.dataset.player = String(player.playerNumber);
      input.value = endingHpRaw[player.playerNumber] ?? '';
      input.addEventListener('input', () => {
        endingHpRaw[player.playerNumber] = input.value;
      });
      label.append(input);
      fieldset.append(label);
    }

    container.append(fieldset);
  }

  function renderFooter(): void {
    actions.replaceChildren(cancelButton);
    if (!twoStep) {
      actions.append(confirmButton);
      return;
    }
    if (step === 'inputs') {
      actions.append(nextButton);
      return;
    }
    if (canGoBack) actions.append(previousButton);
    actions.append(confirmButton);
  }

  function populateBody(): void {
    body.replaceChildren();
    renderEndingHpFields(body);
    deps.renderOptions(body, draft, handlers);
  }

  function renderBody(focusInitial: boolean): void {
    const snapshot = focusInitial ? null : captureFocus(body);
    populateBody();
    refreshBlocked();
    if (focusInitial) {
      const initial = findInitialControl(body) ?? cancelButton;
      initial.focus();
    } else {
      restoreFocus(body, snapshot);
    }
  }

  function renderRewardsStep(focusInitial: boolean): void {
    const renderRewards = deps.renderRewards;
    if (renderRewards === undefined) return;
    const snapshot = focusInitial ? null : captureFocus(rewardsBody);
    rewardsBody.replaceChildren();
    renderRewards(rewardsBody, draft, handlers);
    refreshBlocked();
    if (focusInitial) {
      const initial = findInitialControl(rewardsBody) ?? cancelButton;
      initial.focus();
    } else {
      restoreFocus(rewardsBody, snapshot);
    }
  }

  function updateStepDom(): void {
    if (step === 'inputs') {
      stepContainer.dataset.step = 'inputs';
      stepHeading.textContent = INPUTS_STEP_HEADING;
      if (body.parentElement !== stepContainer) {
        stepContainer.replaceChildren(stepHeading, body);
      }
    } else {
      stepContainer.dataset.step = 'rewards';
      stepHeading.textContent = REWARDS_STEP_HEADING;
      if (rewardsBody.parentElement !== stepContainer) {
        stepContainer.replaceChildren(stepHeading, rewardsBody);
      }
    }
    renderFooter();
  }

  function renderActiveStep(focusInitial: boolean): void {
    updateStepDom();
    if (step === 'inputs') {
      renderBody(focusInitial);
    } else {
      renderRewardsStep(focusInitial);
    }
  }

  function resolveEndingHp(): boolean {
    if (endingHpDep === undefined) return true;
    const resolution = resolveEndingHpInputs(
      draft,
      endingHpRaw,
      endingHpDep.lookup ?? getHeroByHeroeId,
    );
    if (!resolution.ok) {
      showMessage(endingHpDep.errorMessage(resolution.error));
      return false;
    }
    draft = resolution.run;
    return true;
  }

  function restoreOpenerFocus(): void {
    if (deps.opener?.isConnected) {
      deps.opener.focus();
      return;
    }
    const fallbackTarget =
      document.querySelector<HTMLElement>('[data-role="breadcrumb"] button') ??
      document.querySelector<HTMLElement>('[data-role="view-content"]');
    fallbackTarget?.focus();
  }

  function close(): void {
    if (closed) return;
    closed = true;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    }
    dialog.remove();
    restoreOpenerFocus();
  }

  cancelButton.addEventListener('click', () => {
    if (confirming) return;
    close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!confirming) close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !confirming) {
      event.preventDefault();
      close();
    }
  });
  previousButton.addEventListener('click', () => {
    if (confirming || closed) return;
    step = 'inputs';
    renderActiveStep(true);
  });
  nextButton.addEventListener('click', () => {
    if (confirming || closed) return;
    if (!resolveEndingHp()) return;
    const blocked = externalBlock();
    if (blocked !== undefined) {
      refreshBlocked();
      return;
    }
    const validation = deps.validate?.(draft);
    if (validation !== undefined) {
      showMessage(validation);
      return;
    }
    step = 'rewards';
    canGoBack = true;
    renderActiveStep(true);
  });
  confirmButton.addEventListener('click', () => {
    if (confirming || closed) return;
    if (!resolveEndingHp()) return;
    const blocked = externalBlock();
    if (blocked !== undefined) {
      refreshBlocked();
      return;
    }
    const validation = deps.validate?.(draft);
    if (validation !== undefined) {
      showMessage(validation);
      return;
    }
    confirming = true;
    confirmButton.disabled = true;
    cancelButton.disabled = true;
    let pending: Promise<void>;
    try {
      pending = Promise.resolve(deps.confirm(draft));
    } catch {
      pending = Promise.resolve();
    }
    const finish = (): void => {
      confirming = false;
      close();
    };
    void pending.then(finish, finish);
  });

  openThemedDialog(dialog, deps.run.campaignId);
  if (twoStep) {
    populateBody();
    if (findInitialControl(body) === null) {
      step = 'rewards';
      canGoBack = false;
      renderActiveStep(true);
    } else {
      step = 'inputs';
      updateStepDom();
      refreshBlocked();
      const initial = findInitialControl(body) ?? cancelButton;
      initial.focus();
    }
  } else {
    renderFooter();
    renderBody(true);
  }

  return { close };
}
