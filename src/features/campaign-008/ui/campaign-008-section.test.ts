import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { THUNDERBOLTS } from '../domain/catalogs';
import { createCampaign008Section } from './campaign-008-section';
import type { Campaign008Section } from './campaign-008-section';

const MISSING_ADAPTOID_MESSAGE =
  'Faltan campos requeridos para completar el escenario: Mejoras de Adaptoide.';
const MISSING_THUNDERBOLTS_MESSAGE =
  'Faltan campos requeridos para completar el escenario: Thunderbolts supervivientes.';
const MISSING_MOLE_MESSAGE =
  'Debe marcar si acertó el topo (¿Acertó? sí/no) antes de completar el Escenario 5.';
const GUESS_CONFIRMATION =
  'Ha marcado que acertó el topo, pero aún hay más de una sospecha posible. ¿Confirma que acertó?';

function run008(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  const run = makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

function setup() {
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign008Section({ save, notify, confirm, random: () => 0 });
  return { section, save, notify, confirm };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function mountScenario(
  section: Campaign008Section,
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
  section: Campaign008Section,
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

function changeInput(input: HTMLInputElement, value: boolean | string): void {
  if (typeof value === 'boolean') {
    input.checked = value;
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function changeSelect(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 008 section', () => {
  it('renders the evidence slot, secrets matrix and three grids', () => {
    const run = run008();
    const { section } = setup();
    section.render(run, false);

    expect(section.element.querySelector('[data-action="reveal-evidence"]')).not.toBeNull();
    expect(section.element.querySelectorAll('[data-role="secret"]')).toHaveLength(12);
    expect(section.element.querySelectorAll('[data-role="deduction-grid"]')).toHaveLength(3);
    expect(section.element.querySelectorAll('[data-role="deduction-row"]')).toHaveLength(27);
    expect(section.element.textContent).toContain('El topo permanece oculto.');
  });

  it('reveals evidence from the pool and updates the grid', async () => {
    const run = run008();
    const { section, save } = setup();
    section.render(run, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="reveal-evidence"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0];
    expect(saved.revealedEvidenceScenarios1To4?.[1]).toBe('EVD-002');
    expect(saved.moleRevealed).toBe(false);

    section.render(saved, false);
    expect(section.element.textContent).toContain('Teléfono pinchado');
    expect(
      section.element.querySelector('[data-role="deduction-row"][data-row="MED-006"]')?.getAttribute('data-eliminated'),
    ).toBe('true');
  });

  it('clamps a secret and persists it', async () => {
    const run = run008();
    const { section, save } = setup();
    section.render(run, false);

    const input = section.element.querySelector<HTMLInputElement>(
      '[data-role="secret"][data-director="medicalDirector"][data-scenario="1"]',
    );
    input!.value = '9';
    input!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].remainingSecrets?.[1]?.medicalDirector).toBe(4);
  });

  it('renders secret inputs with the extended Normal 4 and Expert 3 maximums', () => {
    const normal = run008();
    const { section } = setup();
    section.render(normal, false);
    const normalInput = section.element.querySelector<HTMLInputElement>(
      '[data-role="secret"][data-director="medicalDirector"][data-scenario="1"]',
    );
    expect(normalInput?.max).toBe('4');

    const expert = structuredClone(normal);
    expert.campaignDifficulty = 'EXPERT';
    expert.scenarioDifficulty = 'EXPERT';
    section.render(expert, false);
    const expertInput = section.element.querySelector<HTMLInputElement>(
      '[data-role="secret"][data-director="medicalDirector"][data-scenario="1"]',
    );
    expect(expertInput?.max).toBe('3');
  });

  it('names every secret input for its director and scenario', () => {
    const run = run008();
    const { section } = setup();
    section.render(run, false);

    const inputs = [...section.element.querySelectorAll('[data-role="secret"]')];
    expect(inputs).toHaveLength(12);
    for (const input of inputs) {
      expect(input.getAttribute('aria-label')).toContain('escenario');
    }

    const medical = section.element.querySelector(
      '[data-role="secret"][data-director="medicalDirector"][data-scenario="3"]',
    );
    expect(medical?.getAttribute('aria-label')).toContain('Director médico');
    expect(medical?.getAttribute('aria-label')).toContain('escenario 3');

    const headers = [...section.element.querySelectorAll('[data-role="secrets-matrix"] th')];
    expect(headers.filter((header) => header.getAttribute('scope') === 'col')).toHaveLength(4);
    expect(headers.filter((header) => header.getAttribute('scope') === 'row')).toHaveLength(3);
  });

  it('uses one Spanish name per board director across the secrets matrix and the grids', () => {
    const run = run008();
    const { section } = setup();
    section.render(run, false);

    const gridLabels = [...section.element.querySelectorAll('[data-role="deduction-grid"] legend')].map(
      (legend) => legend.textContent,
    );
    const matrixLabels = [...section.element.querySelectorAll('[data-role="secrets-matrix"] tr')]
      .map((row) => row.querySelector('th')?.textContent)
      .filter((label) => label !== '');
    expect(gridLabels).toEqual(['Director médico', 'Director de vigilancia', 'Directora de operaciones']);
    expect(matrixLabels).toEqual(gridLabels);
  });

  it('shows the revealed mole identity even when the deduction is no longer unique', () => {
    const run = run008();
    run.moleRevealed = true;
    const { section } = setup();
    section.render(run, false);

    const status = section.element.querySelector('[data-role="mole-status"]')?.textContent ?? '';
    expect(status).toContain('Topo identificado');
    expect(status).toContain('MED-001');
  });

  it('renders the complete inconsistency message when every row is eliminated', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: null, assignedEvidence: [] },
      },
    });
    run.revealedEvidenceScenarios1To4 = { 1: 'EVD-001', 2: 'EVD-002', 3: 'EVD-003', 4: 'EVD-004' };
    run.scenarios.scenario5.assignedEvidence = ['EVD-005', 'EVD-006', 'EVD-007', 'EVD-008', 'EVD-009'];
    const { section } = setup();
    section.render(run, false);
    expect(section.element.textContent).toContain('Inconsistencia completa');
  });
});

