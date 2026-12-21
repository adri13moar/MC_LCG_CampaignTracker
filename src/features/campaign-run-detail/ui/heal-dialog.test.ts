import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ExpertHealField } from '../domain/expert-heal';
import { openHealDialog } from './heal-dialog';
import type { HealConfirmOutcome } from './heal-dialog';

const EXPLANATION = 'Explicación sintética de campaña A.';
const RESULT_TEXT = 'Resultado sintético de campaña A.';
const FAILURE_MESSAGE = 'Mensaje de fallo sintético.';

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

function successOutcome(resultText = RESULT_TEXT): HealConfirmOutcome {
  return { ok: true, resultText };
}

function failureOutcome(message: string | null): HealConfirmOutcome {
  return { ok: false, message };
}

describe('shared heal dialog', () => {
  it('opens an accessible modal confirmation dialog with the title, explanation and actions', () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => Promise.resolve(successOutcome()));

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });

    const dialog = healDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('heal-dialog-title');
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(dialog.textContent).toContain(EXPLANATION);
    const actions = required(dialog, '[data-role="heal-actions"]');
    const cancel = required<HTMLButtonElement>(actions, '[data-action="cancel-heal"]');
    expect(cancel.textContent).toBe('Cancelar');
    const confirmButton = required<HTMLButtonElement>(actions, '[data-action="confirm-heal"]');
    expect(confirmButton.textContent).toBe('Curar');
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(dialog.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('renders arbitrary explanation and result text verbatim', async () => {
    const explanation = 'Explicación sintética de campaña A.';
    const resultText = 'Resultado sintético de campaña A.';
    const opener = createOpener();
    const confirm = vi.fn(() => Promise.resolve(successOutcome(resultText)));

    openHealDialog({ opener, campaignId: '001', explanation, confirm });
    const dialog = healDialog();

    const explanationParagraph = Array.from(dialog.querySelectorAll('p')).find(
      (paragraph) => paragraph.textContent === explanation,
    );
    expect(explanationParagraph).toBeDefined();
    expect(dialog.textContent).not.toContain('Se añadirá una obligación aleatoria');

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(resultText);
    });
    expect(dialog.querySelectorAll('[data-role="heal-result"]')).toHaveLength(1);
    expect(dialog.textContent).not.toContain('Obligación añadida');
  });

  it('closes on Cancelar, Escape and the native cancel event without confirming', () => {
    const confirm = vi.fn(() => Promise.resolve(successOutcome()));

    for (const trigger of ['cancel', 'escape', 'cancel-event'] as const) {
      const opener = createOpener();
      opener.focus();
      openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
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
    openHealDialog({
      opener,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm: () => successOutcome(),
    });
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
    openHealDialog({
      opener: detached,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm: () => successOutcome(),
    });
    detached.remove();
    required<HTMLButtonElement>(healDialog(), '[data-action="cancel-heal"]').click();
    expect(document.activeElement).toBe(trailButton);
    nav.remove();

    const content = document.createElement('main');
    content.dataset.role = 'view-content';
    content.tabIndex = -1;
    document.body.append(content);
    openHealDialog({
      opener: null,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm: () => successOutcome(),
    });
    required<HTMLButtonElement>(healDialog(), '[data-action="cancel-heal"]').click();
    expect(document.activeElement).toBe(content);
    content.remove();

    openHealDialog({
      opener: null,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm: () => successOutcome(),
    });
    const dialog = healDialog();
    expect(() =>
      required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click(),
    ).not.toThrow();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
  });

  it('disables both actions while confirming, ignores repeated clicks and shows the result once', async () => {
    const opener = createOpener();
    opener.focus();
    let resolveConfirm: ((outcome: HealConfirmOutcome) => void) | undefined;
    const confirm = vi.fn(
      () =>
        new Promise<HealConfirmOutcome>((resolve) => {
          resolveConfirm = resolve;
        }),
    );

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    const dialog = healDialog();
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await Promise.resolve();

    expect(confirm).toHaveBeenCalledOnce();
    expect(cancel.disabled).toBe(true);
    expect(confirmButton.disabled).toBe(true);
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();

    confirmButton.click();
    expect(confirm).toHaveBeenCalledOnce();

    resolveConfirm?.(successOutcome(RESULT_TEXT));
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });

    expect(dialog.querySelectorAll('[data-role="heal-result"]')).toHaveLength(1);
    expect(healDialog()).toBe(dialog);
    expect(dialog.querySelector('[data-action="cancel-heal"]')).toBeNull();
    expect(dialog.querySelector('[data-action="confirm-heal"]')).toBeNull();
    const close = required<HTMLButtonElement>(dialog, '[data-action="close-heal"]');
    expect(close.textContent).toBe('Cerrar');
    expect(dialog.querySelectorAll('button')).toHaveLength(1);
  });

  it('shows a domain failure message, re-enables the actions and clears it on retry success', async () => {
    const opener = createOpener();
    let attempts = 0;
    const confirm = vi.fn(() => {
      attempts += 1;
      return Promise.resolve(
        attempts === 1 ? failureOutcome(FAILURE_MESSAGE) : successOutcome(RESULT_TEXT),
      );
    });

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    const dialog = healDialog();
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(FAILURE_MESSAGE);
    });

    expect(dialog.isConnected).toBe(true);
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(dialog.querySelector('[data-action="close-heal"]')).toBeNull();
    expect(cancel.disabled).toBe(false);
    expect(confirmButton.disabled).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);

    confirmButton.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });

    expect(confirm).toHaveBeenCalledTimes(2);
    expect(dialog.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(dialog.querySelectorAll('[data-role="heal-result"]')).toHaveLength(1);
    expect(required<HTMLButtonElement>(dialog, '[data-action="close-heal"]').textContent).toBe(
      'Cerrar',
    );
  });

  it('closes silently when the host reports a failure with a null message', async () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => Promise.resolve(failureOutcome(null)));

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    required<HTMLButtonElement>(healDialog(), '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(document.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(document.body.textContent).not.toContain(RESULT_TEXT);
    expect(document.activeElement).toBe(opener);
  });

  it('closes silently when confirm throws synchronously', async () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => {
      throw new Error('host failure');
    });

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    required<HTMLButtonElement>(healDialog(), '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(document.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(document.body.textContent).not.toContain(RESULT_TEXT);
    expect(document.activeElement).toBe(opener);
  });

  it('closes silently when confirm rejects', async () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => Promise.reject(new Error('host failure')));

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    required<HTMLButtonElement>(healDialog(), '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(document.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(document.body.textContent).not.toContain(RESULT_TEXT);
    expect(document.activeElement).toBe(opener);
  });

  it('does not close or confirm again when cancelling while confirming', async () => {
    const opener = createOpener();
    opener.focus();
    let resolveConfirm: ((outcome: HealConfirmOutcome) => void) | undefined;
    const confirm = vi.fn(
      () =>
        new Promise<HealConfirmOutcome>((resolve) => {
          resolveConfirm = resolve;
        }),
    );

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    const dialog = healDialog();
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await Promise.resolve();
    expect(confirm).toHaveBeenCalledOnce();

    cancel.click();
    cancel.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));

    expect(document.querySelector('[data-role="heal-dialog"]')).toBe(dialog);
    expect(dialog.isConnected).toBe(true);
    expect(confirm).toHaveBeenCalledOnce();

    resolveConfirm?.(successOutcome(RESULT_TEXT));
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });
    expect(document.querySelector('[data-role="heal-dialog"]')).toBe(dialog);
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('closes the dialog and restores focus when Cerrar is activated', async () => {
    const opener = createOpener();
    opener.focus();
    const confirm = vi.fn(() => successOutcome(RESULT_TEXT));

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm });
    const dialog = healDialog();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });

    required<HTMLButtonElement>(dialog, '[data-action="close-heal"]').click();
    expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

