export type HealConfirmOutcome =
  | { ok: true; obligationName: string }
  | { ok: false; message: string | null };

export interface HealDialogDeps {
  opener: HTMLElement | null;
  confirm(): Promise<HealConfirmOutcome> | HealConfirmOutcome;
}

const TITLE_ID = 'heal-dialog-title';
const EXPLANATION =
  'Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.';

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
  explanation.textContent = EXPLANATION;
  dialog.append(explanation);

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

  function showSuccess(obligationName: string): void {
    message?.remove();
    message = null;

    const result = document.createElement('p');
    result.dataset.role = 'heal-result';
    result.textContent = `Obligación añadida: ${obligationName}`;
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
      showSuccess(outcome.obligationName);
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
    let pending: Promise<HealConfirmOutcome>;
    try {
      pending = Promise.resolve(deps.confirm());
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
