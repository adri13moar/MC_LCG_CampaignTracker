import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  PlayerData,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { createCampaign002Section } from './campaign-002-section';

function player(number: number, heroeName = 'Spider-Man'): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer({ heroeName }) };
}

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [player(1), player(2, 'Iron Man')],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3, headhunterDefeated: true },
      scenario2: { status: 'SUCCESSFUL', earnedUnits: 2 },
      scenario3: { status: 'CURRENT', earnedUnits: 0 },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function setup(run: CampaignRun) {
  void run;
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign002Section({ save, confirm, notify });
  return { section, save, notify, confirm };
}

function deferredSetup() {
  const saves: CampaignRun[] = [];
  const resolvers: Array<() => void> = [];
  const save = vi.fn((next: CampaignRun) => {
    saves.push(next);
    return new Promise<boolean>((resolve) => {
      resolvers.push(() => resolve(true));
    });
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign002Section({ save, confirm, notify });
  return { section, save, notify, confirm, saves, resolvers };
}

function mountPlayer(section: ReturnType<typeof setup>['section'], run: CampaignRun): HTMLElement {
  const panel = document.createElement('div');
  document.body.append(panel);
  section.appendPlayerControls(panel, run, run.players[0], false);
  return panel;
}

function mountScenario(
  section: ReturnType<typeof setup>['section'],
  run: CampaignRun,
  key: string,
  readOnly = false,
): HTMLElement {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

const INLINE_OPTION_SELECTOR =
  '[data-role="earned-units"], [data-role="headhunter-defeated"], [data-role="evasion-counters"], [data-role="eliminated-players"], [data-role="eliminated-player"]';

function scenariosWith(
  current: string,
  overrides: Partial<Record<string, Partial<ScenarioEntry>>> = {},
): Record<string, ScenarioEntry> {
  const currentIndex = SCENARIO_KEYS.findIndex((key) => key === current);
  const result: Record<string, ScenarioEntry> = {};
  SCENARIO_KEYS.forEach((key, index) => {
    const status: ScenarioStatus =
      currentIndex < 0
        ? 'PENDING'
        : index < currentIndex
          ? 'SUCCESSFUL'
          : index === currentIndex
            ? 'CURRENT'
            : 'PENDING';
    result[key] = { status, ...(overrides[key] ?? {}) } as ScenarioEntry;
  });
  return result;
}

function labelText(input: HTMLInputElement): string {
  return input.closest('label')?.textContent ?? '';
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function createOptionsHarness(run: CampaignRun, scenarioKey: string) {
  const container = document.createElement('div');
  document.body.append(container);
  const { section, save } = setup(run);
  let current = run;
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  const handlers: ScenarioOptionsHandlers = {
    apply(next: CampaignRun): void {
      applied.push(next);
      current = next;
      render();
    },
    notify(message: string): void {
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
    get draft(): CampaignRun {
      return current;
    },
    save,
  };
}

function summarize(
  run: CampaignRun,
  key: string,
): HTMLElement {
  const { section } = setup(run);
  const container = document.createElement('div');
  document.body.append(container);
  section.appendScenarioSummary(container, run, key);
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 002 player controls', () => {
  it('shows the three unit values and the purchased market cards', () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '1' }];
    const { section } = setup(run);

    const panel = mountPlayer(section, run);

    expect(panel.textContent).toContain('Unidades totales conseguidas: 5');
    expect(panel.textContent).toContain('Unidades consumidas: 1');
    expect(panel.textContent).toContain('Unidades disponibles: 4');
    expect(panel.textContent).toContain('Compartir ideas');
    expect(panel.textContent).toContain('Coste: 1 unidades');
  });

  it('adds a market card only from the globally available pool', async () => {
    const run = run002();
    run.players[1].purchasedMarketCards = [{ cardId: '1' }];
    const { section, save } = setup(run);

    const panel = mountPlayer(section, run);
    panel.querySelector<HTMLButtonElement>('[data-action="add-market-card"]')?.click();

    const select = panel.querySelector<HTMLSelectElement>('[data-role="market-card-select"]');
    const optionValues = [...(select?.options ?? [])].map((option) => option.value);
    expect(optionValues).toContain('2');
    expect(optionValues).not.toContain('1');

    if (select) {
      select.value = '2';
      select.dispatchEvent(new Event('change'));
    }

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0];
    expect(saved.players[0].purchasedMarketCards).toEqual([{ cardId: '2' }]);
    expect(mountPlayer(section, saved).textContent).toContain('Por cualquier medio');
  });

  it('removes a purchased market card', async () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '5' }];
    const { section, save } = setup(run);

    const panel = mountPlayer(section, run);
    panel.querySelector<HTMLButtonElement>('[data-action="remove-market-card"]')?.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0];
    expect(saved.players[0].purchasedMarketCards).toEqual([]);
    expect(mountPlayer(section, saved).textContent).not.toContain('Cálculo de probabilidades');
  });

  it('explains an unaffordable purchase and an empty pool', async () => {
    const poor = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const poorSetup = setup(poor);
    const panel = mountPlayer(poorSetup.section, poor);
    panel.querySelector<HTMLButtonElement>('[data-action="add-market-card"]')?.click();
    const select = panel.querySelector<HTMLSelectElement>('[data-role="market-card-select"]');
    if (select) {
      select.value = '5';
      select.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() =>
      expect(poorSetup.notify).toHaveBeenCalledWith(
        'No tienes unidades suficientes para esa carta.',
      ),
    );
    expect(poorSetup.save).not.toHaveBeenCalled();

    const allOwned = run002();
    allOwned.players[0].purchasedMarketCards = Array.from({ length: 28 }, (_, index) => ({
      cardId: String(index + 1),
    }));
    const ownedSetup = setup(allOwned);
    const ownedPanel = mountPlayer(ownedSetup.section, allOwned);

    expect(ownedPanel.textContent).toContain(
      'El Mercado está vacío: todas las cartas del Mercado ya están en los mazos de los jugadores',
    );
    expect(
      ownedPanel.querySelector<HTMLButtonElement>('[data-action="add-market-card"]')?.disabled,
    ).toBe(true);
  });
});