describe('campaign 008 modal scenario option editors', () => {
  it('renders Scenario 1 total threat on the draft and never persists modal edits', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'CURRENT', totalThreat: 2 },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario1');

    const input = required<HTMLInputElement>(harness.container, '[data-role="total-threat"]');
    expect(input.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      'Total de amenazas en juego',
    );
    expect(input.value).toBe('2');
    expect(input.disabled).toBe(false);

    changeInput(input, '5');

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario1.totalThreat).toBe(5);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();

    const refreshed = required<HTMLInputElement>(harness.container, '[data-role="total-threat"]');
    expect(refreshed.value).toBe('5');
  });

  it('renders Scenario 2 rescued captives select on the draft', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT', rescuedCaptives: 2 },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario2');

    const select = required<HTMLSelectElement>(harness.container, '[data-role="rescued-captives"]');
    expect(select.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      'Cautivos rescatados',
    );
    expect([...select.options].map((option) => option.value)).toEqual(['0', '1', '2', '3', '4']);
    expect(select.value).toBe('2');
    expect(select.disabled).toBe(false);

    changeSelect(select, '4');

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario2.rescuedCaptives).toBe(4);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();
  });

  it('renders Scenario 3 adaptoid upgrade checkboxes with their Spanish labels on the draft', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: {
          status: 'CURRENT',
          adaptoidUpgrades: {
            flightUpgrade: false,
            sarahGarzaUpgrade: false,
            psionicUpgrade: false,
            strengthUpgrade: false,
          },
        },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario3');

    const fieldset = required(harness.container, '[data-role="adaptoid-upgrades"]');
    const inputs = [...fieldset.querySelectorAll<HTMLInputElement>('[data-role="adaptoid-upgrade"]')];
    expect(inputs).toHaveLength(4);
    const expectedLabels: Record<string, string> = {
      flightUpgrade: 'Mejora de vuelo',
      sarahGarzaUpgrade: 'Mejora de Sarah Garza',
      psionicUpgrade: 'Mejora de psiónica',
      strengthUpgrade: 'Mejora de fuerza',
    };
    for (const [field, label] of Object.entries(expectedLabels)) {
      const input = required<HTMLInputElement>(
        harness.container,
        `[data-role="adaptoid-upgrade"][data-field="${field}"]`,
      );
      expect(input.checked).toBe(false);
      expect(input.disabled).toBe(false);
      expect(input.closest('label')?.textContent).toContain(label);
    }

    const flight = required<HTMLInputElement>(
      harness.container,
      '[data-role="adaptoid-upgrade"][data-field="flightUpgrade"]',
    );
    changeInput(flight, true);

    expect(harness.applied).toHaveLength(1);
    expect(
      (harness.draft.scenarios.scenario3.adaptoidUpgrades as { flightUpgrade?: boolean } | undefined)
        ?.flightUpgrade,
    ).toBe(true);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();

    const refreshed = required<HTMLInputElement>(
      harness.container,
      '[data-role="adaptoid-upgrade"][data-field="flightUpgrade"]',
    );
    expect(refreshed.checked).toBe(true);
  });

  it('renders Scenario 4 surviving thunderbolts, toggles them on the draft and clears them with Ninguno sobrevivió', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT', survivingThunderbolts: ['MOONSTONE'] },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario4');

    const fieldset = required(harness.container, '[data-role="surviving-thunderbolts"]');
    const inputs = [...fieldset.querySelectorAll<HTMLInputElement>('[data-role="surviving-thunderbolt"]')];
    expect(inputs).toHaveLength(THUNDERBOLTS.length);
    for (const definition of THUNDERBOLTS) {
      const input = required<HTMLInputElement>(
        harness.container,
        `[data-role="surviving-thunderbolt"][data-thunderbolt="${definition.thunderbolt}"]`,
      );
      expect(input.closest('label')?.textContent).toContain(definition.spanishName);
    }
    const moonstone = required<HTMLInputElement>(
      harness.container,
      '[data-role="surviving-thunderbolt"][data-thunderbolt="MOONSTONE"]',
    );
    expect(moonstone.checked).toBe(true);
    expect(moonstone.disabled).toBe(false);

    const blackWidow = required<HTMLInputElement>(
      harness.container,
      '[data-role="surviving-thunderbolt"][data-thunderbolt="BLACK_WIDOW"]',
    );
    expect(blackWidow.checked).toBe(false);
    changeInput(blackWidow, true);

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario4.survivingThunderbolts).toEqual(
      expect.arrayContaining(['MOONSTONE', 'BLACK_WIDOW']),
    );
    expect(harness.draft.scenarios.scenario4.survivingThunderbolts).toHaveLength(2);
    expect(save).not.toHaveBeenCalled();

    const none = required<HTMLInputElement>(
      harness.container,
      '[data-role="no-surviving-thunderbolts"]',
    );
    expect(none.closest('label')?.textContent).toContain('Ninguno sobrevivió');
    expect(none.checked).toBe(false);
    changeInput(none, true);

    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario4.survivingThunderbolts).toEqual([]);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();

    const refreshedNone = required<HTMLInputElement>(
      harness.container,
      '[data-role="no-surviving-thunderbolts"]',
    );
    expect(refreshedNone.checked).toBe(true);
  });

  it('records Ninguno sobrevivió on a missing Scenario 4 survivingThunderbolts field', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario4');

    expect(section.validateScenarioSuccess(run, 'scenario4')).toBe(MISSING_THUNDERBOLTS_MESSAGE);
    const none = required<HTMLInputElement>(
      harness.container,
      '[data-role="no-surviving-thunderbolts"]',
    );
    changeInput(none, true);

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario4.survivingThunderbolts).toEqual([]);
    expect(harness.notifications).toHaveLength(0);
    expect(section.validateScenarioSuccess(harness.draft, 'scenario4')).toBeUndefined();
    expect(save).not.toHaveBeenCalled();
  });

  it('renders Scenario 5 guessed mole, extra attempts and assigned evidence on the draft', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: {
          status: 'CURRENT',
          guessedMole: null,
          neededExtraAttempts: false,
          assignedEvidence: ['EVD-005', 'EVD-006'],
        },
      },
    });
    const { section, save, confirm } = setup();
    const harness = createOptionsHarness(section, run, 'scenario5');

    const guessed = required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]');
    expect(guessed.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      '¿Acertó el topo?',
    );
    expect([...guessed.options].map((option) => option.textContent)).toEqual([
      'Sin responder',
      'Sí',
      'No',
    ]);
    expect([...guessed.options].map((option) => option.value)).toEqual(['', 'true', 'false']);
    expect(guessed.value).toBe('');
    expect(guessed.disabled).toBe(false);

    const extra = required<HTMLInputElement>(
      harness.container,
      '[data-role="needed-extra-attempts"]',
    );
    expect(extra.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      '¿Se necesitó más de un intento?',
    );
    expect(extra.checked).toBe(false);
    expect(extra.disabled).toBe(false);

    const lists = harness.container.querySelectorAll('[data-role="scenario5-evidence"]');
    expect(lists).toHaveLength(1);
    expect([...lists[0].querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      'Chantaje',
      'Ideología',
    ]);

    const add = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    expect(add.textContent).toBe('Añadir carta de evidencia');
    expect(add.disabled).toBe(true);

    changeInput(extra, true);
    expect(harness.draft.scenarios.scenario5.neededExtraAttempts).toBe(true);
    expect(harness.notifications).toHaveLength(0);
    expect(save).not.toHaveBeenCalled();

    const refreshedSelect = required<HTMLSelectElement>(
      harness.container,
      '[data-role="guessed-mole"]',
    );
    changeSelect(refreshedSelect, 'false');
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario5.guessedMole).toBe(false);
    expect(harness.draft.moleRevealed).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('adds Scenario 5 evidence to the draft only when earlier scenarios are successful', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: {
          status: 'CURRENT',
          guessedMole: null,
          neededExtraAttempts: false,
          assignedEvidence: [],
        },
      },
    });
    const { section, save } = setup();
    const harness = createOptionsHarness(section, run, 'scenario5');

    const add = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    expect(add.disabled).toBe(false);
    add.click();

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario5.assignedEvidence).toEqual(['EVD-002']);
    expect(save).not.toHaveBeenCalled();

    const list = required(harness.container, '[data-role="scenario5-evidence"]');
    expect([...list.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      'Teléfono pinchado',
    ]);

    const nextAdd = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    nextAdd.click();
    expect(harness.draft.scenarios.scenario5.assignedEvidence).toEqual(['EVD-002', 'EVD-003']);
    expect(save).not.toHaveBeenCalled();

    const limitedAdd = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    expect(limitedAdd.disabled).toBe(true);
  });

  it('does not render the Scenario 5 evidence add button when earlier scenarios are not successful', () => {
    const fresh = run008({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    const { section } = setup();
    const harness = createOptionsHarness(section, fresh, 'scenario5');

    expect(harness.container.querySelector('[data-action="add-scenario5-evidence"]')).toBeNull();
    const row = mountScenario(section, fresh, 'scenario5');
    expect(row.querySelector('[data-action="add-scenario5-evidence"]')).toBeNull();
  });

  it('disables the Scenario 5 evidence add button when the pool is empty', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: {
          status: 'CURRENT',
          guessedMole: null,
          assignedEvidence: ['EVD-008', 'EVD-009'],
        },
      },
    });
    run.revealedEvidenceScenarios1To4 = {
      1: 'EVD-002',
      2: 'EVD-003',
      3: 'EVD-005',
      4: 'EVD-006',
    };
    const { section } = setup();
    const harness = createOptionsHarness(section, run, 'scenario5');
    const add = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    expect(add.disabled).toBe(true);
  });

  it('asks for confirmation before affirming the guessed mole while multiple suspicions remain', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    const { section, save, confirm } = setup();
    confirm.mockReturnValueOnce(false);
    const harness = createOptionsHarness(section, run, 'scenario5');

    const select = required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]');
    changeSelect(select, 'true');

    expect(confirm).toHaveBeenCalledWith(GUESS_CONFIRMATION);
    expect(harness.draft.scenarios.scenario5.guessedMole).toBeNull();
    const resetSelect = required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]');
    expect(resetSelect.value).toBe('');
    expect(save).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    changeSelect(
      required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]'),
      'true',
    );

    expect(confirm).toHaveBeenCalledTimes(2);
    expect(harness.draft.scenarios.scenario5.guessedMole).toBe(true);
    const updatedSelect = required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]');
    expect(updatedSelect.value).toBe('true');
    expect(save).not.toHaveBeenCalled();
  });

  it('does not ask for confirmation when a single suspicion remains', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: {
          status: 'CURRENT',
          guessedMole: null,
          assignedEvidence: ['EVD-008', 'EVD-009'],
        },
      },
    });
    run.revealedEvidenceScenarios1To4 = {
      1: 'EVD-002',
      2: 'EVD-003',
      3: 'EVD-005',
      4: 'EVD-006',
    };
    const { section, save, confirm } = setup();
    const harness = createOptionsHarness(section, run, 'scenario5');

    const select = required<HTMLSelectElement>(harness.container, '[data-role="guessed-mole"]');
    changeSelect(select, 'true');

    expect(confirm).not.toHaveBeenCalled();
    expect(harness.draft.scenarios.scenario5.guessedMole).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it('renders no option controls for an unknown scenario', () => {
    const { section } = setup();
    const harness = createOptionsHarness(section, run008(), 'unknown');
    expect(harness.container.childNodes).toHaveLength(0);
  });

  it('keeps stored modal values visible but disabled unless the draft scenario is CURRENT', () => {
    const { section } = setup();

    for (const status of ['PENDING', 'SUCCESSFUL', 'FAILED'] as const) {
      const run = run008({
        scenarios: {
          scenario1: { status, totalThreat: 2 },
          scenario2: { status, rescuedCaptives: 3 },
          scenario3: {
            status,
            adaptoidUpgrades: {
              flightUpgrade: true,
              sarahGarzaUpgrade: false,
              psionicUpgrade: false,
              strengthUpgrade: false,
            },
          },
          scenario4: { status, survivingThunderbolts: ['MOONSTONE'] },
          scenario5: {
            status,
            guessedMole: true,
            neededExtraAttempts: true,
            assignedEvidence: ['EVD-005'],
          },
        },
      });

      const first = createOptionsHarness(section, run, 'scenario1');
      const threat = required<HTMLInputElement>(first.container, '[data-role="total-threat"]');
      expect(threat.value).toBe('2');
      expect(threat.disabled).toBe(true);

      const second = createOptionsHarness(section, run, 'scenario2');
      const captives = required<HTMLSelectElement>(second.container, '[data-role="rescued-captives"]');
      expect(captives.value).toBe('3');
      expect(captives.disabled).toBe(true);

      const third = createOptionsHarness(section, run, 'scenario3');
      const upgrade = required<HTMLInputElement>(
        third.container,
        '[data-role="adaptoid-upgrade"][data-field="flightUpgrade"]',
      );
      expect(upgrade.checked).toBe(true);
      expect(upgrade.disabled).toBe(true);

      const fourth = createOptionsHarness(section, run, 'scenario4');
      const thunderbolt = required<HTMLInputElement>(
        fourth.container,
        '[data-role="surviving-thunderbolt"][data-thunderbolt="MOONSTONE"]',
      );
      expect(thunderbolt.checked).toBe(true);
      expect(thunderbolt.disabled).toBe(true);

      const fifth = createOptionsHarness(section, run, 'scenario5');
      const guessed = required<HTMLSelectElement>(fifth.container, '[data-role="guessed-mole"]');
      expect(guessed.value).toBe('true');
      expect(guessed.disabled).toBe(true);
      const extra = required<HTMLInputElement>(
        fifth.container,
        '[data-role="needed-extra-attempts"]',
      );
      expect(extra.checked).toBe(true);
      expect(extra.disabled).toBe(true);
      const addEvidence = fifth.container.querySelector<HTMLButtonElement>(
        '[data-action="add-scenario5-evidence"]',
      );
      if (status === 'SUCCESSFUL') {
        expect(addEvidence).not.toBeNull();
        expect(addEvidence?.disabled).toBe(true);
      } else {
        expect(addEvidence).toBeNull();
      }
    }
  });

  it('disables the Scenario 5 evidence add button when the draft scenario is not CURRENT', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL', guessedMole: null },
      },
    });
    const { section } = setup();
    const harness = createOptionsHarness(section, run, 'scenario5');
    const add = required<HTMLButtonElement>(
      harness.container,
      '[data-action="add-scenario5-evidence"]',
    );
    expect(add.disabled).toBe(true);
  });

  it('renders the approved step-1 groups and instructions', () => {
    const { section } = setup();

    function group(
      container: HTMLElement,
      role: string,
      legendText: string,
      instructionText: string,
    ): HTMLFieldSetElement {
      const fieldset = required<HTMLFieldSetElement>(container, `fieldset[data-role="${role}"]`);
      expect(fieldset.querySelector('legend')?.textContent).toBe(legendText);
      const instruction = required<HTMLParagraphElement>(
        fieldset,
        'p[data-role="scenario-instruction"]',
      );
      expect(instruction.textContent).toBe(instructionText);
      expect(instruction.previousElementSibling?.tagName).toBe('LEGEND');
      return fieldset;
    }

    const run = run008({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });

    const first = createOptionsHarness(section, run, 'scenario1');
    const threat = group(
      first.container,
      'total-threat-group',
      'Total de amenazas en juego',
      'Anota el número total de Esbirros y Planes secundarios que estén en juego.',
    );
    expect(threat.querySelector('[data-role="total-threat"]')).not.toBeNull();

    const second = createOptionsHarness(section, run, 'scenario2');
    const captives = group(
      second.container,
      'rescued-captives-group',
      'Cautivos rescatados',
      'Indica el número de Aliados «Cautivo rescatado» que estén en juego.',
    );
    expect(captives.querySelector('[data-role="rescued-captives"]')).not.toBeNull();

    const third = createOptionsHarness(section, run, 'scenario3');
    const adaptoid = required<HTMLFieldSetElement>(
      third.container,
      '[data-role="adaptoid-upgrades"]',
    );
    expect(adaptoid.querySelector('p[data-role="scenario-instruction"]')?.textContent).toBe(
      'Marca cada Entorno de Adaptoide que esté en juego.',
    );

    const fourth = createOptionsHarness(section, run, 'scenario4');
    const thunderbolts = required<HTMLFieldSetElement>(
      fourth.container,
      '[data-role="surviving-thunderbolts"]',
    );
    expect(thunderbolts.querySelector('p[data-role="scenario-instruction"]')?.textContent).toBe(
      'Marca cada Esbirro Thunderbolt que esté en juego; si ninguno sobrevivió, marca «Ninguno sobrevivió».',
    );

    const fifthRun = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT' },
      },
    });
    const fifth = createOptionsHarness(section, fifthRun, 'scenario5');
    const guess = group(
      fifth.container,
      'mole-guess-group',
      '¿Acertó el topo?',
      'Indica si tu acusación coincide con el topo real. Si eliges «Sí» y aún quedan varias sospechas posibles, se pedirá confirmación.',
    );
    const guessSelect = required<HTMLSelectElement>(guess, '[data-role="guessed-mole"]');
    expect(guessSelect.getAttribute('aria-label')).toBe('¿Acertó el topo?');

    const extra = group(
      fifth.container,
      'extra-attempts-group',
      '¿Se necesitó más de un intento?',
      'Marca esta casilla si necesitaste más de un intento para identificar al topo. Es un registro opcional.',
    );
    expect(extra.querySelector('[data-role="needed-extra-attempts"]')).not.toBeNull();

    const evidence = group(
      fifth.container,
      'evidence-group',
      'Cartas de evidencia',
      'Cada carta aporta información sobre el topo. «Añadir carta de evidencia» reparte una carta al azar del sobre de S.H.I.E.L.D. (máximo 2).',
    );
    expect(evidence.querySelector('[data-action="add-scenario5-evidence"]')).not.toBeNull();
  });
});

