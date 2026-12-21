import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  cloneDeep,
  makeValidExpertPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  ExpertHealField,
  ExpertHealPolicy,
  ExpertHealResult,
} from '../domain/expert-heal';
import { appendExpertHealControl } from './expert-heal-control';
import type { ExpertHealHandlers } from './expert-heal-control';

const EXPLANATION_A = 'Explicación sintética de campaña A.';
const EXPLANATION_B = 'Explicación sintética de campaña B.';
const RESULT_A = 'Resultado sintético de campaña A.';
const RESULT_B = 'Resultado sintético de campaña B.';
const DOMAIN_FAILURE = 'Fallo sintético.';
const RANDOM_VALUE = 0.42;

interface PolicyHarness {
  policy: ExpertHealPolicy;
  canHeal: ReturnType<typeof vi.fn<ExpertHealPolicy['canHeal']>>;
  explanation: ReturnType<typeof vi.fn<ExpertHealPolicy['explanation']>>;
  heal: ReturnType<typeof vi.fn<ExpertHealPolicy['heal']>>;
}

function makePolicy(
  label: 'A' | 'B',
  overrides: {
    canHeal?: ExpertHealPolicy['canHeal'];
    explanation?: ExpertHealPolicy['explanation'];
    heal?: ExpertHealPolicy['heal'];
  } = {},
): PolicyHarness {
  const canHeal = vi.fn<ExpertHealPolicy['canHeal']>(overrides.canHeal ?? (() => true));
  const explanation = vi.fn<ExpertHealPolicy['explanation']>(
    overrides.explanation ?? (() => (label === 'A' ? EXPLANATION_A : EXPLANATION_B)),
  );
  const heal = vi.fn<ExpertHealPolicy['heal']>(
    overrides.heal ??
      ((run) => ({
        ok: true,
        run: { ...run, notes: `curado-${label}` },
        resultText: label === 'A' ? RESULT_A : RESULT_B,
      })),
  );
  return {
    policy: { canHeal, explanation, heal },
    canHeal,
    explanation,
    heal,
  };
}