describe('campaign 002 run-level section', () => {
  it('shows the headhunter count and cumulative encounter set', () => {
    const run = run002();
    const { section } = setup(run);

    section.render(run, false);

    expect(section.element.textContent).toContain('Cazador de cabeza derrotado: 1');
    expect(section.element.textContent).toContain('El Cazador de cabezas (siempre presente)');
    expect(section.element.textContent).toContain('De cacería');
    expect(section.element.textContent).not.toContain('Culpable de un delito');
  });

  it('adds and removes galactic artifacts from the eligible pool only', async () => {
    const run = run002();
    run.galacticArtifacts = ['6'];
    const { section, save } = setup(run);
    section.render(run, false);

    expect(section.element.textContent).toContain('Huevo de monarca hujahdariano');
    section.element.querySelector<HTMLButtonElement>('[data-action="add-artifact"]')?.click();
    const select = section.element.querySelector<HTMLSelectElement>('[data-role="artifact-select"]');
    const optionValues = [...(select?.options ?? [])].map((option) => option.value);
    expect(optionValues).toContain('7');
    expect(optionValues).not.toContain('6');
    expect(optionValues).not.toContain('1');

    if (select) {
      select.value = '7';
      select.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const afterAdd = save.mock.calls[0][0];
    expect(afterAdd.galacticArtifacts).toEqual(['6', '7']);
    section.render(afterAdd, false);
    expect(section.element.textContent).toContain('Tetera mágica');

    section.element.querySelector<HTMLButtonElement>('[data-action="remove-artifact"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    const afterRemove = save.mock.calls[1][0];
    expect(afterRemove.galacticArtifacts).toEqual(['7']);
    section.render(afterRemove, false);
    expect(section.element.textContent).not.toContain('Huevo de monarca hujahdariano');
  });

  it('adds a trimmed collection card and rejects blank input', async () => {
    const run = run002();
    run.cardsInCollection = ['Carta A'];
    const { section, notify, save } = setup(run);
    section.render(run, false);

    expect(section.element.textContent).toContain('Carta A');

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    const input = section.element.querySelector<HTMLInputElement>('[data-role="collection-input"]');
    if (input) input.value = '  Carta B  ';
    section.element
      .querySelector<HTMLButtonElement>('[data-action="save-collection-card"]')
      ?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const afterAdd = save.mock.calls[0][0];
    expect(afterAdd.cardsInCollection).toEqual(['Carta A', 'Carta B']);
    section.render(afterAdd, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    section.element
      .querySelector<HTMLButtonElement>('[data-action="save-collection-card"]')
      ?.click();
    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith('Escribe el nombre de la carta antes de añadirla.'),
    );
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('removes a collection card by its row', async () => {
    const run = run002();
    run.cardsInCollection = ['Carta A', 'Carta B'];
    const { section, save } = setup(run);
    section.render(run, false);

    section.element
      .querySelectorAll<HTMLButtonElement>('[data-action="remove-collection-card"]')[0]
      ?.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].cardsInCollection).toEqual(['Carta B']);
  });

  it('enables the power gem only while scenario 4 is current', async () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup(run);
    section.render(run, false);

    const select = section.element.querySelector<HTMLSelectElement>('[data-role="power-gem-select"]');
    expect(select?.disabled).toBe(false);
    expect([...(select?.options ?? [])].map((option) => option.textContent)).toEqual([
      'Sin control',
      'Spider-Man',
      'Iron Man',
    ]);

    if (select) {
      select.value = 'Iron Man';
      select.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const afterAssign = save.mock.calls[0][0];
    expect(afterAssign.hasPowerGemControl).toBe('Iron Man');
    section.render(afterAssign, false);
    expect(
      section.element.querySelector<HTMLSelectElement>('[data-role="power-gem-select"]')?.value,
    ).toBe('Iron Man');

    const locked = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT' },
      },
    });
    const lockedSetup = setup(locked);
    lockedSetup.section.render(locked, false);
    expect(
      lockedSetup.section.element.querySelector<HTMLSelectElement>('[data-role="power-gem-select"]')
        ?.disabled,
    ).toBe(true);
  });
});

