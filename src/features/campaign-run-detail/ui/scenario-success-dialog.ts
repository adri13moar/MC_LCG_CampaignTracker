import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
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
  dialog.append(body);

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
  actions.append(cancelButton, confirmButton);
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

  function refreshBlocked(): void {
    const blocked = externalBlock();
    confirmButton.disabled = confirming || blocked !== undefined;
    if (blocked === undefined) {
      confirmButton.removeAttribute('title');
    } else {
      confirmButton.title = blocked;
    }
    showMessage(blocked ?? '');
  }

  const handlers: ScenarioOptionsHandlers = {
    apply(nextRun: CampaignRun): void {
      draft = nextRun;
      renderBody(false);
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

  function renderBody(focusInitial: boolean): void {
    const snapshot = focusInitial ? null : captureFocus(body);
    body.replaceChildren();
    renderEndingHpFields(body);
    deps.renderOptions(body, draft, handlers);
    refreshBlocked();
    if (focusInitial) {
      const initial = findInitialControl(body) ?? cancelButton;
      initial.focus();
    } else {
      restoreFocus(body, snapshot);
    }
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
  confirmButton.addEventListener('click', () => {
    if (confirming || closed) return;
    if (endingHpDep !== undefined) {
      const resolution = resolveEndingHpInputs(
        draft,
        endingHpRaw,
        endingHpDep.lookup ?? getHeroByHeroeId,
      );
      if (!resolution.ok) {
        showMessage(endingHpDep.errorMessage(resolution.error));
        return;
      }
      draft = resolution.run;
    }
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

  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') {
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', '');
    }
  } else {
    dialog.setAttribute('open', '');
  }
  if (!dialog.open) dialog.setAttribute('open', '');
  renderBody(true);

  return { close };
}