function expertRun(campaignId: string, overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    runId: `${campaignId}-EXPERT-001`,
    campaignId,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [
      {
        playerNumber: 1,
        ...makeValidExpertPlayer({ playerName: 'Ana', currentHp: 6 }),
      },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function makeHandlers(policies: Record<string, ExpertHealPolicy>) {
  const apply = vi.fn<ExpertHealHandlers['apply']>(async () => true);
  const random = vi.fn<() => number>(() => RANDOM_VALUE);
  const getPolicy = vi.fn<(campaignId: string) => ExpertHealPolicy | undefined>(
    (campaignId) => policies[campaignId],
  );
  const handlers: ExpertHealHandlers = { apply, random, getPolicy };
  return { handlers, apply, random, getPolicy };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function createEntry(): HTMLElement {
  const entry = document.createElement('div');
  entry.dataset.role = 'player-card';
  document.body.append(entry);
  return entry;
}

function healButton(entry: HTMLElement): HTMLButtonElement {
  return required<HTMLButtonElement>(entry, '[data-role="expert-heal-panel"] [data-action="heal"]');
}

function healDialog(): HTMLDialogElement {
  return required<HTMLDialogElement>(document, '[data-role="heal-dialog"]');
}

function openDialog(entry: HTMLElement): HTMLDialogElement {
  healButton(entry).click();
  return healDialog();
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

afterEach(() => {
  document.querySelectorAll('[data-role="heal-dialog"]').forEach((dialog) => dialog.remove());
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('shared Expert heal control', () => {
  it('renders the same shared panel and Curar button for two different campaign policies', () => {
    const policyA = makePolicy('A');
    const policyB = makePolicy('B');
    const runA = expertRun('001');
    const runB = expertRun('002');
    const entryA = createEntry();
    const entryB = createEntry();
    const handlersA = makeHandlers({ '001': policyA.policy });
    const handlersB = makeHandlers({ '002': policyB.policy });

    appendExpertHealControl(entryA, runA, runA.players[0], false, handlersA.handlers);
    appendExpertHealControl(entryB, runB, runB.players[0], false, handlersB.handlers);

    for (const entry of [entryA, entryB]) {
      const panels = entry.querySelectorAll('[data-role="expert-heal-panel"]');
      expect(panels).toHaveLength(1);
      const panel = panels[0] as HTMLElement;
      expect(panel.tagName).toBe('DIV');
      expect(entry.firstElementChild).toBe(panel);
      const buttons = panel.querySelectorAll('button');
      expect(buttons).toHaveLength(1);
      expect(panel.querySelectorAll('[data-action="heal"]')).toHaveLength(1);
      const button = buttons[0] as HTMLButtonElement;
      expect(button.type).toBe('button');
      expect(button.dataset.action).toBe('heal');
      expect(button.textContent).toBe('Curar');
      expect(button.disabled).toBe(false);
    }
    expect(entryA.innerHTML).toBe(entryB.innerHTML);

    const dialogA = openDialog(entryA);
    expect(dialogA.textContent).toContain(EXPLANATION_A);
    expect(dialogA.textContent).not.toContain(EXPLANATION_B);
    required<HTMLButtonElement>(dialogA, '[data-action="cancel-heal"]').click();

    const dialogB = openDialog(entryB);
    expect(dialogB.textContent).toContain(EXPLANATION_B);
    expect(dialogB.textContent).not.toContain(EXPLANATION_A);
  });

  it('themes the heal dialog with the run campaign when Curar opens it', () => {
    const policyB = makePolicy('B');
    const run = expertRun('002');
    const entry = createEntry();
    const { handlers } = makeHandlers({ '002': policyB.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    healButton(entry).click();

    const dialog = healDialog();
    expect(dialog.dataset.campaign).toBe('002');
    expect(dialog.dataset.theme).toBe('campaign');
  });

  it('renders a visible disabled Curar button when canHeal is false and passes the injected ports', () => {
    const policyA = makePolicy('A', { canHeal: () => false });
    const run = expertRun('001');
    const entry = createEntry();
    const { handlers, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);

    const button = healButton(entry);
    expect(button.isConnected).toBe(true);
    expect(button.textContent).toBe('Curar');
    expect(button.disabled).toBe(true);
    expect(policyA.canHeal).toHaveBeenCalledOnce();
    const call = policyA.canHeal.mock.calls[0];
    if (call === undefined) throw new Error('Expected canHeal to be called');
    const [calledRun, calledPlayerNumber, deps] = call;
    expect(calledRun).toBe(run);
    expect(calledPlayerNumber).toBe(1);
    expect(deps.random).toBe(random);
    expect(deps.heroLookup('SMPP')?.heroePrintedHp).toBe(10);
    expect(deps.heroLookup('UNKNOWN_HERO')).toBeUndefined();
  });

  it('renders nothing and does not call canHeal for Normal runs', () => {
    const policyA = makePolicy('A');
    const normalRun = makeValidRun({ campaignId: '001' });
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, normalRun, normalRun.players[0], false, handlers);

    expect(entry.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(entry.querySelector('[data-action="heal"]')).toBeNull();
    expect(entry.childNodes).toHaveLength(0);
    expect(policyA.canHeal).not.toHaveBeenCalled();
    expect(policyA.explanation).not.toHaveBeenCalled();
    expect(policyA.heal).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'read-only', readOnly: true, status: 'IN_PROGRESS' as const },
    { label: 'completed', readOnly: false, status: 'COMPLETED' as const },
    { label: 'abandoned', readOnly: false, status: 'ABANDONED' as const },
    { label: 'lost', readOnly: false, status: 'LOST' as const },
    { label: 'completed and read-only', readOnly: true, status: 'COMPLETED' as const },
  ])(
    'keeps the button visible and disabled for $label runs without opening the dialog',
    ({ readOnly, status }) => {
      const policyA = makePolicy('A');
      const run = expertRun('001', {
        status,
        endDate: status === 'IN_PROGRESS' ? null : '2026-11-19',
      });
      const entry = createEntry();
      const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

      appendExpertHealControl(entry, run, run.players[0], readOnly, handlers);

      const button = healButton(entry);
      expect(button.textContent).toBe('Curar');
      expect(button.disabled).toBe(true);

      button.click();

      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
      expect(policyA.heal).not.toHaveBeenCalled();
      expect(apply).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it.each(['999', '009', '101', '102', 'unknown', ''])(
    'renders nothing and never falls back to campaign 001 for %j',
    (campaignId) => {
      const policyA = makePolicy('A');
      const run = expertRun(campaignId);
      const entry = createEntry();
      const { handlers, apply, random, getPolicy } = makeHandlers({ '001': policyA.policy });

      appendExpertHealControl(entry, run, run.players[0], false, handlers);

      expect(entry.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
      expect(entry.querySelector('[data-action="heal"]')).toBeNull();
      expect(entry.childNodes).toHaveLength(0);
      expect(getPolicy).toHaveBeenCalledWith(campaignId);
      expect(policyA.canHeal).not.toHaveBeenCalled();
      expect(policyA.explanation).not.toHaveBeenCalled();
      expect(policyA.heal).not.toHaveBeenCalled();
      expect(apply).not.toHaveBeenCalled();
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('uses the shared registry lookup by default and renders nothing for an unknown campaign', () => {
    const run = expertRun('999');
    const entry = createEntry();
    const apply = vi.fn<ExpertHealHandlers['apply']>(async () => true);
    const random = vi.fn<() => number>(() => RANDOM_VALUE);
    const handlers: ExpertHealHandlers = { apply, random };

    appendExpertHealControl(entry, run, run.players[0], false, handlers);

    expect(entry.querySelector('[data-role="expert-heal-panel"]')).toBeNull();
    expect(entry.childNodes).toHaveLength(0);
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it('opens the confirmation dialog with the policy explanation without applying, drawing or mutating', () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const snapshot = cloneDeep(run);
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    healButton(entry).click();

    const dialog = healDialog();
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('heal-dialog-title');
    expect(required(dialog, '#heal-dialog-title').textContent).toBe('Curar');
    expect(dialog.textContent).toContain(EXPLANATION_A);
    expect(required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').textContent).toBe(
      'Cancelar',
    );
    expect(required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').textContent).toBe(
      'Curar',
    );
    const explanationCall = policyA.explanation.mock.calls[0];
    if (explanationCall === undefined) throw new Error('Expected explanation to be called');
    const [explainedRun, explainedPlayerNumber, deps] = explanationCall;
    expect(explainedRun).toBe(run);
    expect(explainedPlayerNumber).toBe(1);
    expect(deps.random).toBe(random);
    expect(deps.heroLookup('SMPP')?.heroePrintedHp).toBe(10);
    expect(policyA.heal).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(snapshot);
  });

  it('closes on Cancelar, Escape and native cancel without applying or drawing randomness', () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const snapshot = cloneDeep(run);
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });
    appendExpertHealControl(entry, run, run.players[0], false, handlers);

    for (const trigger of ['cancel-button', 'escape', 'cancel-event'] as const) {
      const dialog = openDialog(entry);
      if (trigger === 'cancel-button') {
        required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]').click();
      } else if (trigger === 'escape') {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else {
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      }
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    }

    expect(policyA.heal).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(snapshot);
  });

  it('re-reads the latest run at confirmation, applies the returned run once and shows the result after saving', async () => {
    const policyA = makePolicy('A');
    const renderRun = expertRun('001', { notes: 'render-time' });
    const latestRun = expertRun('001', { notes: 'latest-tab-update' });
    const nextRun = { ...latestRun, notes: 'healed-latest' };
    policyA.heal.mockReturnValue({ ok: true, run: nextRun, resultText: RESULT_A });
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });
    const getCurrentRun = vi.fn<() => CampaignRun>(() => latestRun);
    handlers.getCurrentRun = getCurrentRun;
    const pendingSave = deferred<boolean>();
    apply.mockImplementation(() => pendingSave.promise);

    appendExpertHealControl(entry, renderRun, renderRun.players[0], false, handlers);
    const dialog = openDialog(entry);
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(apply).toHaveBeenCalledWith(nextRun);
    });
    const healCall = policyA.heal.mock.calls[0];
    if (healCall === undefined) throw new Error('Expected heal to be called');
    const [healedRun, healedPlayerNumber, deps] = healCall;
    expect(healedRun).toBe(latestRun);
    expect(healedRun).not.toBe(renderRun);
    expect(healedPlayerNumber).toBe(renderRun.players[0].playerNumber);
    expect(deps.random).toBe(random);
    expect(getCurrentRun).toHaveBeenCalled();
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(dialog.querySelector('[data-action="close-heal"]')).toBeNull();

    pendingSave.resolve(true);
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_A);
    });
    expect(document.querySelector('[data-role="heal-dialog"]')).toBe(dialog);
    expect(dialog.querySelectorAll('[data-role="heal-result"]')).toHaveLength(1);
    expect(dialog.querySelector('[data-action="confirm-heal"]')).toBeNull();
    expect(dialog.querySelector('[data-action="cancel-heal"]')).toBeNull();
    const close = required<HTMLButtonElement>(dialog, '[data-action="close-heal"]');
    expect(close.textContent).toBe('Cerrar');
    expect(apply).toHaveBeenCalledOnce();
  });

  it.each([
    { name: 'returns undefined', getCurrentRun: () => undefined },
    { name: 'is omitted', getCurrentRun: undefined },
  ])(
    'falls back to the render-time run when getCurrentRun $name',
    async ({ getCurrentRun }) => {
      const policyA = makePolicy('A');
      const renderRun = expertRun('001', { notes: 'render-time' });
      const nextRun = { ...renderRun, notes: 'healed' };
      policyA.heal.mockReturnValue({ ok: true, run: nextRun, resultText: RESULT_A });
      const entry = createEntry();
      const { handlers, apply } = makeHandlers({ '001': policyA.policy });
      if (getCurrentRun !== undefined) handlers.getCurrentRun = getCurrentRun;

      appendExpertHealControl(entry, renderRun, renderRun.players[0], false, handlers);
      const dialog = openDialog(entry);
      required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

      await vi.waitFor(() => {
        expect(apply).toHaveBeenCalledWith(nextRun);
      });
      const healCall = policyA.heal.mock.calls[0];
      if (healCall === undefined) throw new Error('Expected heal to be called');
      expect(healCall[0]).toBe(renderRun);
      expect(apply).toHaveBeenCalledOnce();
      await vi.waitFor(() => {
        expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_A);
      });
    },
  );

  it('closes without success UI when apply resolves false', async () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const snapshot = cloneDeep(run);
    const nextRun = { ...run, notes: 'healed' };
    policyA.heal.mockReturnValue({ ok: true, run: nextRun, resultText: RESULT_A });
    const entry = createEntry();
    const { handlers, apply } = makeHandlers({ '001': policyA.policy });
    apply.mockImplementation(async () => false);

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    const dialog = openDialog(entry);
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-role="heal-dialog"]')).toBeNull();
    });
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith(nextRun);
    expect(document.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(document.querySelector('[data-role="heal-message"]')).toBeNull();
    expect(document.body.textContent).not.toContain(RESULT_A);
    expect(run).toEqual(snapshot);
  });

  it('shows a domain failure message, leaves the run unchanged and re-enables the actions for retry', async () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const snapshot = cloneDeep(run);
    const nextRun = { ...run, notes: 'healed-after-retry' };
    let attempts = 0;
    policyA.heal.mockImplementation((): ExpertHealResult => {
      attempts += 1;
      return attempts === 1
        ? { ok: false, message: DOMAIN_FAILURE }
        : { ok: true, run: nextRun, resultText: RESULT_A };
    });
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    const dialog = openDialog(entry);
    const cancel = required<HTMLButtonElement>(dialog, '[data-action="cancel-heal"]');
    const confirm = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirm.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(DOMAIN_FAILURE);
    });
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(snapshot);
    expect(dialog.querySelector('[data-role="heal-result"]')).toBeNull();
    expect(cancel.disabled).toBe(false);
    expect(confirm.disabled).toBe(false);

    confirm.click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_A);
    });
    expect(policyA.heal).toHaveBeenCalledTimes(2);
    expect(apply).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledWith(nextRun);
    expect(random).not.toHaveBeenCalled();
  });

  it('refuses at confirmation without drawing randomness, applying or mutating the run', async () => {
    const policyA = makePolicy('A', {
      heal: () => ({ ok: false, message: DOMAIN_FAILURE }),
    });
    const run = expertRun('001');
    const snapshot = cloneDeep(run);
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });
    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    expect(random).not.toHaveBeenCalled();

    const firstDialog = openDialog(entry);
    expect(random).not.toHaveBeenCalled();
    required<HTMLButtonElement>(firstDialog, '[data-action="cancel-heal"]').click();
    expect(random).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();

    const dialog = openDialog(entry);
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-message"]').textContent).toBe(DOMAIN_FAILURE);
    });

    expect(random).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(run).toEqual(snapshot);
    const healCall = policyA.heal.mock.calls[0];
    if (healCall === undefined) throw new Error('Expected heal to be called');
    expect(healCall[2].random).toBe(random);
  });

  it('calls apply once and shows one result when Curar is confirmed repeatedly while pending', async () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const nextRun = { ...run, notes: 'healed-once' };
    policyA.heal.mockReturnValue({ ok: true, run: nextRun, resultText: RESULT_A });
    const entry = createEntry();
    const { handlers, apply } = makeHandlers({ '001': policyA.policy });
    const pendingSave = deferred<boolean>();
    apply.mockImplementation(() => pendingSave.promise);

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    const dialog = openDialog(entry);
    const confirm = required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]');

    confirm.click();
    await vi.waitFor(() => {
      expect(apply).toHaveBeenCalledOnce();
    });
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(confirm.disabled).toBe(true);

    confirm.click();
    confirm.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();

    pendingSave.resolve(true);
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_A);
    });
    expect(dialog.querySelectorAll('[data-role="heal-result"]')).toHaveLength(1);
    expect(policyA.heal).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
  });
});