describe('campaign 008 success validation', () => {
  it('returns the existing Spanish missing-field messages until the required options are recorded', () => {
    const { section } = setup();

    const thirdRun = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: {
          status: 'CURRENT',
          adaptoidUpgrades: {
            flightUpgrade: false,
            sarahGarzaUpgrade: false,
            psionicUpgrade: false,
            strengthUpgrade: false,
          },
        },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING', guessedMole: null },
      },
    });
    expect(section.validateScenarioSuccess(thirdRun, 'scenario3')).toBe(MISSING_ADAPTOID_MESSAGE);
    const thirdFixed = structuredClone(thirdRun);
    thirdFixed.scenarios.scenario3.adaptoidUpgrades = {
      flightUpgrade: true,
      sarahGarzaUpgrade: false,
      psionicUpgrade: false,
      strengthUpgrade: false,
    };
    expect(section.validateScenarioSuccess(thirdFixed, 'scenario3')).toBeUndefined();

    const fourthRun = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING', guessedMole: null },
      },
    });
    expect(section.validateScenarioSuccess(fourthRun, 'scenario4')).toBe(
      MISSING_THUNDERBOLTS_MESSAGE,
    );
    const fourthFixed = structuredClone(fourthRun);
    fourthFixed.scenarios.scenario4.survivingThunderbolts = [];
    expect(section.validateScenarioSuccess(fourthFixed, 'scenario4')).toBeUndefined();
    fourthFixed.scenarios.scenario4.survivingThunderbolts = ['MOONSTONE'];
    expect(section.validateScenarioSuccess(fourthFixed, 'scenario4')).toBeUndefined();

    const fifthRun = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    expect(section.validateScenarioSuccess(fifthRun, 'scenario5')).toBe(MISSING_MOLE_MESSAGE);
    const fifthFixed = structuredClone(fifthRun);
    fifthFixed.scenarios.scenario5.guessedMole = false;
    expect(section.validateScenarioSuccess(fifthFixed, 'scenario5')).toBeUndefined();

    const fifthWithoutEarlierSuccess = structuredClone(fifthFixed);
    fifthWithoutEarlierSuccess.scenarios.scenario2.status = 'PENDING';
    expect(section.validateScenarioSuccess(fifthWithoutEarlierSuccess, 'scenario5')).toBe(
      MISSING_MOLE_MESSAGE,
    );

    expect(section.validateScenarioSuccess(thirdRun, 'scenario1')).toBeUndefined();
    expect(section.validateScenarioSuccess(thirdRun, 'scenario2')).toBeUndefined();
    expect(section.validateScenarioSuccess(thirdRun, 'unknown')).toBeUndefined();
  });
});

