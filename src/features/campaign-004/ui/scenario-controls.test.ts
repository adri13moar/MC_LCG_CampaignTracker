import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, ScenarioEntry, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { createCampaign004ReputationSection } from './campaign-004-reputation';
import type { Campaign004ReputationSection } from './campaign-004-reputation';
import type { Campaign004UiDeps } from './scenario-controls';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

const INLINE_OPTION_SELECTORS = [
  '[data-role="victory-points"]',
  '[data-role="reputation-condition"]',
  '[data-role="scenario-reputation-total"]',
  '[data-role="community-service"]',
  '[data-action="community-random"]',
  '[data-role="waking-nightmare"]',
  '[data-action="nightmare-increment"]',
  '[data-action="nightmare-decrement"]',
  '[data-role="light-at-end-threat"]',
  '[data-role="last-ones-standing"]',
  '[data-role="villain-select"]',
  '[data-action="add-villain"]',
  '[data-action="remove-villain"]',
  '[data-role="inherited-villains"]',
  '[data-role="final-reputation-score"]',
  '[data-action="clear-final-score"]',
];

function calculator(victoryPoints: number, checked = 0) {
  return {
    victoryPoints,
    noMinionsInPlay: checked >= 1,
    noSideSchemesInPlay: checked >= 2,
    noMainSchemeThreat: checked >= 3,
    under18AccelerationTokens: checked >= 4,
    noHeroDefeated: checked >= 5,
  };
}

function scenariosWith(
  current: string,
  overrides: Partial<Record<string, Partial<ScenarioEntry>>> = {},
): Record<string, ScenarioEntry> {
  const currentIndex = SCENARIO_KEYS.indexOf(current as (typeof SCENARIO_KEYS)[number]);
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
    result[key] = { status, ...overrides[key] };
  });
  return result;
}

function run004(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: scenariosWith('scenario1'),
    ...overrides,
  });
}

interface Campaign004ModalSection extends Campaign004ReputationSection {
  appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void;
}

function setup() {
  const apply = vi.fn<Campaign004UiDeps['apply']>(async () => true);
  const transition = vi.fn<Campaign004UiDeps['transition']>(async () => true);
  const confirm = vi.fn<Campaign004UiDeps['confirm']>(() => true);
  const section = createCampaign004ReputationSection({
    apply,
    transition,
    confirm,
  }) as Campaign004ModalSection;
  return { section, apply, transition, confirm };
}

