import { afterEach, describe, expect, it, vi } from 'vitest';

import { openHealDialog } from './heal-dialog';
import type { HealConfirmOutcome } from './heal-dialog';

const EXPLANATION =
  'Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.';

function removeHealDialogs(): void {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
}

afterEach(() => {
  removeHealDialogs();
  vi.restoreAllMocks();
});

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function healDialog(): HTMLDialogElement {
  return required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
}

function createOpener(): HTMLButtonElement {
  const opener = document.createElement('button');
  opener.type = 'button';
  opener.dataset.action = 'heal';
  opener.textContent = 'Curar';
  document.body.append(opener);
  return opener;
}

function successOutcome(obligationName = 'Algoritmo de Zola'): HealConfirmOutcome {
  return { ok: true, obligationName };
}

function failureOutcome(message: string | null): HealConfirmOutcome {
  return { ok: false, message };
}

describe('campaign 001 heal dialog', () => {
  it('opens an accessible modal confirmation dialog with the title, explanation and actions', () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => Promise.resolve(successOutcome()));

    openHealDialog({ opener, confirm });

    const dialog = healDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('heal-dialog-title');
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(dialog.textContent).toContain(EXPLANATION);
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    expect(cancel.textContent).toBe('Cancelar');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');
    expect(confirmButton.textContent).toBe('Curar');
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('closes on Cancelar, Escape and the native cancel event without confirming', () => {
    const confirm = vi.fn(() => Promise.resolve(successOutcome()));

    for (const trigger of ['cancel', 'escape', 'cancel-event'] as const) {
      const opener = createOpener();
      opener.focus();
      openHealDialog({ opener, confirm });
      const dialog = healDialog();

      if (trigger === 'cancel') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else if (trigger === 'escape') {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else {
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      }

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(document.activeElement).toBe(opener);
      opener.remove();
    }

    expect(confirm).not.toHaveBeenCalled();
  });

  it('restores focus to a connected opener, then breadcrumb or view-content fallbacks', () => {
    const opener = createOpener();
    opener.focus();
    openHealDialog({ opener, confirm: () => successOutcome() });
    required<HTMLButtonElement>(healDialog(), '[data-action="cancel-heal"]').click();
    expect(document.activeElement).toBe(opener);
    opener.remove();

    const nav = document.createElement('nav');
    nav.dataset.role = 'breadcrumb';
    const trailButton = document.createElement('button');
    nav.append(trailButton);
    const detached = createOpener();
    document.body.append(nav);
    detached.focus();
    openHealDialog({ opener: detached, confirm: () => successOutcome() });
    detached.remove();
    required<HTMLButtonElement>(healDialog(), '[data-action="cancel-heal"]').click();
    expect(document.activeElement).toBe(trailButton);
    nav.remove();

    const content = document.createElement('main');
    content.dataset.role = 'view-content';
    content.tabIndex = -1;
    document.body.append(content);
    openHealDialog({ opener: null, confirm: () => successOutcome() });
    required<HTMLButtonElement>(healDialog(), '[data-action="cancel-heal"]').click();
    expect(document.activeElement).toBe(content);
    content.remove();

    openHealDialog({ opener: null, confirm: () => successOutcome() });
    const dialog = healDialog();
    expect(() =>
      required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click(),
    ).not.toThrow();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
  });

  it('disables the actions while confirming and shows the added obligation in the same dialog', async () => {
    const opener = createOpener();
    opener.focus();
    let resolveConfirm: ((outcome: HealConfirmOutcome) => void) | undefined;
    const confirm = vi.fn(
      () =>
        new Promise<HealConfirmOutcome>((resolve) => {
          resolveConfirm = resolve;
        }),
    );

    openHealDialog({ opener, confirm });
    const dialog = healDialog();
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await Promise.resolve();

    expect(confirm).toHaveBeenCalledOnce();
    expect(confirmButton.disabled).toBe(true);
    expect(cancel.disabled).toBe(true);
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    confirmButton.click();
    expect(confirm).toHaveBeenCalledOnce();

    resolveConfirm?.(successOutcome());
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(
        'Obligación añadida: Algoritmo de Zola',
      );
    });

    expect(healDialog()).toBe(dialog);
    expect(dialog.querySelector('[data-action="cancel-heal"]')).toBeNull();
    expect(dialog.querySelector('[data-action="confirm-heal"]')).toBeNull();
    const close = required<HTMLButtonElement>(dialog, '[data-action="close-heal"]');
    expect(close.textContent).toBe('Cerrar');
    expect(dialog.querySelectorAll('button')).toHaveLength(1);

    close.click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('shows the failure message in the dialog and re-enables the actions', async () => {
    const opener = createOpener();
    const confirm = vi.fn(() => failureOutcome('No se encontró el héroe en el catálogo.'));
    openHealDialog({ opener, confirm });
    const dialog = healDialog();
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-message"]').textContent).toContain(
        'No se encontró el héroe en el catálogo.',
      );
    });
    expect(dialog.isConnected).toBe(true);
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(dialog.querySelector('[data-action="close-heal"]')).toBeNull();
    expect(confirmButton.disabled).toBe(false);
    expect(cancel.disabled).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();

    confirmButton.click();
    await vi.waitFor(() => {
      expect(confirm).toHaveBeenCalledTimes(2);
    });
  });

  it('closes without showing a result when the host already reported the failure', async () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => Promise.resolve(failureOutcome(null)));

    openHealDialog({ opener, confirm });
    required<HTMLButtonElement>(healDialog(), '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.body.textContent).not.toContain('Obligación añadida:');
    expect(document.activeElement).toBe(opener);
  });
});