describe('campaign 002 modal scenario option editors', () => {
  it('renders earned units and headhunter controls for scenarios 1-4 with scenario-specific labels', () => {
    const scenarioNames: Record<string, string> = {
      scenario1: 'Hermandad de los Badoon',
      scenario2: 'Infiltrados en el museo',
      scenario3: 'Huida del museo',
      scenario4: 'Nébula',
    };

    for (const key of Object.keys(scenarioNames)) {
      const run = run002({ scenarios: scenariosWith(key) });
      const harness = createOptionsHarness(run, key);

      const earned = required<HTMLInputElement>(harness.container, '[data-role="earned-units"]');
      expect(earned.type).toBe('number');
      expect(earned.min).toBe('0');
      expect(earned.value).toBe('0');
      expect(earned.disabled).toBe(false);
      expect(
        earned.closest('fieldset')?.querySelector('legend')?.textContent,
      ).toBe('Unidades conseguidas');
      expect(earned.getAttribute('aria-label') ?? '').toContain(scenarioNames[key]);

      const headhunter = required<HTMLInputElement>(
        harness.container,
        '[data-role="headhunter-defeated"]',
      );
      expect(headhunter.type).toBe('checkbox');
      expect(headhunter.checked).toBe(false);
      expect(headhunter.disabled).toBe(false);
      expect(
        headhunter.closest('fieldset')?.querySelector('legend')?.textContent,
      ).toBe('Cazador de cabezas badoon');
      expect(headhunter.getAttribute('aria-label') ?? '').toContain(scenarioNames[key]);

      expect(harness.container.querySelector('[data-role="eliminated-players"]')).toBeNull();
    }
  });

  it('renders Scenario 4 evasion counters with bounds and no evasion control on other scenarios', () => {
    const run = run002({ scenarios: scenariosWith('scenario4') });
    const harness = createOptionsHarness(run, 'scenario4');
    const evasion = required<HTMLInputElement>(harness.container, '[data-role="evasion-counters"]');
    expect(evasion.type).toBe('number');
    expect(evasion.min).toBe('0');
    expect(evasion.max).toBe('3');
    expect(evasion.value).toBe('');
    expect(evasion.disabled).toBe(false);
    expect(
      evasion.closest('fieldset')?.querySelector('legend')?.textContent,
    ).toBe('Contadores de Evasión');
    expect(evasion.getAttribute('aria-label') ?? '').toContain('Nébula');

    for (const key of ['scenario1', 'scenario2', 'scenario3']) {
      const other = createOptionsHarness(run002({ scenarios: scenariosWith(key) }), key);
      expect(other.container.querySelector('[data-role="evasion-counters"]')).toBeNull();
    }
  });

  it('renders Expert eliminated-player checkboxes for scenarios 1-4 only', () => {
    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
      const run = run002({
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'EXPERT',
        players: [
          { ...player(1, 'Spider-Man'), currentHp: 10 },
          { ...player(2, 'Iron Man'), currentHp: 9 },
        ],
        scenarios: scenariosWith(key),
      });
      const harness = createOptionsHarness(run, key);
      const fieldset = required<HTMLFieldSetElement>(
        harness.container,
        '[data-role="eliminated-players"]',
      );
      expect(fieldset.querySelector('legend')?.textContent).toBe('Jugadores eliminados');
      const checkboxes = fieldset.querySelectorAll<HTMLInputElement>(
        '[data-role="eliminated-player"]',
      );
      expect(checkboxes).toHaveLength(2);
      expect(checkboxes[0].dataset.player).toBe('1');
      expect(labelText(checkboxes[0])).toContain('Spider-Man');
      expect(checkboxes[1].dataset.player).toBe('2');
      expect(labelText(checkboxes[1])).toContain('Iron Man');
      expect([...checkboxes].every((input) => !input.disabled)).toBe(true);
    }

    const expertScenario5 = createOptionsHarness(
      run002({
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'EXPERT',
        scenarios: scenariosWith('scenario5'),
      }),
      'scenario5',
    );
    expect(expertScenario5.container.childNodes).toHaveLength(0);
  });

  it('renders no modal option controls for Scenario 5', () => {
    const harness = createOptionsHarness(
      run002({ scenarios: scenariosWith('scenario5') }),
      'scenario5',
    );
    expect(harness.container.childNodes).toHaveLength(0);
    expect(harness.container.querySelector(INLINE_OPTION_SELECTOR)).toBeNull();
  });

  it('updates the Scenario 1 draft with earned units and headhunter state without calling save', () => {
    const run = run002({ scenarios: scenariosWith('scenario1') });
    const harness = createOptionsHarness(run, 'scenario1');

    const earned = required<HTMLInputElement>(harness.container, '[data-role="earned-units"]');
    setInputValue(earned, '3');
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario1.earnedUnits).toBe(3);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');

    const headhunter = required<HTMLInputElement>(
      harness.container,
      '[data-role="headhunter-defeated"]',
    );
    setCheckbox(headhunter, true);
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario1.headhunterDefeated).toBe(true);
    expect(run.scenarios.scenario1.earnedUnits).toBeUndefined();
    expect(harness.save).not.toHaveBeenCalled();
    expect(harness.notifications).toEqual([]);
  });

  it('updates the Scenario 4 draft with evasion counters without calling save', () => {
    const run = run002({ scenarios: scenariosWith('scenario4') });
    const harness = createOptionsHarness(run, 'scenario4');

    const evasion = required<HTMLInputElement>(harness.container, '[data-role="evasion-counters"]');
    setInputValue(evasion, '2');

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario4.evasionCounters).toBe(2);
    expect(harness.draft.scenarios.scenario4.status).toBe('CURRENT');
    expect(harness.save).not.toHaveBeenCalled();
  });

  it('updates the Expert eliminated-players draft without calling save', () => {
    const run = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { ...player(1, 'Spider-Man'), currentHp: 10 },
        { ...player(2, 'Iron Man'), currentHp: 9 },
      ],
      scenarios: scenariosWith('scenario3'),
    });
    const harness = createOptionsHarness(run, 'scenario3');

    const second = required<HTMLInputElement>(
      harness.container,
      '[data-role="eliminated-player"][data-player="2"]',
    );
    setCheckbox(second, true);

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario3.eliminatedPlayers).toEqual([2]);
    expect(harness.save).not.toHaveBeenCalled();
  });

  it('notifies with the Spanish message and keeps the draft on a blocked units reduction', () => {
    const run = run002({
      scenarios: scenariosWith('scenario1', { scenario1: { earnedUnits: 3 } }),
    });
    run.players[0].purchasedMarketCards = [{ cardId: '1' }];
    const harness = createOptionsHarness(run, 'scenario1');

    const earned = required<HTMLInputElement>(harness.container, '[data-role="earned-units"]');
    expect(earned.value).toBe('3');
    setInputValue(earned, '0');

    expect(harness.notifications).toContain(
      'No puedes reducir las unidades conseguidas: algún jugador tendría unidades disponibles negativas.',
    );
    expect(harness.applied).toHaveLength(0);
    expect(harness.draft.scenarios.scenario1.earnedUnits).toBe(3);
    expect(harness.save).not.toHaveBeenCalled();
  });

  it('renders the approved step-1 groups and instructions for scenarios 1 to 4', () => {
    const unitTexts: Readonly<Record<string, string>> = {
      scenario1:
        'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 si el Plan principal está en la etapa 1B («Invasión extraterrestre»).',
      scenario2:
        'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 carta en la Colección y 1 si no hay Amenaza sobre el Plan principal.',
      scenario3:
        'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 por cada 2 Planes secundarios de Artefactos galácticos en la zona de victoria.',
      scenario4:
        'Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 contador de Evasión sobre la Nave de Nébula y 1 si el Plan principal está en la etapa 1B («El arte de la evasión»).',
    };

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

    for (const [key, text] of Object.entries(unitTexts)) {
      const harness = createOptionsHarness(run002({ scenarios: scenariosWith(key) }), key);
      const units = group(harness.container, 'earned-units-group', 'Unidades conseguidas', text);
      expect(units.querySelector('[data-role="earned-units"]')).not.toBeNull();

      const headhunter = group(
        harness.container,
        'headhunter-group',
        'Cazador de cabezas badoon',
        'Marca esta casilla si el «Cazador de cabezas badoon» está en la zona de victoria.',
      );
      expect(headhunter.querySelector('[data-role="headhunter-defeated"]')).not.toBeNull();

      const evasion = harness.container.querySelector('[data-role="evasion-counters-group"]');
      if (key === 'scenario4') {
        const evasionGroup = group(
          harness.container,
          'evasion-counters-group',
          'Contadores de Evasión',
          'Anota el número de contadores de Evasión que haya sobre la Nave de Nébula.',
        );
        expect(evasionGroup.querySelector('[data-role="evasion-counters"]')).not.toBeNull();
      } else {
        expect(evasion).toBeNull();
      }
    }

    const expert = createOptionsHarness(
      run002({
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'EXPERT',
        scenarios: scenariosWith('scenario3'),
      }),
      'scenario3',
    );
    const eliminated = required<HTMLFieldSetElement>(
      expert.container,
      '[data-role="eliminated-players"]',
    );
    expect(
      eliminated.querySelector('p[data-role="scenario-instruction"]')?.textContent,
    ).toBe(
      'Marca los jugadores derrotados durante el escenario; en Experto no participan en las instrucciones de victoria.',
    );
  });
});