function required<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function changeValue(element: HTMLInputElement | HTMLSelectElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function toggleCheckbox(element: HTMLInputElement, checked: boolean): void {
  element.checked = checked;
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

interface OptionsHarness {
  container: HTMLElement;
  applied: CampaignRun[];
  notifications: string[];
  readonly draft: CampaignRun;
}

function createOptionsHarness(
  section: Campaign004ModalSection,
  run: CampaignRun,
  scenarioKey: string,
): OptionsHarness {
  const container = document.createElement('div');
  container.dataset.role = 'scenario-success-options';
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

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 004 modal scenario option editors', () => {
  it('renders the calculator, conditions, reputation total and community controls for scenarios 1 to 4', () => {
    const { section } = setup();

    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
      const run = run004({
        scenarios: scenariosWith(key, {
          [key]: { reputationCalculator: calculator(4, 2), communityServiceCard: '1' },
        }),
      });
      const harness = createOptionsHarness(section, run, key);

      const victory = required<HTMLInputElement>(
        harness.container,
        `[data-role="victory-points"][data-scenario="${key}"]`,
      );
      expect(victory.type).toBe('number');
      expect(victory.min).toBe('0');
      expect(victory.step).toBe('1');
      expect(victory.value).toBe('4');
      expect(victory.disabled).toBe(false);

      const conditions = Array.from(
        harness.container.querySelectorAll<HTMLInputElement>(
          `[data-role="reputation-condition"][data-scenario="${key}"]`,
        ),
      );
      expect(conditions.map((checkbox) => checkbox.dataset.condition)).toEqual([
        'noMinionsInPlay',
        'noSideSchemesInPlay',
        'noMainSchemeThreat',
        'under18AccelerationTokens',
        'noHeroDefeated',
      ]);
      expect(conditions.filter((checkbox) => checkbox.checked)).toHaveLength(2);
      expect(harness.container.textContent).toContain('No hay Esbirros en juego');
      expect(harness.container.textContent).toContain('No hay Planes secundarios en juego');
      expect(harness.container.textContent).toContain('No hay Amenaza sobre el Plan principal');
      expect(harness.container.textContent).toContain(
        'Hay menos de 1 ficha de Aceleración en juego',
      );
      expect(harness.container.textContent).toContain('Ningún Superhéroe ha sido derrotado');
      expect(
        required(harness.container, '[data-role="scenario-reputation-total"]').textContent,
      ).toBe('Total de reputación: 6');

      const select = required<HTMLSelectElement>(
        harness.container,
        `[data-role="community-service"][data-scenario="${key}"]`,
      );
      expect(select.value).toBe('1');
      expect(Array.from(select.options).map((option) => option.value)).toEqual([
        '',
        '1',
        '2',
        '3',
        '4',
        '5',
      ]);
      expect(select.options[0].textContent).toBe('Sin carta');

      const random = required<HTMLButtonElement>(
        harness.container,
        `[data-action="community-random"][data-scenario="${key}"]`,
      );
      expect(random.textContent).toBe('Aleatorio');
      expect(random.disabled).toBe(false);
      expect(harness.applied).toHaveLength(0);
    }
  });

  it('applies calculator, condition and community edits to the draft through handlers without persisted deps', () => {
    const { section, apply, transition } = setup();
    const run = run004({ scenarios: scenariosWith('scenario1') });
    const harness = createOptionsHarness(section, run, 'scenario1');

    changeValue(
      required<HTMLInputElement>(
        harness.container,
        '[data-role="victory-points"][data-scenario="scenario1"]',
      ),
      '7',
    );
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario1.reputationCalculator).toMatchObject({
      victoryPoints: 7,
    });
    expect(harness.notifications).toHaveLength(0);
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
    expect(
      required(harness.container, '[data-role="scenario-reputation-total"]').textContent,
    ).toBe('Total de reputación: 7');

    toggleCheckbox(
      required<HTMLInputElement>(
        harness.container,
        '[data-role="reputation-condition"][data-scenario="scenario1"][data-condition="noSideSchemesInPlay"]',
      ),
      true,
    );
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario1.reputationCalculator).toMatchObject({
      victoryPoints: 7,
      noSideSchemesInPlay: true,
    });
    expect(harness.notifications).toHaveLength(0);
    expect(
      required(harness.container, '[data-role="scenario-reputation-total"]').textContent,
    ).toBe('Total de reputación: 8');

    changeValue(
      required<HTMLSelectElement>(
        harness.container,
        '[data-role="community-service"][data-scenario="scenario1"]',
      ),
      '4',
    );
    expect(harness.applied).toHaveLength(3);
    expect(harness.draft.scenarios.scenario1.communityServiceCard).toBe('4');

    changeValue(
      required<HTMLSelectElement>(
        harness.container,
        '[data-role="community-service"][data-scenario="scenario1"]',
      ),
      '',
    );
    expect(harness.applied).toHaveLength(4);
    expect(harness.draft.scenarios.scenario1).not.toHaveProperty('communityServiceCard');
    expect(harness.notifications).toHaveLength(0);
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('selects a random available community card on the draft and excludes cards used elsewhere', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { section, apply, transition } = setup();
    const run = run004({
      scenarios: scenariosWith('scenario2', {
        scenario1: { communityServiceCard: '2' },
      }),
    });
    const harness = createOptionsHarness(section, run, 'scenario2');

    const select = required<HTMLSelectElement>(
      harness.container,
      '[data-role="community-service"][data-scenario="scenario2"]',
    );
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      '',
      '1',
      '3',
      '4',
      '5',
    ]);
    expect(Array.from(select.options).map((option) => option.textContent)).not.toContain(
      'Gato subido a un árbol',
    );
    expect(Array.from(select.options).map((option) => option.textContent)).toContain(
      'Atraco en un callejón',
    );

    const random = required<HTMLButtonElement>(
      harness.container,
      '[data-action="community-random"][data-scenario="scenario2"]',
    );
    expect(random.disabled).toBe(false);
    random.click();
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario2.communityServiceCard).toBe('1');
    expect(harness.notifications).toHaveLength(0);
    expect(
      required<HTMLSelectElement>(
        harness.container,
        '[data-role="community-service"][data-scenario="scenario2"]',
      ).value,
    ).toBe('1');
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('notifies the Spanish domain error and keeps the draft for invalid modal mutations', () => {
    const { section, apply, transition } = setup();

    const victoryHarness = createOptionsHarness(
      section,
      run004({
        scenarios: scenariosWith('scenario1', {
          scenario1: { reputationCalculator: calculator(3) },
        }),
      }),
      'scenario1',
    );
    changeValue(
      required<HTMLInputElement>(
        victoryHarness.container,
        '[data-role="victory-points"][data-scenario="scenario1"]',
      ),
      '1.5',
    );
    expect(victoryHarness.applied).toHaveLength(0);
    expect(victoryHarness.notifications).toEqual([
      'Los puntos de Victoria deben ser un entero igual o mayor que 0.',
    ]);
    expect(victoryHarness.draft.scenarios.scenario1.reputationCalculator).toEqual(calculator(3));

    const communityRun = run004({
      scenarios: scenariosWith('scenario2', {
        scenario1: { communityServiceCard: '2' },
      }),
    });
    const communityHarness = createOptionsHarness(section, communityRun, 'scenario2');
    const select = required<HTMLSelectElement>(
      communityHarness.container,
      '[data-role="community-service"][data-scenario="scenario2"]',
    );
    const unavailable = document.createElement('option');
    unavailable.value = '2';
    unavailable.textContent = 'Gato subido a un árbol';
    select.append(unavailable);
    changeValue(select, '2');
    expect(communityHarness.applied).toHaveLength(0);
    expect(communityHarness.notifications).toEqual([
      'Esa carta ya está asignada a otro escenario.',
    ]);
    expect(communityHarness.draft.scenarios.scenario2).not.toHaveProperty('communityServiceCard');

    const nightmareHarness = createOptionsHarness(
      section,
      run004({
        scenarios: scenariosWith('scenario3', {
          scenario3: { wakingNightmareCount: 2 },
        }),
      }),
      'scenario3',
    );
    changeValue(
      required<HTMLInputElement>(nightmareHarness.container, '[data-role="waking-nightmare"]'),
      '1.5',
    );
    expect(nightmareHarness.applied).toHaveLength(0);
    expect(nightmareHarness.notifications).toEqual([
      'Pesadilla viviente debe ser un entero igual o mayor que 0.',
    ]);
    expect(nightmareHarness.draft.scenarios.scenario3.wakingNightmareCount).toBe(2);

    const finalHarness = createOptionsHarness(
      section,
      run004({
        scenarios: scenariosWith('scenario5', {
          scenario5: { finalReputationScore: 5 },
        }),
      }),
      'scenario5',
    );
    changeValue(
      required<HTMLInputElement>(finalHarness.container, '[data-role="final-reputation-score"]'),
      '1.5',
    );
    expect(finalHarness.applied).toHaveLength(0);
    expect(finalHarness.notifications).toEqual([
      'La puntuación final debe ser un entero entre 0 y 25.',
    ]);
    expect(finalHarness.draft.scenarios.scenario5.finalReputationScore).toBe(5);

    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('locks the calculator and community controls outside an in-progress current scenario', () => {
    const { section } = setup();

    for (const status of ['PENDING', 'FAILED', 'SUCCESSFUL'] as const) {
      const run = run004({
        scenarios: scenariosWith('scenario1', {
          scenario1: { status, reputationCalculator: calculator(4, 1), communityServiceCard: '1' },
        }),
      });
      const harness = createOptionsHarness(section, run, 'scenario1');
      expect(
        required<HTMLInputElement>(
          harness.container,
          '[data-role="victory-points"][data-scenario="scenario1"]',
        ).disabled,
      ).toBe(true);
      expect(
        required<HTMLSelectElement>(
          harness.container,
          '[data-role="community-service"][data-scenario="scenario1"]',
        ).disabled,
      ).toBe(true);
      expect(
        required<HTMLButtonElement>(
          harness.container,
          '[data-action="community-random"][data-scenario="scenario1"]',
        ).disabled,
      ).toBe(true);
      expect(
        Array.from(
          harness.container.querySelectorAll<HTMLInputElement>(
            '[data-role="reputation-condition"][data-scenario="scenario1"]',
          ),
        ).every((checkbox) => checkbox.disabled),
      ).toBe(true);
    }

    const terminal = run004({
      status: 'COMPLETED',
      endDate: '2026-12-09',
      scenarios: scenariosWith('scenario1', {
        scenario1: { reputationCalculator: calculator(4, 1) },
      }),
    });
    const terminalHarness = createOptionsHarness(section, terminal, 'scenario1');
    expect(
      required<HTMLInputElement>(terminalHarness.container, '[data-role="victory-points"]').disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(terminalHarness.container, '[data-action="community-random"]')
        .disabled,
    ).toBe(true);
  });

  it('locks the scenario 3 to 5 controls on a terminal run', () => {
    const { section } = setup();
    const terminal = run004({
      status: 'COMPLETED',
      endDate: '2026-12-09',
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', wakingNightmareCount: 2 },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro'] },
        scenario5: { status: 'CURRENT' },
      },
    });

    const nightmare = createOptionsHarness(section, terminal, 'scenario3');
    expect(
      required<HTMLInputElement>(nightmare.container, '[data-role="waking-nightmare"]').disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(nightmare.container, '[data-action="nightmare-decrement"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(nightmare.container, '[data-action="nightmare-increment"]')
        .disabled,
    ).toBe(true);

    const villains = createOptionsHarness(section, terminal, 'scenario4');
    expect(
      required<HTMLButtonElement>(
        villains.container,
        '[data-action="remove-villain"][data-villain="Electro"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLSelectElement>(villains.container, '[data-role="villain-select"]').disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(villains.container, '[data-action="add-villain"]').disabled,
    ).toBe(true);

    const finalScore = createOptionsHarness(section, terminal, 'scenario5');
    expect(
      required<HTMLInputElement>(finalScore.container, '[data-role="final-reputation-score"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(finalScore.container, '[data-action="clear-final-score"]')
        .disabled,
    ).toBe(true);
  });

  it('edits the waking nightmare count with the input and stepper buttons on the draft', () => {
    const { section, apply, transition } = setup();
    const run = run004({
      scenarios: scenariosWith('scenario3', { scenario3: { wakingNightmareCount: 2 } }),
    });
    const harness = createOptionsHarness(section, run, 'scenario3');

    const input = required<HTMLInputElement>(harness.container, '[data-role="waking-nightmare"]');
    expect(input.type).toBe('number');
    expect(input.min).toBe('0');
    expect(input.step).toBe('1');
    expect(input.value).toBe('2');
    expect(input.disabled).toBe(false);
    const decrement = required<HTMLButtonElement>(
      harness.container,
      '[data-action="nightmare-decrement"]',
    );
    const increment = required<HTMLButtonElement>(
      harness.container,
      '[data-action="nightmare-increment"]',
    );
    expect(decrement.textContent).toBe('−');
    expect(increment.textContent).toBe('+');
    expect(decrement.disabled).toBe(false);
    expect(increment.disabled).toBe(false);

    changeValue(input, '4');
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario3.wakingNightmareCount).toBe(4);
    expect(harness.notifications).toHaveLength(0);

    required<HTMLButtonElement>(
      harness.container,
      '[data-action="nightmare-increment"]',
    ).click();
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario3.wakingNightmareCount).toBe(5);

    required<HTMLButtonElement>(
      harness.container,
      '[data-action="nightmare-decrement"]',
    ).click();
    expect(harness.applied).toHaveLength(3);
    expect(harness.draft.scenarios.scenario3.wakingNightmareCount).toBe(4);

    const zeroRun = run004({
      scenarios: scenariosWith('scenario3', { scenario3: { wakingNightmareCount: 0 } }),
    });
    const zeroHarness = createOptionsHarness(section, zeroRun, 'scenario3');
    const zeroDecrement = required<HTMLButtonElement>(
      zeroHarness.container,
      '[data-action="nightmare-decrement"]',
    );
    expect(zeroDecrement.disabled).toBe(true);
    required<HTMLButtonElement>(
      zeroHarness.container,
      '[data-action="nightmare-increment"]',
    ).click();
    expect(zeroHarness.draft.scenarios.scenario3.wakingNightmareCount).toBe(1);
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('adds and removes unique last-ones-standing villains on the draft and shows the La luz al final del túnel threat', () => {
    const { section, apply, transition } = setup();
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', wakingNightmareCount: 3 },
        scenario4: { status: 'CURRENT', lastOnesStanding: ['Doctor Octopus'] },
        scenario5: { status: 'PENDING' },
      },
    });
    const harness = createOptionsHarness(section, run, 'scenario4');

    expect(
      required(harness.container, '[data-role="light-at-end-threat"]').textContent,
    ).toBe('Amenaza en «La luz al final del túnel»: 3');
    const list = required(harness.container, '[data-role="last-ones-standing"]');
    expect(list.querySelectorAll('li')).toHaveLength(1);
    expect(
      required<HTMLButtonElement>(
        harness.container,
        '[data-action="remove-villain"][data-villain="Doctor Octopus"]',
      ).disabled,
    ).toBe(false);
    const select = required<HTMLSelectElement>(harness.container, '[data-role="villain-select"]');
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      'Electro',
      'Duende',
      'Kraven el Cazador',
      'Escorpión',
      'Buitre',
    ]);
    expect(
      required<HTMLButtonElement>(harness.container, '[data-action="add-villain"]').disabled,
    ).toBe(false);

    changeValue(select, 'Electro');
    required<HTMLButtonElement>(harness.container, '[data-action="add-villain"]').click();
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario4.lastOnesStanding).toEqual([
      'Doctor Octopus',
      'Electro',
    ]);
    expect(harness.notifications).toHaveLength(0);
    expect(
      Array.from(
        required<HTMLSelectElement>(harness.container, '[data-role="villain-select"]').options,
      ).map((option) => option.value),
    ).not.toContain('Electro');

    required<HTMLButtonElement>(
      harness.container,
      '[data-action="remove-villain"][data-villain="Doctor Octopus"]',
    ).click();
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario4.lastOnesStanding).toEqual(['Electro']);

    const full = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: {
          status: 'CURRENT',
          lastOnesStanding: [
            'Doctor Octopus',
            'Electro',
            'Duende',
            'Kraven el Cazador',
            'Escorpión',
            'Buitre',
          ],
        },
        scenario5: { status: 'PENDING' },
      },
    });
    const fullHarness = createOptionsHarness(section, full, 'scenario4');
    expect(
      required<HTMLButtonElement>(fullHarness.container, '[data-action="add-villain"]').disabled,
    ).toBe(true);
    expect(
      required<HTMLSelectElement>(fullHarness.container, '[data-role="villain-select"]').disabled,
    ).toBe(true);
    expect(fullHarness.container.querySelectorAll('[data-action="remove-villain"]')).toHaveLength(6);

    const withoutThreat = run004({
      scenarios: {
        scenario1: { status: 'PENDING' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'CURRENT', lastOnesStanding: [] },
        scenario5: { status: 'PENDING' },
      },
    });
    const dashHarness = createOptionsHarness(section, withoutThreat, 'scenario4');
    expect(
      required(dashHarness.container, '[data-role="light-at-end-threat"]').textContent,
    ).toBe('Amenaza en «La luz al final del túnel»: —');
    expect(
      required(dashHarness.container, '[data-role="last-ones-standing"]').textContent,
    ).not.toContain('Electro');
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('renders inherited villains and edits the final reputation score on the draft', () => {
    const { section, apply, transition } = setup();
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(1) },
        scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(12) },
        scenario3: { status: 'SUCCESSFUL', wakingNightmareCount: 2 },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro', 'Buitre'] },
        scenario5: { status: 'CURRENT' },
      },
    });
    const harness = createOptionsHarness(section, run, 'scenario5');

    expect(
      required(harness.container, '[data-role="inherited-villains"]').textContent,
    ).toBe('Últimos en pie: Electro, Buitre');
    const input = required<HTMLInputElement>(
      harness.container,
      '[data-role="final-reputation-score"]',
    );
    expect(input.type).toBe('number');
    expect(input.min).toBe('0');
    expect(input.max).toBe('25');
    expect(input.step).toBe('1');
    expect(input.value).toBe('13');
    expect(input.disabled).toBe(false);
    expect(
      required<HTMLButtonElement>(harness.container, '[data-action="clear-final-score"]').disabled,
    ).toBe(false);

    changeValue(input, '17');
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarios.scenario5.finalReputationScore).toBe(17);
    expect(harness.notifications).toHaveLength(0);
    expect(
      required<HTMLInputElement>(harness.container, '[data-role="final-reputation-score"]').value,
    ).toBe('17');

    required<HTMLButtonElement>(
      harness.container,
      '[data-action="clear-final-score"]',
    ).click();
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.scenarios.scenario5).not.toHaveProperty('finalReputationScore');
    expect(
      required<HTMLInputElement>(harness.container, '[data-role="final-reputation-score"]').value,
    ).toBe('13');

    changeValue(
      required<HTMLInputElement>(harness.container, '[data-role="final-reputation-score"]'),
      '',
    );
    expect(harness.applied).toHaveLength(3);
    expect(harness.draft.scenarios.scenario5).not.toHaveProperty('finalReputationScore');

    const emptyInherited = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: [] },
        scenario5: { status: 'CURRENT', finalReputationScore: 6 },
      },
    });
    const emptyHarness = createOptionsHarness(section, emptyInherited, 'scenario5');
    expect(
      required(emptyHarness.container, '[data-role="inherited-villains"]').textContent,
    ).toBe('Últimos en pie: —');
    expect(
      required<HTMLInputElement>(
        emptyHarness.container,
        '[data-role="final-reputation-score"]',
      ).value,
    ).toBe('6');
    expect(apply).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it('renders the step-1 groups, legends and exact instructions for scenarios 1 to 5', () => {
    const { section } = setup();

    function group(
      container: HTMLElement,
      role: string,
      legendText: string,
      instructionText: string,
    ): HTMLFieldSetElement {
      const fieldset = required<HTMLFieldSetElement>(container, `fieldset[data-role="${role}"]`);
      expect(fieldset.tagName).toBe('FIELDSET');
      expect(required<HTMLLegendElement>(fieldset, 'legend').textContent).toBe(legendText);
      const instruction = required<HTMLParagraphElement>(
        fieldset,
        'p[data-role="scenario-instruction"]',
      );
      expect(instruction.tagName).toBe('P');
      expect(instruction.textContent).toBe(instructionText);
      expect(instruction.previousElementSibling?.tagName).toBe('LEGEND');
      return fieldset;
    }

    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
      const run = run004({ scenarios: scenariosWith(key) });
      const harness = createOptionsHarness(section, run, key);

      const reputation = group(
        harness.container,
        'reputation-calculator-group',
        'Reputación del escenario',
        'Anota los Puntos de Victoria de la zona de victoria y marca cada condición que se cumpla para calcular la reputación del grupo.',
      );
      expect(reputation.querySelector('[data-role="victory-points"]')).not.toBeNull();
      expect(reputation.querySelectorAll('[data-role="reputation-condition"]')).toHaveLength(5);
      expect(reputation.querySelector('[data-role="scenario-reputation-total"]')).not.toBeNull();

      const community = group(
        harness.container,
        'community-service-group',
        'Servicios comunitarios',
        'Elige en la lista el Plan secundario del conjunto «Campaña – Servicios comunitarios» que esté en la zona de victoria. La lista solo muestra los que no se hayan elegido en otros escenarios.',
      );
      expect(community.querySelector('[data-role="community-service"]')).not.toBeNull();
      expect(community.querySelector('[data-action="community-random"]')).not.toBeNull();

      if (key === 'scenario3') {
        const nightmare = group(
          harness.container,
          'waking-nightmare-group',
          'Pesadilla viviente',
          'Cuenta el total de cartas de Ilusión que haya en los mazos de los jugadores y anota esa cifra.',
        );
        const input = required<HTMLInputElement>(nightmare, '[data-role="waking-nightmare"]');
        expect(input.getAttribute('aria-label')).toBe('Pesadilla viviente');
        expect(input.closest('label')).toBeNull();
        expect(nightmare.querySelector('label')).toBeNull();
        expect(nightmare.querySelector('[data-action="nightmare-decrement"]')).not.toBeNull();
        expect(nightmare.querySelector('[data-action="nightmare-increment"]')).not.toBeNull();
      }

      if (key === 'scenario4') {
        const lightAtEnd = group(
          harness.container,
          'light-at-end-group',
          'La luz al final del túnel',
          'La Amenaza inicial de este Plan secundario es la cifra anotada en «Pesadilla viviente» al ganar el escenario 3.',
        );
        expect(lightAtEnd.querySelector('[data-role="light-at-end-threat"]')).not.toBeNull();

        const lastOnesStanding = group(
          harness.container,
          'last-ones-standing-group',
          'Últimos en pie',
          'Anota los nombres de todos los Villanos que estén en juego al ganar el escenario.',
        );
        expect(lastOnesStanding.querySelector('[data-role="last-ones-standing"]')).not.toBeNull();
        expect(lastOnesStanding.querySelector('[data-role="villain-select"]')).not.toBeNull();
        expect(lastOnesStanding.querySelector('[data-action="add-villain"]')).not.toBeNull();
        expect(harness.container.querySelector('h4')).toBeNull();
      }
    }

    const finalRun = run004({
      scenarios: scenariosWith('scenario5', {
        scenario4: { lastOnesStanding: ['Electro'] },
      }),
    });
    const finalHarness = createOptionsHarness(section, finalRun, 'scenario5');
    const finalGroup = group(
      finalHarness.container,
      'final-reputation-group',
      'Reputación final',
      'Opcional: consulta la sección «Condiciones» y anota el número de casillas tachadas del medidor de reputación.',
    );
    const finalScore = required<HTMLInputElement>(
      finalGroup,
      '[data-role="final-reputation-score"]',
    );
    expect(finalScore.getAttribute('aria-label')).toBe('Puntuación de reputación final');
    expect(finalScore.closest('label')).toBeNull();
    expect(finalGroup.querySelector('label')).toBeNull();
    expect(finalGroup.querySelector('[data-action="clear-final-score"]')).not.toBeNull();

    const inherited = required(finalHarness.container, '[data-role="inherited-villains"]');
    expect(finalGroup.contains(inherited)).toBe(false);
    expect(inherited.textContent).toBe('Últimos en pie: Electro');
  });
});

