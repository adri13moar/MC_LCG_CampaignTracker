import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { createCampaign003Section } from './campaign-003-section';
import type { Campaign003Section } from './campaign-003-section';

function run003(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'CURRENT' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function setup() {
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign003Section({ save, confirm, notify });
  return { section, save, notify, confirm };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function mountScenario(
  section: Campaign003Section,
  run: CampaignRun,
  key: string,
  readOnly = false,
): HTMLElement {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
}

interface OptionsHarness {
  container: HTMLElement;
  applied: CampaignRun[];
  notifications: string[];
  readonly draft: CampaignRun;
}

function createOptionsHarness(
  section: Campaign003Section,
  run: CampaignRun,
  scenarioKey: string,
): OptionsHarness {
  const container = document.createElement('div');
  let current = run;
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  const handlers: ScenarioOptionsHandlers = {
    apply(next: CampaignRun) {
      applied.push(next);
      current = next;
      render();
    },
    notify(message: string) {
      notifications.push(message);
    },
  };
  function render(): void {
    container.replaceChildren();
    section.appendScenarioOptions(container, current, scenarioKey, handlers);
  }
  render();
  return {
    container,
    applied,
    notifications,
    get draft() {
      return current;
    },
  };
}

function changeCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 003 modal scenario options', () => {
  it('renders the scenario flag checkboxes with source labels and stored checked values', () => {
    const base = run003();
    const run = run003({
      scenarios: {
        ...base.scenarios,
        scenario1: { status: 'CURRENT', hasCosmoBeenAdded: true },
      },
    });
    const { section } = setup();

    const first = createOptionsHarness(section, run, 'scenario1');
    const fieldset = required(first.container, '[data-role="campaign-003-flags"]');
    expect(fieldset.textContent).toContain('Cosmo añadido a la reserva');
    expect(fieldset.textContent).toContain('Violación de seguridad añadida a la reserva');

    const cosmo = required<HTMLInputElement>(
      first.container,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(cosmo.checked).toBe(true);
    expect(cosmo.disabled).toBe(false);
    const breach = required<HTMLInputElement>(
      first.container,
      '[data-role="campaign-003-flag"][data-field="hasSecurityBreachBeenAdded"]',
    );
    expect(breach.checked).toBe(false);

    const second = createOptionsHarness(section, run, 'scenario2');
    expect(second.container.textContent).toContain('Shawarma añadido a la reserva');
    expect(second.container.textContent).toContain('Cisne Negro añadido a la reserva');
    expect(second.container.textContent).toContain('Torre de los Vengadores dañada');
    expect(second.container.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(3);
  });

  it('renders no flag controls for scenario 5 or an unknown scenario', () => {
    const { section } = setup();
    const run = run003();

    const scenario5 = createOptionsHarness(section, run, 'scenario5');
    const fieldset5 = required(scenario5.container, '[data-role="campaign-003-flags"]');
    expect(fieldset5.querySelector('legend')?.textContent).toBe('Registro de campaña');
    expect(fieldset5.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(0);
    expect(fieldset5.querySelector('p[data-role="scenario-instruction"]')).toBeNull();

    const unknown = createOptionsHarness(section, run, 'unknown');
    expect(unknown.container.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    expect(unknown.container.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(0);
    expect(unknown.container.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
  });

  it('applies draft flag edits through handlers and never persists them directly', () => {
    const base = run003();
    const run = run003({
      scenarios: {
        ...base.scenarios,
        scenario1: { status: 'CURRENT', hasSecurityBreachBeenAdded: true },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario1');

    const cosmo = required<HTMLInputElement>(
      harness.container,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    changeCheckbox(cosmo, true);

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');
    expect(harness.draft.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(harness.draft.scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(true);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();

    const refreshedCosmo = required<HTMLInputElement>(
      harness.container,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(refreshedCosmo.checked).toBe(true);
    changeCheckbox(refreshedCosmo, false);

    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
    expect(harness.draft.scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(true);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();
  });

  it('locks flag checkboxes when the draft scenario is not current but preserves stored values', () => {
    const { section } = setup();

    for (const status of ['PENDING', 'FAILED', 'SUCCESSFUL'] as const) {
      const base = run003();
      const run = run003({
        scenarios: {
          ...base.scenarios,
          scenario2: { status, hasShawarmaBeenAdded: true },
        },
      });
      const harness = createOptionsHarness(section, run, 'scenario2');
      const input = required<HTMLInputElement>(
        harness.container,
        '[data-role="campaign-003-flag"][data-field="hasShawarmaBeenAdded"]',
      );
      expect(input.checked).toBe(true);
      expect(input.disabled).toBe(true);
    }
  });

  it('summarizes checked flags in Spanish or shows the empty message when none are checked', () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: {
          status: 'SUCCESSFUL',
          hasNornStoneBeenAdded: true,
          hasOdinBeenAdded: true,
        },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const { section } = setup();

    const first = document.createElement('div');
    section.appendScenarioSummary(first, run, 'scenario1');
    expect(first.textContent).toContain('Registro de campaña: ');
    expect(first.textContent).toContain('Cosmo añadido a la reserva');
    expect(first.textContent).not.toContain('Violación de seguridad añadida a la reserva');
    expect(first.querySelector('input, select, textarea, button')).toBeNull();

    const empty = document.createElement('div');
    section.appendScenarioSummary(empty, run, 'scenario2');
    expect(empty.textContent).toContain('Sin registros de campaña.');
    expect(empty.textContent).not.toContain('Shawarma añadido a la reserva');
    expect(empty.textContent).not.toContain('Cisne Negro añadido a la reserva');
    expect(empty.querySelector('input, select, textarea, button')).toBeNull();

    const two = document.createElement('div');
    section.appendScenarioSummary(two, run, 'scenario4');
    expect(two.textContent).toContain('Registro de campaña: ');
    expect(two.textContent).toContain('Piedra de las nornas añadida a la reserva');
    expect(two.textContent).toContain('Odín añadido a la reserva');
    expect(two.querySelector('input, select, textarea, button')).toBeNull();

    for (const key of ['scenario5', 'unknown']) {
      const none = document.createElement('div');
      section.appendScenarioSummary(none, run, key);
      expect(none.childNodes).toHaveLength(0);
    }
  });

  it('renders the step-1 instruction immediately after the legend for every CURRENT scenario 1–4', () => {
    const expected: Readonly<Record<string, string>> = {
      scenario1:
        'Marca «Cosmo añadido a la reserva» si se derrotó el plan secundario «Asegurar la plataforma de aterrizaje». Marca «Violación de seguridad añadida a la reserva» si se completó la etapa 1B de «Ataque a Sapiencial».',
      scenario2:
        'Marca «Shawarma añadido a la reserva» si se derrotó el plan secundario «Salvar el local de shawarmas»; «Cisne Negro añadido a la reserva», si «Cisne Negro» no está en la zona de victoria; y «Torre de los Vengadores dañada», si la Torre tiene el rasgo Dañado.',
      scenario3:
        'Marca «Calambrazo añadido a la reserva» si «Protocolos de defensa» no está en la zona de victoria. Marca «Las Gemas del Infinito 1B completado» si se completó la etapa 1B de «Las Gemas del Infinito».',
      scenario4:
        'Marca «Piedra de las nornas añadida a la reserva» si se derrotó el plan secundario «En busca de las piedras de las nornas». Marca «Odín añadido a la reserva» si «Recuperar la armadura de Odín» está en la zona de victoria.',
    };
    const base = run003();
    const run = run003({
      scenarios: {
        ...base.scenarios,
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section } = setup();

    for (const [key, text] of Object.entries(expected)) {
      const harness = createOptionsHarness(section, run, key);
      const fieldset = required(harness.container, '[data-role="campaign-003-flags"]');
      const legend = required<HTMLLegendElement>(fieldset, 'legend');
      expect(legend.textContent).toBe('Registro de campaña');
      expect(fieldset.children[0]).toBe(legend);
      const instruction = required<HTMLParagraphElement>(
        fieldset,
        'p[data-role="scenario-instruction"]',
      );
      expect(fieldset.children[1]).toBe(instruction);
      expect(instruction.previousElementSibling).toBe(legend);
      expect(instruction.textContent).toBe(text);
      // Flag checkbox labels follow the instruction.
      const labels = fieldset.querySelectorAll('label');
      const flagInputs = fieldset.querySelectorAll('[data-role="campaign-003-flag"]');
      expect(labels).toHaveLength(flagInputs.length);
    }

    const scenario5 = createOptionsHarness(section, run, 'scenario5');
    expect(scenario5.container.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
  });

  it('renders no step-1 instruction for scenarios that are not CURRENT', () => {
    const { section } = setup();
    // run003(): scenario1 SUCCESSFUL, scenario2 SUCCESSFUL, scenario3 CURRENT,
    // scenario4 PENDING, scenario5 PENDING.
    for (const key of ['scenario1', 'scenario2', 'scenario4', 'scenario5']) {
      const harness = createOptionsHarness(section, run003(), key);
      expect(harness.container.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
    }

    const scenario3 = createOptionsHarness(section, run003(), 'scenario3');
    const fieldset = required(scenario3.container, '[data-role="campaign-003-flags"]');
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="scenario-instruction"]',
    );
    expect(instruction.textContent).toContain('Calambrazo');

    // The copy is static: toggling a flag checkbox does not change the instruction text.
    const zap = required<HTMLInputElement>(
      scenario3.container,
      '[data-role="campaign-003-flag"][data-field="hasZapBeenAdded"]',
    );
    changeCheckbox(zap, true);
    const refreshed = required<HTMLParagraphElement>(
      scenario3.container,
      'p[data-role="scenario-instruction"]',
    );
    expect(refreshed.textContent).toBe(instruction.textContent);
  });

  it('renders no step-1 instruction when the run is not IN_PROGRESS', () => {
    const base = run003();
    const run = run003({
      status: 'COMPLETED',
      endDate: '2026-12-10',
      scenarios: {
        ...base.scenarios,
        scenario1: { status: 'CURRENT' },
      },
    });
    const { section } = setup();

    const harness = createOptionsHarness(section, run, 'scenario1');
    const fieldset = required(harness.container, '[data-role="campaign-003-flags"]');
    expect(fieldset.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
    const cosmo = required<HTMLInputElement>(
      harness.container,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(cosmo.disabled).toBe(true);
  });
});

describe('campaign 003 scenario row controls', () => {
  it('renders no inline flag controls on current, successful or terminal rows', () => {
    const { section } = setup();
    const active = run003();

    for (const key of ['scenario1', 'scenario2', 'scenario3']) {
      const row = mountScenario(section, active, key);
      expect(row.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
      expect(row.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
      expect(row.querySelector('input[type="checkbox"]')).toBeNull();
    }

    const completed = run003({ status: 'COMPLETED', endDate: '2026-12-10' });
    for (const key of ['scenario1', 'scenario2', 'scenario3']) {
      const row = mountScenario(section, completed, key, true);
      expect(row.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
      expect(row.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
      expect(row.querySelector('input[type="checkbox"]')).toBeNull();
    }
  });

  it('offers reopen only for the last successful scenario and confirms the action', async () => {
    const run = run003();
    const { section, confirm, save } = setup();

    const last = mountScenario(section, run, 'scenario2');
    expect(last.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    last.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario2.status).toBe('CURRENT');

    const earlier = mountScenario(section, run, 'scenario1');
    expect(earlier.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(earlier.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('reverts a successful scenario and resets its flags through save after confirmation', async () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, confirm, save } = setup();
    const row = mountScenario(section, run, 'scenario1');

    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.status).toBe('CURRENT');
    expect(save.mock.calls[0][0].scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
    expect(save.mock.calls[0][0].scenarios.scenario2.status).toBe('PENDING');
    expect(save.mock.calls[0][0].scenarios.scenario2.hasShawarmaBeenAdded).toBe(false);
  });

  it('does not reopen or revert when the confirmation is declined', async () => {
    const run = run003();
    const { section, confirm, save } = setup();
    confirm.mockReturnValue(false);

    const row = mountScenario(section, run, 'scenario2');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();

    await Promise.resolve();
    expect(save).not.toHaveBeenCalled();
  });

  it('omits reversion actions on current scenarios and terminal runs', () => {
    const { section } = setup();
    const active = run003();

    const currentRow = mountScenario(section, active, 'scenario3');
    expect(currentRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(currentRow.querySelector('[data-action="revert-scenario"]')).toBeNull();

    const completed = run003({ status: 'COMPLETED', endDate: '2026-12-10' });
    for (const key of ['scenario1', 'scenario2']) {
      const row = mountScenario(section, completed, key, true);
      expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
      expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();
    }
  });

  it('renders the approved step-1 instruction per scenario inside the campaign log fieldset', () => {
    const expected: Readonly<Record<string, string>> = {
      scenario1:
        'Marca «Cosmo añadido a la reserva» si se derrotó el plan secundario «Asegurar la plataforma de aterrizaje». Marca «Violación de seguridad añadida a la reserva» si se completó la etapa 1B de «Ataque a Sapiencial».',
      scenario2:
        'Marca «Shawarma añadido a la reserva» si se derrotó el plan secundario «Salvar el local de shawarmas»; «Cisne Negro añadido a la reserva», si «Cisne Negro» no está en la zona de victoria; y «Torre de los Vengadores dañada», si la Torre tiene el rasgo Dañado.',
      scenario3:
        'Marca «Calambrazo añadido a la reserva» si «Protocolos de defensa» no está en la zona de victoria. Marca «Las Gemas del Infinito 1B completado» si se completó la etapa 1B de «Las Gemas del Infinito».',
      scenario4:
        'Marca «Piedra de las nornas añadida a la reserva» si se derrotó el plan secundario «En busca de las piedras de las nornas». Marca «Odín añadido a la reserva» si «Recuperar la armadura de Odín» está en la zona de victoria.',
    };
    const { section } = setup();
    // run003(): only scenario3 is CURRENT, so only scenario3 renders an instruction.
    for (const key of ['scenario1', 'scenario2', 'scenario4', 'scenario5']) {
      const harness = createOptionsHarness(section, run003(), key);
      expect(harness.container.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
    }

    const scenario3 = createOptionsHarness(section, run003(), 'scenario3');
    const fieldset = required(scenario3.container, '[data-role="campaign-003-flags"]');
    const legend = required<HTMLLegendElement>(fieldset, 'legend');
    expect(legend.textContent).toBe('Registro de campaña');
    expect(fieldset.children[0]).toBe(legend);
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="scenario-instruction"]',
    );
    expect(fieldset.children[1]).toBe(instruction);
    expect(instruction.previousElementSibling).toBe(legend);
    // Copy fidelity: the rendered text equals the contract text for scenario3.
    expect(instruction.textContent).toBe(expected.scenario3);
  });
});