describe('campaign 002 modal validation', () => {
  it('requires Scenario 4 evasion counters while Scenario 4 is current', () => {
    const missing = run002({ scenarios: scenariosWith('scenario4') });
    const { section } = setup(missing);
    expect(section.validateScenarioSuccess(missing, 'scenario4')).toBe(
      'Registra los Contadores de Evasión antes de superar el escenario.',
    );

    const explicitNull = run002({
      scenarios: scenariosWith('scenario4', { scenario4: { evasionCounters: null } }),
    });
    expect(section.validateScenarioSuccess(explicitNull, 'scenario4')).toBe(
      'Registra los Contadores de Evasión antes de superar el escenario.',
    );
  });

  it('accepts recorded evasion counters and returns no message for other scenarios', () => {
    const { section } = setup(run002());

    const zero = run002({
      scenarios: scenariosWith('scenario4', { scenario4: { evasionCounters: 0 } }),
    });
    expect(section.validateScenarioSuccess(zero, 'scenario4')).toBeUndefined();

    const recorded = run002({
      scenarios: scenariosWith('scenario4', { scenario4: { evasionCounters: 2 } }),
    });
    expect(section.validateScenarioSuccess(recorded, 'scenario4')).toBeUndefined();

    const other = run002({ scenarios: scenariosWith('scenario1') });
    expect(section.validateScenarioSuccess(other, 'scenario1')).toBeUndefined();

    const pendingScenario4 = run002({ scenarios: scenariosWith('scenario1') });
    expect(section.validateScenarioSuccess(pendingScenario4, 'scenario4')).toBeUndefined();

    const successfulScenario4 = run002({
      scenarios: scenariosWith('scenario5', { scenario4: { evasionCounters: null } }),
    });
    expect(section.validateScenarioSuccess(successfulScenario4, 'scenario4')).toBeUndefined();
  });
});