describe('campaign 004 modal scenario summaries', () => {
  it('summarizes scenarios 1 to 4 in Spanish with read-only text', () => {
    const { section } = setup();
    const run = run004({
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          reputationCalculator: {
            ...calculator(7),
            noMinionsInPlay: true,
            noHeroDefeated: true,
          },
          communityServiceCard: '1',
        },
        scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(0) },
        scenario3: {
          status: 'SUCCESSFUL',
          reputationCalculator: { ...calculator(2), noMinionsInPlay: true },
          wakingNightmareCount: 2,
          communityServiceCard: '3',
        },
        scenario4: {
          status: 'SUCCESSFUL',
          reputationCalculator: { ...calculator(1), noSideSchemesInPlay: true },
          communityServiceCard: '4',
          lastOnesStanding: ['Electro', 'Duende'],
        },
        scenario5: { status: 'PENDING' },
      },
    });

    const summary1 = document.createElement('div');
    section.appendScenarioSummary(summary1, run, 'scenario1');
    expect(summary1.textContent).toContain('Puntos de Victoria: 7');
    expect(summary1.textContent).toContain('No hay Esbirros en juego');
    expect(summary1.textContent).toContain('Ningún Superhéroe ha sido derrotado');
    expect(summary1.textContent).not.toContain('No hay Planes secundarios en juego');
    expect(summary1.textContent).not.toContain('No hay Amenaza sobre el Plan principal');
    expect(summary1.textContent).not.toContain(
      'Hay menos de 1 ficha de Aceleración en juego',
    );
    expect(summary1.textContent).toContain('Total de reputación: 9');
    expect(summary1.textContent).toContain(
      'Carta de Servicio Comunitario: Atraco en un callejón',
    );
    expect(summary1.querySelector('input, select, textarea, button')).toBeNull();

    const summary2 = document.createElement('div');
    section.appendScenarioSummary(summary2, run, 'scenario2');
    expect(summary2.textContent).toContain('Puntos de Victoria: 0');
    expect(summary2.textContent).toContain('Condiciones de reputación: Ninguna');
    expect(summary2.textContent).not.toContain('No hay Esbirros en juego');
    expect(summary2.textContent).toContain('Total de reputación: 0');
    expect(summary2.textContent).toContain('Carta de Servicio Comunitario: Sin carta');
    expect(summary2.querySelector('input, select, textarea, button')).toBeNull();

    const summary3 = document.createElement('div');
    section.appendScenarioSummary(summary3, run, 'scenario3');
    expect(summary3.textContent).toContain('Total de reputación: 3');
    expect(summary3.textContent).toContain('Pesadilla viviente: 2');
    expect(summary3.textContent).toContain(
      'Carta de Servicio Comunitario: Secuaces atracadores',
    );
    expect(summary3.textContent).toContain('No hay Esbirros en juego');
    expect(summary3.textContent).not.toContain('Ningún Superhéroe ha sido derrotado');
    expect(summary3.querySelector('input, select, textarea, button')).toBeNull();

    const summary4 = document.createElement('div');
    section.appendScenarioSummary(summary4, run, 'scenario4');
    expect(summary4.textContent).toContain('Puntos de Victoria: 1');
    expect(summary4.textContent).toContain('No hay Planes secundarios en juego');
    expect(summary4.textContent).not.toContain('No hay Esbirros en juego');
    expect(summary4.textContent).toContain('Total de reputación: 2');
    expect(summary4.textContent).toContain('Carta de Servicio Comunitario: Descarrilamiento');
    expect(summary4.textContent).toMatch(/Amenaza en «La luz al final del túnel»: (2|—)/);
    expect(summary4.textContent).toContain('Últimos en pie: Electro, Duende');
    expect(summary4.querySelector('input, select, textarea, button')).toBeNull();

    const emptyVillains = run004({
      scenarios: {
        ...run.scenarios,
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: [] },
      },
    });
    const summary4Empty = document.createElement('div');
    section.appendScenarioSummary(summary4Empty, emptyVillains, 'scenario4');
    expect(summary4Empty.textContent).toContain('Últimos en pie: —');
  });

  it('summarizes scenario 5 final reputation and inherited villains read-only', () => {
    const { section } = setup();
    const run = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: ['Electro', 'Buitre'] },
        scenario5: { status: 'SUCCESSFUL', finalReputationScore: 17 },
      },
    });
    const summary = document.createElement('div');
    section.appendScenarioSummary(summary, run, 'scenario5');
    expect(summary.textContent).toContain('Puntuación de reputación final: 17');
    expect(summary.textContent).toContain('Últimos en pie: Electro, Buitre');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();

    const empty = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', lastOnesStanding: [] },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const emptySummary = document.createElement('div');
    section.appendScenarioSummary(emptySummary, empty, 'scenario5');
    expect(emptySummary.textContent).toContain('Puntuación de reputación final: —');
    expect(emptySummary.textContent).toContain('Últimos en pie: —');
    expect(emptySummary.querySelector('input, select, textarea, button')).toBeNull();
  });
});

