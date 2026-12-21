import type { ExpertHealField, ExpertHealInput } from '../domain/expert-heal';

export type HealConfirmOutcome =
  | { ok: true; resultText: string }
  | { ok: false; message: string | null };

export interface HealDialogDeps {
  opener: HTMLElement | null;
  explanation: string;
  fields?: readonly ExpertHealField[];
  confirm(values: ExpertHealInput): Promise<HealConfirmOutcome> | HealConfirmOutcome;
}

const TITLE_ID = 'heal-dialog-title';

function restoreFocus(opener: HTMLElement | null): void {
  if (opener?.isConnected) {
    opener.focus();
    return;
  }
  const fallbackTarget =
    document.querySelector<HTMLElement>('[data-role="breadcrumb"] button') ??
    document.querySelector<HTMLElement>('[data-role="view-content"]');
  fallbackTarget?.focus();
}

function openModal(dialog: HTMLDialogElement): void {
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
}

export function openHealDialog(deps: HealDialogDeps): void {
  let closed = false;
  let confirming = false;

  const dialog = document.createElement('dialog');
  dialog.dataset.role = 'heal-dialog';
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', TITLE_ID);

  const title = document.createElement('h2');
  title.id = TITLE_ID;
  title.textContent = 'Curar';
  dialog.append(title);

  const explanation = document.createElement('p');
  explanation.textContent = deps.explanation;
  dialog.append(explanation);

  const fieldControls: { key: string; control: HTMLInputElement | HTMLSelectElement }[] = [];
  let fieldsContainer: HTMLElement | null = null;
  if (deps.fields !== undefined && deps.fields.length > 0) {
    fieldsContainer = document.createElement('div');
    fieldsContainer.dataset.role = 'heal-fields';
    for (const field of deps.fields) {
      const label = document.createElement('label');
      label.append(document.createTextNode(field.label));
      if (field.kind === 'number') {
        const input = document.createElement('input');
        input.type = 'number';
        input.step = '1';
        input.dataset.field = field.key;
        input.value = field.initialValue ?? '';
        fieldControls.push({ key: field.key, control: input });
        label.append(input);
      } else {
        const select = document.createElement('select');
        select.dataset.field = field.key;
        for (const option of field.options) {
          const element = document.createElement('option');
          element.value = option.value;
          element.textContent = option.label;
          select.append(element);
        }
        select.value = field.initialValue ?? field.options[0]?.value ?? '';
        fieldControls.push({ key: field.key, control: select });
        label.append(select);
      }
      fieldsContainer.append(label);
    }
    dialog.append(fieldsContainer);
  }

  let message: HTMLParagraphElement | null = null;

  const actions = document.createElement('div');
  actions.dataset.role = 'heal-actions';

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.dataset.action = 'cancel-heal';
  cancelButton.textContent = 'Cancelar';

  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.dataset.action = 'confirm-heal';
  confirmButton.textContent = 'Curar';

  actions.append(cancelButton, confirmButton);
  dialog.append(actions);

  function close(): void {
    if (closed) return;
    closed = true;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    }
    dialog.remove();
    restoreFocus(deps.opener);
  }

  function showMessage(text: string): void {
    if (message === null) {
      message = document.createElement('p');
      message.dataset.role = 'heal-message';
      dialog.insertBefore(message, actions);
    }
    message.textContent = text;
  }

  function showSuccess(resultText: string): void {
    message?.remove();
    message = null;
    fieldsContainer?.remove();

    const result = document.createElement('p');
    result.dataset.role = 'heal-result';
    result.textContent = resultText;
    dialog.insertBefore(result, actions);

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.dataset.action = 'close-heal';
    closeButton.textContent = 'Cerrar';
    closeButton.addEventListener('click', close);
    actions.replaceChildren(closeButton);
    closeButton.focus();
  }

  function showFailure(text: string): void {
    showMessage(text);
    cancelButton.disabled = false;
    confirmButton.disabled = false;
  }

  function handleOutcome(outcome: HealConfirmOutcome): void {
    confirming = false;
    if (outcome.ok) {
      showSuccess(outcome.resultText);
      return;
    }
    if (outcome.message === null) {
      close();
      return;
    }
    showFailure(outcome.message);
  }

  cancelButton.addEventListener('click', () => {
    if (confirming || closed) return;
    close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!confirming) close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (!confirming) close();
  });
  confirmButton.addEventListener('click', () => {
    if (confirming || closed) return;
    confirming = true;
    cancelButton.disabled = true;
    confirmButton.disabled = true;
    const values: Record<string, string> = {};
    for (const { key, control } of fieldControls) values[key] = control.value;
    let pending: Promise<HealConfirmOutcome>;
    try {
      pending = Promise.resolve(deps.confirm(values));
    } catch {
      pending = Promise.resolve({ ok: false, message: null });
    }
    void pending.then(
      (outcome) => {
        if (closed) return;
        handleOutcome(outcome);
      },
      () => {
        if (closed) return;
        handleOutcome({ ok: false, message: null });
      },
    );
  });

  openModal(dialog);
  cancelButton.focus();
}