describe('campaign 002 scenario option summaries', () => {
  it('summarizes earned units and headhunter state for scenarios 1-4 as read-only text', () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3, headhunterDefeated: true },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 0, headhunterDefeated: false },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 2 },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, headhunterDefeated: true, evasionCounters: 2 },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });

    const scenario1 = summarize(run, 'scenario1');
    expect(scenario1.textContent).toContain('Unidades conseguidas: 3');
    expect(scenario1.textContent).toContain('Cazador de cabezas derrotado: Sí');
    expect(scenario1.querySelector('input, select, textarea, button')).toBeNull();
    expect(scenario1.textContent).not.toContain('Jugadores eliminados');

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('Unidades conseguidas: 0');
    expect(scenario2.textContent).toContain('Cazador de cabezas derrotado: No');
    expect(scenario2.querySelector('input, select, textarea, button')).toBeNull();

    const scenario3 = summarize(run, 'scenario3');
    expect(scenario3.textContent).toContain('Unidades conseguidas: 2');
    expect(scenario3.textContent).toContain('Cazador de cabezas derrotado: No');
    expect(scenario3.querySelector('input, select, textarea, button')).toBeNull();

    const scenario4 = summarize(run, 'scenario4');
    expect(scenario4.textContent).toContain('Unidades conseguidas: 1');
    expect(scenario4.textContent).toContain('Cazador de cabezas derrotado: Sí');
    expect(scenario4.textContent).toContain('Contadores de Evasión: 2');
    expect(scenario4.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('summarizes Scenario 4 evasion counters as an em dash when stored counters are null', () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', evasionCounters: null },
        scenario5: { status: 'PENDING' },
      },
    });
    const scenario4 = summarize(run, 'scenario4');
    expect(scenario4.textContent).toContain('Contadores de Evasión: —');
    expect(scenario4.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('summarizes Expert eliminated players by hero name or Ninguno', () => {
    const run = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { ...player(1, 'Spider-Man'), currentHp: 10 },
        { ...player(2, 'Iron Man'), currentHp: 9 },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 1, eliminatedPlayers: [2] },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 1, eliminatedPlayers: [] },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1, eliminatedPlayers: [1, 2] },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 0 },
        scenario5: { status: 'PENDING' },
      },
    });

    const scenario1 = summarize(run, 'scenario1');
    expect(scenario1.textContent).toContain('Jugadores eliminados: Iron Man');
    expect(scenario1.querySelector('input, select, textarea, button')).toBeNull();

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('Jugadores eliminados: Ninguno');
    expect(scenario2.querySelector('input, select, textarea, button')).toBeNull();

    const scenario3 = summarize(run, 'scenario3');
    expect(scenario3.textContent).toContain('Jugadores eliminados: Spider-Man, Iron Man');
    expect(scenario3.querySelector('input, select, textarea, button')).toBeNull();

    const scenario4 = summarize(run, 'scenario4');
    expect(scenario4.textContent).toContain('Jugadores eliminados: Ninguno');
  });

  it('appends nothing to the summary container for Scenario 5', () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', evasionCounters: 0 },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const scenario5 = summarize(run, 'scenario5');
    expect(scenario5.childNodes).toHaveLength(0);
  });
});