describe('shared Expert heal control fields', () => {
  const FIELD_OPTIONS = [
    { value: 'medicalDirector', label: 'Director médico' },
    { value: 'surveillanceDirector', label: 'Director de vigilancia' },
    { value: 'operationsDirector', label: 'Directora de operaciones' },
  ] as const;

  function setControlValue(
    dialog: ParentNode,
    key: string,
    value: string,
  ): void {
    const control = required<HTMLInputElement | HTMLSelectElement>(
      dialog,
      `[data-role="heal-fields"] [data-field="${key}"]`,
    );
    control.value = value;
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }

  it('calls policy.fields with the run, player and deps and passes the fields to the dialog', () => {
    const policyA = makePolicy('A');
    const fields = vi.fn<NonNullable<ExpertHealPolicy['fields']>>(() => [
      { key: 'rec', kind: 'number', label: 'REC del héroe' },
      {
        key: 'boardMember',
        kind: 'select',
        label: 'Miembro de la Junta',
        initialValue: 'medicalDirector',
        options: FIELD_OPTIONS,
      },
    ]);
    policyA.policy.fields = fields;
    const run = expertRun('008');
    const snapshot = structuredClone(run);
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '008': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    expect(fields).not.toHaveBeenCalled();

    healButton(entry).click();
    const dialog = healDialog();
    expect(fields).toHaveBeenCalledOnce();
    const fieldsCall = fields.mock.calls[0];
    if (fieldsCall === undefined) throw new Error('Expected fields to be called');
    const [fieldsRun, fieldsPlayerNumber, fieldsDeps] = fieldsCall;
    expect(fieldsRun).toBe(run);
    expect(fieldsPlayerNumber).toBe(1);
    expect(fieldsDeps.random).toBe(random);
    expect(fieldsDeps.heroLookup('SMPP')?.heroePrintedHp).toBe(10);

    const rec = required<HTMLInputElement>(
      dialog,
      '[data-role="heal-fields"] [data-field="rec"]',
    );
    expect(rec.type).toBe('number');
    expect(rec.closest('label')?.textContent).toContain('REC del héroe');
    const board = required<HTMLSelectElement>(
      dialog,
      '[data-role="heal-fields"] [data-field="boardMember"]',
    );
    expect([...board.options].map((option) => option.value)).toEqual(
      FIELD_OPTIONS.map((option) => option.value),
    );
    expect(board.value).toBe('medicalDirector');

    expect(run).toEqual(snapshot);
    expect(policyA.heal).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();
  });

  it('passes collected dialog field values to policy.heal as the fourth argument', async () => {
    const policyA = makePolicy('A');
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
    policyA.policy.fields = vi.fn<NonNullable<ExpertHealPolicy['fields']>>(() => fields);
    const run = expertRun('001');
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    const dialog = openDialog(entry);
    setControlValue(dialog, 'rec', '4');
    setControlValue(dialog, 'boardMember', 'operationsDirector');
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(apply).toHaveBeenCalledOnce();
    });
    const healCall = policyA.heal.mock.calls[0];
    if (healCall === undefined) throw new Error('Expected heal to be called');
    expect(healCall[0]).toBe(run);
    expect(healCall[1]).toBe(1);
    expect(healCall[2].random).toBe(random);
    expect(healCall[3]).toEqual({ rec: '4', boardMember: 'operationsDirector' });
    expect(apply).toHaveBeenCalledOnce();
    expect(random).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(required(dialog, '[data-role="heal-result"]').textContent).toBe(RESULT_A);
    });
  });

  it('passes an empty object to policy.heal when the policy declares no fields', async () => {
    const policyA = makePolicy('A');
    const run = expertRun('001');
    const entry = createEntry();
    const { handlers, apply, random } = makeHandlers({ '001': policyA.policy });

    appendExpertHealControl(entry, run, run.players[0], false, handlers);
    const dialog = openDialog(entry);
    expect(dialog.querySelector('[data-role="heal-fields"]')).toBeNull();
    required<HTMLButtonElement>(dialog, '[data-action="confirm-heal"]').click();

    await vi.waitFor(() => {
      expect(apply).toHaveBeenCalledOnce();
    });
    const healCall = policyA.heal.mock.calls[0];
    if (healCall === undefined) throw new Error('Expected heal to be called');
    expect(healCall[3]).toEqual({});
    expect(random).not.toHaveBeenCalled();
  });
});