describe('campaign 004 scenario row controls', () => {
  it('renders no inline scenario option controls on any scenario row or status', () => {
    const { section } = setup();
    const mixed = run004({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'FAILED' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const runs: Array<{ run: CampaignRun; readOnly: boolean }> = [
      { run: run004({ scenarios: scenariosWith('scenario1') }), readOnly: false },
      { run: run004({ scenarios: scenariosWith('scenario2') }), readOnly: false },
      { run: mixed, readOnly: false },
      { run: run004({ scenarios: scenariosWith('scenario5') }), readOnly: false },
      {
        run: run004({
          status: 'COMPLETED',
          endDate: '2026-12-09',
          scenarios: scenariosWith('scenario5'),
        }),
        readOnly: true,
      },
    ];

    for (const { run, readOnly } of runs) {
      for (const key of SCENARIO_KEYS) {
        const row = document.createElement('li');
        section.appendScenarioControls(row, run, key, readOnly);
        for (const selector of INLINE_OPTION_SELECTORS) {
          expect(row.querySelector(selector)).toBeNull();
        }
        expect(row.querySelector('[data-role="scenario-success-options"]')).toBeNull();
      }
    }
  });

  it('keeps reset and start row actions outside the modal options and routes them through confirm and transition', () => {
    const { section, apply, transition, confirm } = setup();
    const resetRun = run004({
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          reputationCalculator: calculator(9),
          communityServiceCard: '1',
          endingHp: { 1: 10 },
        },
        scenario2: {
          status: 'CURRENT',
          reputationCalculator: calculator(4),
          communityServiceCard: '2',
        },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const resetRow = document.createElement('li');
    section.appendScenarioControls(resetRow, resetRun, 'scenario1', false);
    const reset = required<HTMLButtonElement>(
      resetRow,
      '[data-action="reset-scenario"][data-scenario="scenario1"]',
    );
    expect(reset.textContent).toBe('Reiniciar escenario');
    expect(
      resetRow.querySelector(
        '[data-role="scenario-success-options"] [data-action="reset-scenario"]',
      ),
    ).toBeNull();
    reset.click();
    expect(confirm).toHaveBeenCalledWith(
      '¿Reiniciar el último escenario superado? Se borrarán sus datos de campaña y los de cualquier escenario posterior en curso.',
    );
    expect(transition).toHaveBeenCalledTimes(1);
    const resetResult = transition.mock.calls[0][0];
    expect(resetResult.ok).toBe(true);
    if (resetResult.ok) {
      expect(resetResult.run.scenarios.scenario1.status).toBe('PENDING');
      expect(resetResult.run.scenarios.scenario2.status).toBe('PENDING');
      expect(resetResult.run.scenarios.scenario1.reputationCalculator).toEqual(calculator(0));
      expect(resetResult.run.scenarios.scenario1.endingHp).toBeUndefined();
      expect(resetResult.run.scenarios.scenario2).not.toHaveProperty('communityServiceCard');
    }
    expect(apply).not.toHaveBeenCalled();

    const otherRow = document.createElement('li');
    section.appendScenarioControls(otherRow, resetRun, 'scenario2', false);
    expect(otherRow.querySelector('[data-action="reset-scenario"]')).toBeNull();

    const options = createOptionsHarness(section, resetRun, 'scenario2');
    expect(options.container.querySelector('[data-action="reset-scenario"]')).toBeNull();
    expect(options.container.querySelector('[data-action="start-scenario"]')).toBeNull();

    confirm.mockReturnValue(false);
    const declinedRow = document.createElement('li');
    section.appendScenarioControls(declinedRow, resetRun, 'scenario1', false);
    required<HTMLButtonElement>(
      declinedRow,
      '[data-action="reset-scenario"][data-scenario="scenario1"]',
    ).click();
    expect(transition).toHaveBeenCalledTimes(1);

    const startRun = run004({
      scenarios: {
        scenario1: { status: 'PENDING' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const startRow = document.createElement('li');
    section.appendScenarioControls(startRow, startRun, 'scenario1', false);
    const start = required<HTMLButtonElement>(
      startRow,
      '[data-action="start-scenario"][data-scenario="scenario1"]',
    );
    expect(start.textContent).toBe('Empezar');
    const startOptions = createOptionsHarness(section, startRun, 'scenario1');
    expect(startOptions.container.querySelector('[data-action="start-scenario"]')).toBeNull();
    expect(startOptions.container.querySelector('[data-action="reset-scenario"]')).toBeNull();
    start.click();
    expect(transition).toHaveBeenCalledTimes(2);
    const startResult = transition.mock.calls[1][0];
    expect(startResult.ok).toBe(true);
    if (startResult.ok) {
      expect(startResult.run.scenarios.scenario1.status).toBe('CURRENT');
    }
    expect(apply).not.toHaveBeenCalled();
    const secondRow = document.createElement('li');
    section.appendScenarioControls(secondRow, startRun, 'scenario2', false);
    expect(secondRow.querySelector('[data-action="start-scenario"]')).toBeNull();
  });
});