const FIELD_OPTIONS = [
  { value: 'medicalDirector', label: 'Director médico' },
  { value: 'surveillanceDirector', label: 'Director de vigilancia' },
  { value: 'operationsDirector', label: 'Directora de operaciones' },
] as const;

function fieldControl(
  dialog: ParentNode,
  key: string,
): HTMLInputElement | HTMLSelectElement {
  return required<HTMLInputElement | HTMLSelectElement>(
    dialog,
    `[data-role="heal-fields"] [data-field="${key}"]`,
  );
}

function setFieldValue(dialog: ParentNode, key: string, value: string): void {
  const control = fieldControl(dialog, key);
  control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('shared heal dialog fields', () => {
  it.each([
    { name: 'omitted', fields: undefined },
    { name: 'empty', fields: [] as readonly ExpertHealField[] },
  ])('preserves no-field behavior when fields are $name', async ({ fields }) => {
    const opener = createOpener();
    const confirm = vi.fn(() => successOutcome());

    openHealDialog({
      opener,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm,
      ...(fields === undefined ? {} : { fields }),
    });
    const dialog = healDialog();

    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();

    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });
    expect(confirm).toHaveBeenCalledWith({});
  });

  it('renders number and select fields with labels, attributes, options and initial values', () => {
    const opener = createOpener();
    const fields: readonly ExpertHealField[] = [
      { key: 'rec', kind: 'number', label: 'REC del héroe', initialValue: '3' },
      {
        key: 'boardMember',
        kind: 'select',
        label: 'Miembro de la Junta',
        initialValue: 'surveillanceDirector',
        options: FIELD_OPTIONS,
      },
    ];

    openHealDialog({
      opener,
      campaignId: '001',
      explanation: EXPLANATION,
      confirm: () => successOutcome(),
      fields,
    });
    const dialog = healDialog();
    const container = required<HTMLElement>(dialog, '[data-role="heal-fields"]');

    const rec = required<HTMLInputElement>(container, '[data-field="rec"]');
    expect(rec.tagName).toBe('INPUT');
    expect(rec.type).toBe('number');
    expect(rec.getAttribute('step')).toBe('1');
    expect(rec.value).toBe('3');
    expect(rec.closest('label')?.textContent).toContain('REC del héroe');

    const board = required<HTMLSelectElement>(container, '[data-field="boardMember"]');
    expect(board.tagName).toBe('SELECT');
    expect(board.closest('label')?.textContent).toContain('Miembro de la Junta');
    expect(
      [...board.options].map((option) => ({
        value: option.value,
        label: option.textContent,
      })),
    ).toEqual([...FIELD_OPTIONS]);
    expect(board.value).toBe('surveillanceDirector');
  });

  it('passes collected field values as strings to confirm and removes the fields on success', async () => {
    const opener = createOpener();
    const fields: readonly ExpertHealField[] = [
      { key: 'rec', kind: 'number', label: 'REC del héroe' },
      {
        key: 'boardMember',
        kind: 'select',
        label: 'Miembro de la Junta',
        initialValue: 'medicalDirector',
        options: FIELD_OPTIONS,
      },
    ];
    const confirm = vi.fn<
      (values: Readonly<Record<string, string>>) => Promise<HealConfirmOutcome>
    >(() => Promise.resolve(successOutcome(RESULT_TEXT)));

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm, fields });
    const dialog = healDialog();

    expect(fieldControl(dialog, 'rec').value).toBe('');
    expect(fieldControl(dialog, 'boardMember').value).toBe('medicalDirector');

    setFieldValue(dialog, 'rec', '4');
    setFieldValue(dialog, 'boardMember', 'operationsDirector');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });
    expect(confirm).toHaveBeenCalledOnce();
    expect(confirm).toHaveBeenCalledWith({ rec: '4', boardMember: 'operationsDirector' });
    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();
  });

  it('keeps fields after a domain failure, reads updated values on retry and clears the message on success', async () => {
    const opener = createOpener();
    const fields: readonly ExpertHealField[] = [
      { key: 'rec', kind: 'number', label: 'REC del héroe', initialValue: '1' },
      {
        key: 'boardMember',
        kind: 'select',
        label: 'Miembro de la Junta',
        initialValue: 'medicalDirector',
        options: FIELD_OPTIONS,
      },
    ];
    let attempts = 0;
    const confirm = vi.fn<
      (values: Readonly<Record<string, string>>) => Promise<HealConfirmOutcome>
    >(() => {
      attempts += 1;
      return Promise.resolve(
        attempts === 1 ? failureOutcome(FAILURE_MESSAGE) : successOutcome(RESULT_TEXT),
      );
    });

    openHealDialog({ opener, campaignId: '001', explanation: EXPLANATION, confirm, fields });
    const dialog = healDialog();
    const confirmButton = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirmButton.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(FAILURE_MESSAGE);
    });
    expect(dialog.querySelector('[data-role="heal-fields"]')).not.toBeNull();
    expect(fieldControl(dialog, 'rec').value).toBe('1');
    expect(fieldControl(dialog, 'boardMember').value).toBe('medicalDirector');
    expect(confirm.mock.calls[0]?.[0]).toEqual({ rec: '1', boardMember: 'medicalDirector' });

    setFieldValue(dialog, 'rec', '5');
    setFieldValue(dialog, 'boardMember', 'surveillanceDirector');
    confirmButton.click();

    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_TEXT);
    });
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(confirm.mock.calls[1]?.[0]).toEqual({ rec: '5', boardMember: 'surveillanceDirector' });
    expect(dialog.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();
  });
});

describe('shared heal dialog theme', () => {
  it.each(['001', '008'])(
    'applies the campaign theme and stays under document.body for campaign %s',
    (campaignId) => {
      const opener = createOpener();
      openHealDialog({
        opener,
        campaignId,
        explanation: EXPLANATION,
        confirm: () => successOutcome(),
      });

      const dialog = healDialog();
      expect(dialog.dataset.campaign).toBe(campaignId);
      expect(dialog.dataset.theme).toBe('campaign');
      expect(dialog.parentElement).toBe(document.body);

      required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      opener.remove();
    },
  );

  it.each(['999', ''])(
    'uses the neutral theme without data-campaign for unknown campaign %j',
    (campaignId) => {
      const opener = createOpener();
      openHealDialog({
        opener,
        campaignId,
        explanation: EXPLANATION,
        confirm: () => successOutcome(),
      });

      const dialog = healDialog();
      expect(dialog.dataset.campaign).toBeUndefined();
      expect(dialog.dataset.theme).toBe('neutral');
      expect(dialog.parentElement).toBe(document.body);

      required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      opener.remove();
    },
  );
});