describe('campaign 008 scenario summaries', () => {
  it('renders read-only Spanish summaries for successful scenarios', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
        scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
        scenario3: {
          status: 'SUCCESSFUL',
          adaptoidUpgrades: {
            flightUpgrade: true,
            sarahGarzaUpgrade: false,
            psionicUpgrade: true,
            strengthUpgrade: false,
          },
        },
        scenario4: {
          status: 'SUCCESSFUL',
          survivingThunderbolts: ['MOONSTONE', 'BLACK_WIDOW'],
        },
        scenario5: {
          status: 'SUCCESSFUL',
          guessedMole: false,
          neededExtraAttempts: true,
          assignedEvidence: ['EVD-005', 'EVD-006'],
        },
      },
    });
    const { section } = setup();

    const first = document.createElement('div');
    section.appendScenarioSummary(first, run, 'scenario1');
    expect(first.textContent).toContain('Total de amenazas en juego: 3');
    expect(first.querySelector('input, select, textarea, button')).toBeNull();

    const second = document.createElement('div');
    section.appendScenarioSummary(second, run, 'scenario2');
    expect(second.textContent).toContain('Cautivos rescatados: 2');
    expect(second.querySelector('input, select, textarea, button')).toBeNull();

    const third = document.createElement('div');
    section.appendScenarioSummary(third, run, 'scenario3');
    expect(third.textContent).toContain('Mejoras de Adaptoide: Mejora de vuelo, Mejora de psiónica');
    expect(third.textContent).not.toContain('Mejora de Sarah Garza');
    expect(third.textContent).not.toContain('Mejora de fuerza');
    expect(third.querySelector('input, select, textarea, button')).toBeNull();

    const fourth = document.createElement('div');
    section.appendScenarioSummary(fourth, run, 'scenario4');
    expect(fourth.textContent).toContain('Thunderbolts supervivientes: Piedra lunar, Viuda Negra');
    expect(fourth.textContent).not.toContain('Hombre radiactivo');
    expect(fourth.querySelector('input, select, textarea, button')).toBeNull();

    const fifth = document.createElement('div');
    section.appendScenarioSummary(fifth, run, 'scenario5');
    expect(fifth.textContent).toContain('¿Acertó el topo?: No');
    expect(fifth.textContent).toContain('¿Se necesitó más de un intento?: Sí');
    expect(fifth.textContent).toContain('Evidencias del escenario 5: Chantaje, Ideología');
    expect(fifth.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('summarizes empty choices with the Spanish none values', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 0 },
        scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 0 },
        scenario3: {
          status: 'SUCCESSFUL',
          adaptoidUpgrades: {
            flightUpgrade: false,
            sarahGarzaUpgrade: false,
            psionicUpgrade: false,
            strengthUpgrade: false,
          },
        },
        scenario4: {
          status: 'SUCCESSFUL',
          survivingThunderbolts: [],
        },
        scenario5: {
          status: 'SUCCESSFUL',
          guessedMole: null,
          neededExtraAttempts: false,
          assignedEvidence: [],
        },
      },
    });
    const { section } = setup();

    const third = document.createElement('div');
    section.appendScenarioSummary(third, run, 'scenario3');
    expect(third.textContent).toContain('Mejoras de Adaptoide: Ninguna');
    expect(third.querySelector('input, select, textarea, button')).toBeNull();

    const fourth = document.createElement('div');
    section.appendScenarioSummary(fourth, run, 'scenario4');
    expect(fourth.textContent).toContain('Thunderbolts supervivientes: Ninguno sobrevivió');
    expect(fourth.querySelector('input, select, textarea, button')).toBeNull();

    const fifth = document.createElement('div');
    section.appendScenarioSummary(fifth, run, 'scenario5');
    expect(fifth.textContent).toContain('¿Acertó el topo?: Sin responder');
    expect(fifth.textContent).toContain('¿Se necesitó más de un intento?: No');
    expect(fifth.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders nothing for an unknown scenario', () => {
    const { section } = setup();
    const summary = document.createElement('div');
    section.appendScenarioSummary(summary, run008(), 'unknown');
    expect(summary.childNodes).toHaveLength(0);
  });
});