describe('campaign 002 scenario controls', () => {
  it('renders no inline option controls on current, successful, pending or terminal rows', () => {
    const active = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { ...player(1, 'Spider-Man'), currentHp: 10 },
        { ...player(2, 'Iron Man'), currentHp: 9 },
      ],
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          earnedUnits: 3,
          headhunterDefeated: true,
          eliminatedPlayers: [1],
        },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 2 },
        scenario5: { status: 'CURRENT' },
      },
    });
    const { section } = setup(active);

    for (const readOnly of [false, true]) {
      for (const key of SCENARIO_KEYS) {
        const row = mountScenario(section, active, key, readOnly);
        expect(row.querySelector(INLINE_OPTION_SELECTOR)).toBeNull();
        expect(row.querySelector('input, select, textarea')).toBeNull();
      }
    }

    const pending = run002();
    const pendingRow = mountScenario(setup(pending).section, pending, 'scenario4');
    expect(pendingRow.querySelector(INLINE_OPTION_SELECTOR)).toBeNull();
  });

  it('shows the derived Pincer Maneuver threat on scenario 5', () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', evasionCounters: 2 },
        scenario5: { status: 'CURRENT' },
      },
    });
    const { section } = setup(run);
    const row = mountScenario(section, run, 'scenario5');
    const threat = required(row, '[data-role="pincer-threat"]');
    expect(threat.textContent).toContain('Amenaza en Pincer Maneuver: 1');

    const pendingRow = mountScenario(setup(run002()).section, run002(), 'scenario5');
    expect(required(pendingRow, '[data-role="pincer-threat"]').textContent).toContain(
      'Amenaza en Pincer Maneuver: —',
    );
  });

  it('offers reopen only for the last successful scenario and confirms it', async () => {
    const run = run002();
    const { section, confirm, save } = setup(run);

    const lastRow = mountScenario(section, run, 'scenario2');
    expect(lastRow.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    lastRow.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario2.status).toBe('CURRENT');

    const earlierRow = mountScenario(section, run, 'scenario1');
    expect(earlierRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(earlierRow.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('confirms the destructive revert before resetting', async () => {
    const run = run002();
    const { section, confirm, save } = setup(run);
    const row = mountScenario(section, run, 'scenario1');

    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.status).toBe('CURRENT');
  });

  it('does not reopen or revert when the confirmation is declined', async () => {
    const run = run002();
    const { section, save, confirm } = setup(run);
    confirm.mockReturnValue(false);

    const row = mountScenario(section, run, 'scenario2');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();

    await Promise.resolve();
    expect(save).not.toHaveBeenCalled();
  });

  it('serializes rapid section mutations and builds each from the latest saved run', async () => {
    const run = run002();
    run.cardsInCollection = ['Carta A'];
    const { section, saves, resolvers } = deferredSetup();
    section.render(run, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    const firstInput = section.element.querySelector<HTMLInputElement>(
      '[data-role="collection-input"]',
    );
    if (firstInput) firstInput.value = 'Carta B';
    section.element
      .querySelector<HTMLButtonElement>('[data-action="save-collection-card"]')
      ?.click();

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    const inputs = section.element.querySelectorAll<HTMLInputElement>(
      '[data-role="collection-input"]',
    );
    if (inputs[1]) inputs[1].value = 'Carta C';
    section.element
      .querySelectorAll<HTMLButtonElement>('[data-action="save-collection-card"]')[1]
      ?.click();

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0]();
    await vi.waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].cardsInCollection).toEqual(['Carta A', 'Carta B', 'Carta C']);
    resolvers[1]();
  });

  it('stops queued section mutations after a failed save', async () => {
    const run = run002();
    const saves: CampaignRun[] = [];
    const resolvers: Array<(saved: boolean) => void> = [];
    const save = vi.fn((next: CampaignRun) => {
      saves.push(next);
      return new Promise<boolean>((resolve) => {
        resolvers.push(resolve);
      });
    });
    const section = createCampaign002Section({ save, confirm: () => true, notify: vi.fn() });
    section.render(run, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    const firstInput = section.element.querySelector<HTMLInputElement>(
      '[data-role="collection-input"]',
    );
    if (firstInput) firstInput.value = 'Carta B';
    section.element
      .querySelector<HTMLButtonElement>('[data-action="save-collection-card"]')
      ?.click();

    section.element.querySelector<HTMLButtonElement>('[data-action="add-collection-card"]')?.click();
    const secondInput = section.element.querySelectorAll<HTMLInputElement>(
      '[data-role="collection-input"]',
    )[1];
    if (secondInput) secondInput.value = 'Carta C';
    section.element
      .querySelectorAll<HTMLButtonElement>('[data-action="save-collection-card"]')[1]
      ?.click();

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0](false);
    await Promise.resolve();
    await Promise.resolve();
    expect(saves).toHaveLength(1);
  });

  it('renders terminal scenario summaries read-only without interactive option controls', () => {
    const run = run002({
      status: 'COMPLETED',
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { ...player(1, 'Spider-Man'), currentHp: 10 },
        { ...player(2, 'Iron Man'), currentHp: 9 },
      ],
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          earnedUnits: 3,
          headhunterDefeated: true,
          eliminatedPlayers: [1],
        },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 2 },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const { section } = setup(run);

    const row = mountScenario(section, run, 'scenario1', true);
    expect(row.querySelector(INLINE_OPTION_SELECTOR)).toBeNull();
    expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();
    expect(row.querySelector('input, select, textarea, button')).toBeNull();

    const summary = summarize(run, 'scenario1');
    expect(summary.textContent).toContain('Unidades conseguidas: 3');
    expect(summary.textContent).toContain('Cazador de cabezas derrotado: Sí');
    expect(summary.textContent).toContain('Jugadores eliminados: Spider-Man');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();

    const evasionRow = mountScenario(section, run, 'scenario4', true);
    expect(evasionRow.querySelector(INLINE_OPTION_SELECTOR)).toBeNull();
    expect(evasionRow.querySelector('input, select, textarea, button')).toBeNull();
    const evasionSummary = summarize(run, 'scenario4');
    expect(evasionSummary.textContent).toContain('Contadores de Evasión: 2');
    expect(evasionSummary.querySelector('input, select, textarea, button')).toBeNull();
  });
});
