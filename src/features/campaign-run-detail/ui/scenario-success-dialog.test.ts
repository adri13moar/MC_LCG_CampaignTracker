import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { ACTIVE_CAMPAIGN_IDS } from '../../campaign-registry/domain/campaign-ids';
import type { HeroCatalogEntry } from '../data/hero-catalog';
import type { HeroLookup, ProgressError } from '../domain/scenario-progress';
import type { ScenarioOptionsHandlers } from './campaign-detail-registry';
import { openScenarioSuccessDialog } from './scenario-success-dialog';

afterEach(() => {
  document.body.replaceChildren();
});

function baseRun(): CampaignRun {
  return makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function requiredDialog(): HTMLDialogElement {
  return required(document, '[data-role="scenario-success-dialog"]') as HTMLDialogElement;
}

const heroLookup: HeroLookup = (heroeId): HeroCatalogEntry | undefined => {
  if (heroeId === 'SMPP') {
    return {
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      heroeAlterEgo: 'Peter Parker',
      heroePrintedHp: 10,
      heroeSpecificAlly: [],
    };
  }
  if (heroeId === 'HULK') {
    return {
      heroeId: 'HULK',
      heroeName: 'Hulk',
      heroeAlterEgo: 'Bruce Banner',
      heroePrintedHp: 18,
      heroeSpecificAlly: [],
    };
  }
  return undefined;
};

function endingHpErrorMessage(error: ProgressError): string {
  return error === 'UNKNOWN_HERO'
    ? 'No se encontró el héroe en el catálogo.'
    : 'Los puntos de vida no son válidos.';
}

const endingHpDep = {
  lookup: heroLookup,
  errorMessage: endingHpErrorMessage,
};

function expertRun(
  overrides: { player1CurrentHp?: number | null; player2HeroeId?: string } = {},
): CampaignRun {
  return makeValidRun({
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    playerCount: 2,
    players: [
      {
        playerNumber: 1,
        ...makeValidExpertPlayer({
          heroeName: 'Spider-Man',
          currentHp: overrides.player1CurrentHp === undefined ? 7 : overrides.player1CurrentHp,
        }),
      },
      {
        playerNumber: 2,
        ...makeValidExpertPlayer({
          playerName: 'Luis',
          heroeId: overrides.player2HeroeId ?? 'HULK',
          heroeName: overrides.player2HeroeId === 'UNKNOWN' ? 'Héroe Desconocido' : 'Hulk',
          currentHp: 15,
        }),
      },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function endingHpInput(root: ParentNode, playerNumber: number): HTMLInputElement {
  return required(
    root,
    `[data-role="ending-hp-input"][data-player="${playerNumber}"]`,
  ) as HTMLInputElement;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function labelTextFor(input: HTMLInputElement): string {
  const wrapping = input.closest('label');
  if (wrapping !== null) return wrapping.textContent ?? '';
  if (input.id !== '') {
    const labelled = document.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`);
    if (labelled !== null) return labelled.textContent ?? '';
  }
  return '';
}

function rewardMarkerRenderer(container: HTMLElement): void {
  const marker = document.createElement('p');
  marker.dataset.role = 'test-reward';
  marker.textContent = 'Recompensa de prueba';
  container.append(marker);
}

function rewardInputRenderer(
  container: HTMLElement,
  draft: CampaignRun,
  handlers: ScenarioOptionsHandlers,
): void {
  const input = document.createElement('input');
  input.dataset.role = 'test-reward';
  input.value = draft.notes ?? '';
  input.addEventListener('change', () => {
    handlers.apply({ ...draft, notes: input.value });
  });
  container.append(input);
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

  it('renders the Expert ending HP fieldset before campaign options with per-player inputs', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      endingHp: endingHpDep,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const fieldset = required(dialog, '[data-role="ending-hp-fields"]');
    expect(fieldset.tagName).toBe('FIELDSET');
    expect(required(fieldset, 'legend').textContent).toBe('HP al final');
    const option = required(dialog, '[data-role="test-option"]');
    expect(fieldset.compareDocumentPosition(option) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const input1 = endingHpInput(fieldset, 1);
    expect(input1.type).toBe('number');
    expect(input1.min).toBe('0');
    expect(input1.max).toBe('10');
    expect(input1.value).toBe('7');
    const label1 = labelTextFor(input1);
    expect(label1).toContain('J1');
    expect(label1).toContain('Spider-Man');

    const input2 = endingHpInput(fieldset, 2);
    expect(input2.type).toBe('number');
    expect(input2.min).toBe('0');
    expect(input2.max).toBe('18');
    expect(input2.value).toBe('15');
    const label2 = labelTextFor(input2);
    expect(label2).toContain('J2');
    expect(label2).toContain('Hulk');
  });

  it('falls back to printed HP when a draft player has no carried currentHp', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun({ player1CurrentHp: null }),
      opener: null,
      renderOptions: () => {},
      endingHp: endingHpDep,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const input1 = endingHpInput(requiredDialog(), 1);
    expect(input1.value).toBe('10');
    expect(input1.max).toBe('10');
  });

  it('preserves typed HP values across campaign option re-renders', () => {
    const confirm = vi.fn(() => Promise.resolve());
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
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
      endingHp: endingHpDep,
      confirm,
    });

    const dialog = requiredDialog();
    const firstHpInput = endingHpInput(dialog, 1);
    setInputValue(firstHpInput, '4');
    const option = required(dialog, '[data-role="test-option"]') as HTMLInputElement;
    option.value = 'edited';
    option.dispatchEvent(new Event('change', { bubbles: true }));

    const recreatedHpInput = endingHpInput(dialog, 1);
    expect(recreatedHpInput).not.toBe(firstHpInput);
    expect(recreatedHpInput.value).toBe('4');
    expect(endingHpInput(dialog, 2).value).toBe('15');
    expect((required(dialog, '[data-role="test-option"]') as HTMLInputElement).value).toBe('edited');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('resolves raw HP inputs against the latest draft and clamps them on confirm', async () => {
    const confirm = vi.fn(async (draft: CampaignRun) => { void draft; });
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: (container, draft, handlers) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.role = 'apply-notes';
        button.addEventListener('click', () => handlers.apply({ ...draft, notes: 'ready' }));
        container.append(button);
      },
      endingHp: endingHpDep,
      confirm,
    });

    const dialog = requiredDialog();
    setInputValue(endingHpInput(dialog, 1), '-3');
    setInputValue(endingHpInput(dialog, 2), '99');
    required(dialog, '[data-role="apply-notes"]').click();
    required(dialog, '[data-action="confirm-success"]').click();

    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    const submitted = confirm.mock.calls[0]?.[0];
    expect(submitted?.notes).toBe('ready');
    expect(submitted?.players.map((player) => player.currentHp)).toEqual([0, 18]);
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
  });

  it('shows the mapped INVALID_HP message and stays open for empty or decimal HP input', () => {
    const confirm = vi.fn(async (draft: CampaignRun) => { void draft; });
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: () => {},
      endingHp: endingHpDep,
      confirm,
    });

    const dialog = requiredDialog();
    setInputValue(endingHpInput(dialog, 1), '');
    required(dialog, '[data-action="confirm-success"]').click();

    expect(confirm).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(dialog.open).toBe(true);
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');

    setInputValue(endingHpInput(dialog, 1), '7');
    setInputValue(endingHpInput(dialog, 2), '10.5');
    required(dialog, '[data-action="confirm-success"]').click();

    expect(confirm).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');
  });

  it('shows the mapped UNKNOWN_HERO message and does not confirm when a hero is unknown', () => {
    const confirm = vi.fn(async (draft: CampaignRun) => { void draft; });
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun({ player2HeroeId: 'UNKNOWN' }),
      opener: null,
      renderOptions: () => {},
      endingHp: endingHpDep,
      confirm,
    });

    const dialog = requiredDialog();
    setInputValue(endingHpInput(dialog, 1), '6');
    setInputValue(endingHpInput(dialog, 2), '5');
    required(dialog, '[data-action="confirm-success"]').click();

    expect(confirm).not.toHaveBeenCalled();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('No se encontró el héroe en el catálogo.');
  });

  it('omits the ending HP fieldset and inputs when the endingHp dependency is absent', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    expect(dialog.querySelector('[data-role="ending-hp-fields"]')).toBeNull();
    expect(dialog.querySelector('[data-role="ending-hp-input"]')).toBeNull();
  });

  it('renders the ending HP instruction above the fields when the endingHp dependency is supplied', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: () => {},
      endingHp: endingHpDep,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const fieldset = required(dialog, '[data-role="ending-hp-fields"]');
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="ending-hp-instruction"]',
    );
    expect(instruction.tagName).toBe('P');
    expect(instruction.textContent).toBe(
      'En Experto, indica la salud restante de cada superhéroe al ganar.',
    );
    const firstInput = endingHpInput(fieldset, 1);
    expect(
      instruction.compareDocumentPosition(firstInput) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('omits the ending HP instruction when the endingHp dependency is absent', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    expect(dialog.querySelector('[data-role="ending-hp-instruction"]')).toBeNull();
  });

  // ACTIVE_CAMPAIGN_IDS is the shared theme registry's source of truth (001–008 plus 010);
  // campaign 010 never opens this dialog in production, but its active theme still resolves here.
  it.each(ACTIVE_CAMPAIGN_IDS)(
    'applies the active campaign theme to the dialog for campaign %s',
    (campaignId) => {
      const handle = openScenarioSuccessDialog({
        scenarioName: 'Calavera',
        run: makeValidRun({ campaignId, runId: `${campaignId}-TEST-001` }),
        opener: null,
        renderOptions: () => {},
        confirm: vi.fn(() => Promise.resolve()),
      });

      const dialog = requiredDialog();
      expect(dialog.dataset.campaign).toBe(campaignId);
      expect(dialog.dataset.theme).toBe('campaign');
      expect(dialog.parentElement).toBe(document.body);
      handle.close();
    },
  );

  it('falls back to the neutral theme for an unknown campaign id', () => {
    const handle = openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: makeValidRun({ campaignId: '999', runId: '999-TEST-001' }),
      opener: null,
      renderOptions: () => {},
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    expect(dialog.dataset.campaign).toBeUndefined();
    expect(dialog.dataset.theme).toBe('neutral');
    expect(dialog.parentElement).toBe(document.body);
    handle.close();
  });

  // T001 — two-step open: heading, options body, ending HP fields, Cancelar/Continuar, no rewards.
  it('opens in two-step mode on step 1 with the inputs heading, options, ending HP and Cancelar/Continuar', () => {
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      endingHp: endingHpDep,
      renderRewards,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const step = required(dialog, '[data-role="scenario-success-step"]');
    expect(step.dataset.step).toBe('inputs');
    expect(required(step, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Registro del escenario',
    );

    const optionsBody = required(dialog, '[data-role="scenario-success-options"]');
    expect(required(optionsBody, '[data-role="test-option"]')).toBeTruthy();
    expect(required(optionsBody, '[data-role="ending-hp-fields"]')).toBeTruthy();
    expect(required(optionsBody, '[data-role="ending-hp-input"][data-player="1"]')).toBeTruthy();

    expect(required(dialog, '[data-action="cancel-success"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="next-step"]').textContent).toBe('Continuar');
    expect(dialog.querySelector('[data-action="confirm-success"]')).toBeNull();
    expect(dialog.querySelector('[data-action="previous-step"]')).toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
    expect(dialog.querySelector('[data-role="test-reward"]')).toBeNull();
    expect(renderRewards).not.toHaveBeenCalled();
  });

  // T002 — Continuar gating: invalid ending HP keeps step 1 with the existing Spanish message.
  it('keeps step 1 and shows the invalid ending HP message when Continuar is pressed', () => {
    const confirm = vi.fn(() => Promise.resolve());
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
      opener: null,
      renderOptions: () => {},
      endingHp: endingHpDep,
      renderRewards,
      confirm,
    });

    const dialog = requiredDialog();
    setInputValue(endingHpInput(dialog, 1), '');
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();

    expect(confirm).not.toHaveBeenCalled();
    expect(renderRewards).not.toHaveBeenCalled();
    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('inputs');
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]')
        .textContent,
    ).toBe('Los puntos de vida no son válidos.');
    expect(dialog.querySelector('[data-role="scenario-success-rewards"]')).toBeNull();
  });

  // T002 — Continuar gating: external block keeps step 1 and disables Continuar with its title.
  it('shows the external success block on step 1, disables Continuar and does not advance', () => {
    const confirm = vi.fn(() => Promise.resolve());
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      isSuccessBlocked: () => 'Falta el rol.',
      renderRewards,
      confirm,
    });

    const dialog = requiredDialog();
    expect(required(dialog, '[data-role="success-blocked"]').textContent).toBe('Falta el rol.');
    const next = required(dialog, '[data-action="next-step"]') as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    expect(next.title).toBe('Falta el rol.');

    next.click();
    expect(renderRewards).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('inputs');
  });

  // T002 — Continuar gating: campaign validate message keeps step 1 without advancing.
  it('shows the campaign validation message on step 1 and does not advance', () => {
    const confirm = vi.fn(() => Promise.resolve());
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      validate: () => 'Falta un dato.',
      renderRewards,
      confirm,
    });

    const dialog = requiredDialog();
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();

    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]')
        .textContent,
    ).toBe('Falta un dato.');
    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('inputs');
    expect(renderRewards).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
  });

  // T002 — valid Continuar advances to step 2 with heading, rewards region and Cancelar/Atrás/Superado.
  it('advances to step 2 with the rewards heading, reward region and Cancelar/Atrás/Superado footer', () => {
    const confirm = vi.fn(() => Promise.resolve());
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      renderRewards,
      confirm,
    });

    const dialog = requiredDialog();
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();

    const step = required(dialog, '[data-role="scenario-success-step"]');
    expect(step.dataset.step).toBe('rewards');
    expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Recompensas del escenario',
    );
    const rewardsBody = required(dialog, '[data-role="scenario-success-rewards"]');
    expect(required(rewardsBody, '[data-role="test-reward"]')).toBeTruthy();
    expect(renderRewards).toHaveBeenCalledOnce();

    expect(required(dialog, '[data-action="cancel-success"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="previous-step"]').textContent).toBe('Atrás');
    expect(required(dialog, '[data-action="confirm-success"]').textContent).toBe('Superado');
    expect(dialog.querySelector('[data-action="next-step"]')).toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-options"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  // T003 — Atrás returns to step 1 preserving draft edits.
  it('returns to step 1 from Atrás preserving option and ending HP edits', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: expertRun(),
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
      endingHp: endingHpDep,
      renderRewards: rewardMarkerRenderer,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const option = required(dialog, '[data-role="test-option"]') as HTMLInputElement;
    option.value = 'edited';
    option.dispatchEvent(new Event('change', { bubbles: true }));
    setInputValue(endingHpInput(dialog, 1), '4');

    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();
    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('rewards');

    (required(dialog, '[data-action="previous-step"]') as HTMLButtonElement).click();

    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('inputs');
    expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Registro del escenario',
    );
    expect((required(dialog, '[data-role="test-option"]') as HTMLInputElement).value).toBe(
      'edited',
    );
    expect(endingHpInput(dialog, 1).value).toBe('4');
  });

  it('moves focus into the displayed step on Continuar and Atrás', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      renderRewards: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-reward';
        container.append(input);
      },
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const option = required(dialog, '[data-role="test-option"]');
    expect(document.activeElement).toBe(option);

    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();
    const reward = required(dialog, '[data-role="test-reward"]');
    expect(document.activeElement).toBe(reward);

    (required(dialog, '[data-action="previous-step"]') as HTMLButtonElement).click();
    expect(document.activeElement).toBe(required(dialog, '[data-role="test-option"]'));
  });

  // T003 — Cancelar on step 2 and Escape on step 1 close the dialog without confirming.
  it('closes from Cancelar on step 2 and Escape on step 1 without confirming', () => {
    const confirm = vi.fn(() => Promise.resolve());
    const open = (): void => {
      openScenarioSuccessDialog({
        scenarioName: 'Calavera',
        run: baseRun(),
        opener: null,
        renderOptions: (container: HTMLElement) => {
          const input = document.createElement('input');
          input.dataset.role = 'test-option';
          container.append(input);
        },
        renderRewards: rewardMarkerRenderer,
        confirm,
      });
    };

    open();
    let dialog = requiredDialog();
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();
    required(dialog, '[data-action="cancel-success"]').click();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();

    open();
    dialog = requiredDialog();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  // T003 — without renderRewards, the single-step layout stays unchanged.
  it('keeps the single-step layout when no reward renderer is supplied', () => {
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    expect(dialog.querySelector('[data-role="scenario-success-step-heading"]')).toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-step"]')).toBeNull();
    expect(dialog.querySelector('[data-action="next-step"]')).toBeNull();
    expect(dialog.querySelector('[data-action="previous-step"]')).toBeNull();
    expect(
      required(dialog, '[data-role="scenario-success-options"] [data-role="test-option"]'),
    ).toBeTruthy();
    expect(required(dialog, '[data-action="cancel-success"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="confirm-success"]').textContent).toBe('Superado');
  });

  // T003 — step 1 with no rendered control opens directly on step 2 without Atrás.
  it('opens directly on step 2 without Atrás when step 1 renders no controls', () => {
    const renderRewards = vi.fn(rewardMarkerRenderer);
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: () => {},
      renderRewards,
      confirm: vi.fn(() => Promise.resolve()),
    });

    const dialog = requiredDialog();
    const step = required(dialog, '[data-role="scenario-success-step"]');
    expect(step.dataset.step).toBe('rewards');
    expect(required(dialog, '[data-role="scenario-success-step-heading"]').textContent).toBe(
      'Recompensas del escenario',
    );
    const rewardsBody = required(dialog, '[data-role="scenario-success-rewards"]');
    expect(required(rewardsBody, '[data-role="test-reward"]')).toBeTruthy();
    expect(renderRewards).toHaveBeenCalledOnce();
    expect(dialog.querySelector('[data-action="previous-step"]')).toBeNull();
    expect(dialog.querySelector('[data-action="next-step"]')).toBeNull();
    expect(required(dialog, '[data-action="cancel-success"]').textContent).toBe('Cancelar');
    expect(required(dialog, '[data-action="confirm-success"]').textContent).toBe('Superado');
  });

  // T004 — reward edits update only the draft; Superado confirms once with the reward edit.
  it('applies reward edits to the draft without confirming and persists once on Superado', async () => {
    const confirm = vi.fn(async (draft: CampaignRun) => {
      void draft;
    });
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      renderRewards: rewardInputRenderer,
      confirm,
    });

    const dialog = requiredDialog();
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();

    const rewardInput = required(dialog, '[data-role="test-reward"]') as HTMLInputElement;
    rewardInput.value = 'reward-choice';
    rewardInput.dispatchEvent(new Event('change', { bubbles: true }));

    expect(confirm).not.toHaveBeenCalled();
    const recreated = required(dialog, '[data-role="test-reward"]') as HTMLInputElement;
    expect(recreated).not.toBe(rewardInput);
    expect(recreated.value).toBe('reward-choice');
    expect(required(dialog, '[data-role="scenario-success-step"]').dataset.step).toBe('rewards');

    (required(dialog, '[data-action="confirm-success"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ notes: 'reward-choice' }));
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
  });

  // T004 — a rejected confirm removes the dialog and does not report success.
  it('removes the dialog and does not report success when confirm rejects', async () => {
    const confirm = vi.fn(() => Promise.reject(new Error('save failed')));
    openScenarioSuccessDialog({
      scenarioName: 'Calavera',
      run: baseRun(),
      opener: null,
      renderOptions: (container: HTMLElement) => {
        const input = document.createElement('input');
        input.dataset.role = 'test-option';
        container.append(input);
      },
      renderRewards: rewardMarkerRenderer,
      confirm,
    });

    const dialog = requiredDialog();
    (required(dialog, '[data-action="next-step"]') as HTMLButtonElement).click();
    (required(dialog, '[data-action="confirm-success"]') as HTMLButtonElement).click();

    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    });
    expect(document.querySelector('[data-role="scenario-success-message"]')).toBeNull();
    expect(document.querySelector('[data-role="success-blocked"]')).toBeNull();
  });
});