describe('campaign 008 scenario rows', () => {
  it('renders no inline option controls or blocked message in current and blocked rows', () => {
    const { section } = setup();
    const blocked = run008({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: {
          status: 'CURRENT',
          adaptoidUpgrades: {
            flightUpgrade: false,
            sarahGarzaUpgrade: false,
            psionicUpgrade: false,
            strengthUpgrade: false,
          },
        },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });

    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5']) {
      const row = mountScenario(section, blocked, key);
      expect(row.querySelector('input, select, textarea')).toBeNull();
      expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
      expect(row.querySelector('[data-role="total-threat"]')).toBeNull();
      expect(row.querySelector('[data-role="rescued-captives"]')).toBeNull();
      expect(row.querySelector('[data-role="adaptoid-upgrades"]')).toBeNull();
      expect(row.querySelector('[data-role="surviving-thunderbolts"]')).toBeNull();
      expect(row.querySelector('[data-role="guessed-mole"]')).toBeNull();
      expect(row.querySelector('[data-role="needed-extra-attempts"]')).toBeNull();
      expect(row.querySelector('[data-role="scenario5-evidence"]')).toBeNull();
      expect(row.querySelector('[data-action="add-scenario5-evidence"]')).toBeNull();
    }
  });

  it('renders no inline option controls on successful and terminal rows', () => {
    const { section } = setup();
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
        scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', survivingThunderbolts: [] },
        scenario5: { status: 'SUCCESSFUL', guessedMole: null, assignedEvidence: [] },
      },
    });

    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5']) {
      const row = mountScenario(section, run, key);
      expect(row.querySelector('input, select, textarea')).toBeNull();
      expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
      expect(row.querySelector('[data-role="scenario5-evidence"]')).toBeNull();
      expect(row.querySelector('[data-action="add-scenario5-evidence"]')).toBeNull();
    }

    const completed = run008({
      status: 'COMPLETED',
      endDate: '2026-12-10',
      scenarios: run.scenarios,
    });
    for (const key of ['scenario1', 'scenario5']) {
      const row = mountScenario(section, completed, key, true);
      expect(row.querySelector('input, select, textarea')).toBeNull();
      expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
      expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
      expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();
    }
  });

  it('offers reopen only for the last successful scenario and confirms the action', async () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 4 },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, confirm, save } = setup();

    const last = mountScenario(section, run, 'scenario1');
    expect(last.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    expect(last.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
    last.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledWith(
      '¿Reabrir el escenario? Los escenarios posteriores en curso se reiniciarán.',
    );
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.status).toBe('CURRENT');
    expect(save.mock.calls[0][0].scenarios.scenario1.totalThreat).toBe(4);

    const earlierRun = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const earlier = mountScenario(section, earlierRun, 'scenario1');
    expect(earlier.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(earlier.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('reverts a successful scenario and resets its options through save after confirmation', async () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 4 },
        scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, confirm, save } = setup();
    const row = mountScenario(section, run, 'scenario1');

    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledWith(
      '¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.',
    );
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(saved.scenarios.scenario1.status).toBe('CURRENT');
    expect(saved.scenarios.scenario1.totalThreat).toBeUndefined();
    expect(saved.scenarios.scenario2.status).toBe('PENDING');
    expect(saved.scenarios.scenario2.rescuedCaptives).toBeUndefined();
  });

  it('does not reopen or revert when the confirmation is declined', async () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, confirm, save } = setup();
    confirm.mockReturnValue(false);

    const row = mountScenario(section, run, 'scenario1');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();

    await Promise.resolve();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(save).not.toHaveBeenCalled();
  });

  it('omits reversion actions on current scenarios and terminal runs', () => {
    const { section } = setup();
    const active = run008();
    const currentRow = mountScenario(section, active, 'scenario1');
    expect(currentRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(currentRow.querySelector('[data-action="revert-scenario"]')).toBeNull();

    const completed = run008({
      status: 'COMPLETED',
      endDate: '2026-12-10',
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    for (const key of ['scenario1', 'scenario5']) {
      const terminalRow = mountScenario(section, completed, key, true);
      expect(terminalRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
      expect(terminalRow.querySelector('[data-action="revert-scenario"]')).toBeNull();
    }
  });
});
