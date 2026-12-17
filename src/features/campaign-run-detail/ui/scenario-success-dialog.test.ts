import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { openScenarioSuccessDialog } from './scenario-success-dialog';

afterEach(() => {
  document.body.replaceChildren();
});

function baseRun(): CampaignRun {
  return makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
}

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function requiredDialog(): HTMLDialogElement {
  return required(document, '[data-role="scenario-success-dialog"]') as HTMLDialogElement;
}

describe('scenario success dialog', () => {
  it('opens an accessible native dialog with the scenario title, options and footer actions', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: trigger,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    const title = required(dialog, `#${labelledBy}`);
    expect(title.textContent).toContain('Superado');
    expect(title.textContent).toContain('Calavera');
    expect(required(dialog, '[data-action="cancel-success"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="confirm-success"]').textContent).toBe('Superado');
    expect(document.activeElement).toBe(required(dialog, '[data-role="test-option"]'));
  });

  it('focuses Cancelar when the dialog has no option controls', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Cráneo Rojo',
      run: baseRun(),
      opener: null,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });

    expect(document.activeElement).toBe(required(document, '[data-action="cancel-success"]'));
  });

  it('applies option edits to the draft, re-renders the body and restores focus', () => {
    const confirm = vi.fn(() => Promise.resolve());
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container, draft, handlers) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        input.value = draft.notes ?? '';
        input.addEventListener('change', () => {
          handlers.apply({ ...draft, notes: input.value });
        });
        container.append(input);
      },
      confirm,
    });

    const dialog = requiredDialog();
    const input = required(dialog, '[data-role="test-option"]') as HTMLInputElement;
    input.focus();
    input.value = 'edited';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    const recreated = required(dialog, '[data-role="test-option"]') as HTMLInputElement;
    expect(recreated).not.toBe(input);
    expect(recreated.value).toBe('edited');
    expect(document.activeElement).toBe(recreated);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('shows handler notifications inside the message area without closing', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container, _draft, handlers) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.role = 'notify-option';
        button.addEventListener('click', () => handlers.notify('Este aliado ya está seleccionado por otro jugador'));
        container.append(button);
      },
      confirm: vi.fn(() => Promise.resolve()),
    });

    required(document, '[data-role="notify-option"]').click();

    expect(
      required(document, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Este aliado ya está seleccionado por otro jugador');
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
  });

  it('validates the draft on confirm, shows the message and stays open without saving', async () => {
    const confirm = vi.fn(async () => {});
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container, draft, handlers) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.role = 'fix-option';
        button.addEventListener('click', () => {
          handlers.apply({ ...draft, notes: 'fixed' });
        });
        container.append(button);
      },
      validate: (draft) => (draft.notes === 'fixed' ? undefined : 'Falta un dato.'),
      confirm,
    });

    const confirmButton = required(document, '[data-action="confirm-success"]') as HTMLButtonElement;
    confirmButton.click();

    expect(confirm).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(required(document, '[data-role="success-blocked"]').textContent).toBe('Falta un dato.');

    required(document, '[data-role="fix-option"]').click();
    expect(document.querySelector('[data-role="success-blocked"]')).toBeNull();

    confirmButton.click();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ notes: 'fixed' }));
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
  });

  it('disables confirm while an external block applies and re-enables after the draft resolves it', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container, draft, handlers) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.role = 'resolve-block';
        button.addEventListener('click', () => {
          handlers.apply({ ...draft, notes: 'ready' });
        });
        container.append(button);
      },
      isSuccessBlocked: (draft) => (draft.notes === 'ready' ? undefined : 'Falta el rol.'),
      confirm: vi.fn(() => Promise.resolve()),
    });

    const confirmButton = required(document, '[data-action="confirm-success"]') as HTMLButtonElement;
    expect(confirmButton.disabled).toBe(true);
    expect(confirmButton.title).toBe('Falta el rol.');
    expect(required(document, '[data-role="success-blocked"]').textContent).toBe('Falta el rol.');

    confirmButton.click();
    expect(confirmButton.disabled).toBe(true);

    required(document, '[data-role="resolve-block"]').click();
    expect(confirmButton.disabled).toBe(false);
    expect(confirmButton.title).toBe('');
    expect(document.querySelector('[data-role="success-blocked"]')).toBeNull();
  });

  it('ignores a second confirm click while the first one is still pending', async () => {
    let resolveConfirm: (() => void) | undefined;
    const confirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: () => {},
      confirm,
    });

    const confirmButton = required(document, '[data-action="confirm-success"]') as HTMLButtonElement;
    confirmButton.click();
    confirmButton.click();

    expect(confirm).toHaveBeenCalledOnce();
    resolveConfirm?.();
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
  });

  it('closes on Cancelar and Escape and restores focus to a connected opener', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: trigger,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });
    required(document, '[data-action="cancel-success"]').click();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    trigger.focus();
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: trigger,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });
    requiredDialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on the native cancel event without saving', () => {
    const confirm = vi.fn(() => Promise.resolve());
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: () => {},
      confirm,
    });

    const event = new Event('cancel', { cancelable: true });
    requiredDialog().dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('falls back to the breadcrumb, then the view content, when the opener is gone', () => {
    const nav = document.createElement('nav');
    nav.dataset.role = 'breadcrumb';
    const trailButton = document.createElement('button');
    nav.append(trailButton);
    const trigger = document.createElement('button');
    document.body.append(nav, trigger);

    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: trigger,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });
    trigger.remove();
    required(document, '[data-action="cancel-success"]').click();
    expect(document.activeElement).toBe(trailButton);

    nav.remove();
    const content = document.createElement('main');
    content.dataset.role = 'view-content';
    content.tabIndex = -1;
    const detached = document.createElement('button');
    document.body.append(content, detached);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: detached,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });
    detached.remove();
    required(document, '[data-action="cancel-success"]').click();
    expect(document.activeElement).toBe(content);
  });
});
