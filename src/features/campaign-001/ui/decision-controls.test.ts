import { afterEach, describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData, ScenarioEntry, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { appendPlayerControls, appendScenarioOptions, appendScenarioSummary } from './decision-controls';
import type { DecisionHandlers } from './decision-controls';
import { openDraft } from '../domain/upgrades';
import type { HeroSignatureAllyEntry, HeroSignatureAllyLookup } from '../domain/signature-ally';

afterEach(() => {
  document.body.replaceChildren();
});

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function directLegendText(fieldset: HTMLFieldSetElement): string | undefined {
  const legend = Array.from(fieldset.children).find((child) => child.tagName === 'LEGEND');
  return legend?.textContent ?? undefined;
}

function fieldsetByLegend(root: ParentNode, legendText: string): HTMLFieldSetElement {
  const match = Array.from(root.querySelectorAll<HTMLFieldSetElement>('fieldset')).find(
    (candidate) => directLegendText(candidate) === legendText,
  );
  if (match === undefined) throw new Error(`Expected fieldset with legend "${legendText}"`);
  return match;
}

function scenariosWith(
  current: string,
  overrides: Partial<Record<string, Partial<ScenarioEntry>>> = {},
): Record<string, ScenarioEntry> {
  const keys = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'];
  const currentIndex = keys.indexOf(current);
  const result: Record<string, ScenarioEntry> = {};
  keys.forEach((key, index) => {
    const status: ScenarioStatus =
      currentIndex < 0 ? 'PENDING' : index < currentIndex ? 'SUCCESSFUL' : index === currentIndex ? 'CURRENT' : 'PENDING';
    result[key] = { status, ...overrides[key] };
  });
  return result;
}

function player(playerNumber: number, heroeId: string, heroeName: string, extra: Partial<PlayerData> = {}): PlayerData {
  return {
    playerNumber,
    playerName: `Player ${playerNumber}`,
    heroeId,
    heroeName,
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...extra,
  };
}

function lookupFrom(
  entries: Record<string, { heroeName: string; heroeSpecificAlly: readonly string[] }>,
): HeroSignatureAllyLookup {
  return (heroeId: string): HeroSignatureAllyEntry | undefined => entries[heroeId];
}

interface Harness {
  container: HTMLElement;
  applied: CampaignRun[];
  notifications: string[];
  draft: CampaignRun;
}

function createOptionsHarness(
  run: CampaignRun,
  scenarioKey: string,
  lookup?: HeroSignatureAllyLookup,
): Harness {
  const container = document.createElement('div');
  let current = run;
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  const handlers: DecisionHandlers = {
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
    appendScenarioOptions(container, current, scenarioKey, handlers, lookup);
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

function changeInput(input: HTMLInputElement | HTMLSelectElement, value: boolean | string): void {
  if (typeof value === 'boolean') {
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('Expected an HTMLInputElement for boolean values');
    }
    input.checked = value;
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function createPlayerHarness(run: CampaignRun, playerNumber: number): Harness {
  const container = document.createElement('div');
  let current = run;
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  const handlers: DecisionHandlers = {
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
    const player = current.players.find((candidate) => candidate.playerNumber === playerNumber);
    if (player === undefined) throw new Error(`Expected player ${playerNumber}`);
    appendPlayerControls(container, current, player, false, handlers);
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

describe('campaign 001 scenario option editors', () => {
  it('renders Scenario 1 weapon checkboxes on the draft and summarizes only assigned weapons', () => {
    const run = makeValidRun({
      scenarios: scenariosWith('scenario1'),
    });

    const harness = createOptionsHarness(run, 'scenario1');
    const checkboxes = harness.container.querySelectorAll<HTMLInputElement>('[data-role="weapon-checkbox"]');
    expect(checkboxes).toHaveLength(4);

    const laser = required<HTMLInputElement>(
      harness.container,
      '[data-role="weapon-checkbox"][data-weapon="LASER_RIFLE"]',
    );
    expect(laser.checked).toBe(false);
    changeInput(laser, true);

    expect(harness.draft.scenarios.scenario1.experimentalWeaponsAdded).toEqual(['LASER_RIFLE']);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');

    const emptySummary = document.createElement('div');
    appendScenarioSummary(emptySummary, run, 'scenario1');
    expect(emptySummary.childNodes).toHaveLength(0);

    const summary = document.createElement('div');
    appendScenarioSummary(summary, harness.draft, 'scenario1');
    expect(summary.textContent).toContain('Fusil láser');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders Scenario 2 delay counters on the draft and summarizes the recorded count', () => {
    const run = makeValidRun({
      scenarios: scenariosWith('scenario2'),
    });

    const harness = createOptionsHarness(run, 'scenario2');
    const input = required<HTMLInputElement>(harness.container, '[data-role="delay-counter"]');
    expect(input.value).toBe('0');
    changeInput(input, '3');

    expect(harness.draft.scenarios.scenario2.delayCountersOnMainScheme).toBe(3);

    const summary = document.createElement('div');
    appendScenarioSummary(summary, harness.draft, 'scenario2');
    expect(summary.textContent).toContain('Contadores de retraso: 3');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders Scenario 3 rescued allies per player, blocks duplicates and warns on count mismatch', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'SMPP', 'Spider-Man'), player(2, 'SMPP', 'Spider-Man')],
      scenarios: scenariosWith('scenario3'),
    });

    const harness = createOptionsHarness(run, 'scenario3');
    const count = required<HTMLInputElement>(harness.container, '[data-role="rescued-allies-count"]');
    expect(count.value).toBe('0');

    const elektra1 = required<HTMLInputElement>(
      required(harness.container, '[data-role="rescued-ally"][data-player="1"]'),
      '[data-role="rescued-ally-checkbox"][data-ally="ELEKTRA"]',
    );
    changeInput(elektra1, true);

    expect(harness.draft.players[0].rescuedAlly).toEqual(['ELEKTRA']);
    expect(harness.container.textContent).toContain(
      'El número de aliados rescatados no coincide con la lista.',
    );

    const secondPlayer = required(harness.container, '[data-role="rescued-ally"][data-player="2"]');
    const elektra2 = required<HTMLInputElement>(
      secondPlayer,
      '[data-role="rescued-ally-checkbox"][data-ally="ELEKTRA"]',
    );
    expect(elektra2.disabled).toBe(true);
    expect(elektra2.title).toBe('Este aliado ya está seleccionado por otro jugador');
    expect(secondPlayer.textContent).toContain('Este aliado ya está seleccionado por otro jugador');

    const freshCount = required<HTMLInputElement>(harness.container, '[data-role="rescued-allies-count"]');
    changeInput(freshCount, '1');
    expect(harness.container.querySelector('[data-role="ally-count-warning"]')).toBeNull();

    const summary = document.createElement('div');
    appendScenarioSummary(summary, harness.draft, 'scenario3');
    expect(summary.textContent).toContain('Total de aliados rescatados: 1');
    expect(summary.textContent).toContain('Spider-Man');
    expect(summary.textContent).toContain('Elektra');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders Scenario 4 signature-ally removals from the run heroes and warns about held rescued allies', () => {
    const lookup = lookupFrom({
      SMPP: { heroeName: 'Spider-Man', heroeSpecificAlly: ['Elektra'] },
      CAAM: { heroeName: 'Capitán América', heroeSpecificAlly: [] },
      THOR: { heroeName: 'Thor', heroeSpecificAlly: ['Shang-Chi'] },
    });
    const run = makeValidRun({
      playerCount: 3,
      players: [
        player(1, 'SMPP', 'Spider-Man', { rescuedAlly: ['ELEKTRA'] }),
        player(2, 'CAAM', 'Capitán América'),
        player(3, 'THOR', 'Thor'),
      ],
      scenarios: scenariosWith('scenario4'),
    });

    const harness = createOptionsHarness(run, 'scenario4', lookup);
    const options = Array.from(
      harness.container.querySelectorAll<HTMLInputElement>('[data-role="removed-ally"]'),
    ).map((input) => input.dataset.ally);
    expect(options).toEqual(['Spider-Man - Elektra', 'Thor - Shang-Chi']);

    const elektraOption = required<HTMLInputElement>(
      harness.container,
      '[data-role="removed-ally"][data-ally="Spider-Man - Elektra"]',
    );
    changeInput(elektraOption, true);

    expect(harness.draft.scenarios.scenario4.alliesRemovedFromCampaign).toEqual(['Spider-Man - Elektra']);
    expect(harness.container.textContent).toContain('Elektra queda eliminada el resto de la campaña.');

    const summary = document.createElement('div');
    appendScenarioSummary(summary, harness.draft, 'scenario4');
    expect(summary.textContent).toContain('Spider-Man - Elektra');
    expect(summary.textContent).toContain('Elektra queda eliminada el resto de la campaña.');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('keeps legacy removed-ally strings visible, removable and unchanged in summaries', () => {
    const run = makeValidRun({
      playerCount: 1,
      players: [player(1, 'SMPP', 'Spider-Man')],
      scenarios: scenariosWith('scenario4', {
        scenario4: { alliesRemovedFromCampaign: ['SHANG_CHI'] },
      }),
    });

    const summary = document.createElement('div');
    appendScenarioSummary(summary, run, 'scenario4');
    expect(summary.textContent).toContain('SHANG_CHI');

    const harness = createOptionsHarness(run, 'scenario4', lookupFrom({}));
    const legacy = required<HTMLInputElement>(
      harness.container,
      '[data-role="removed-ally"][data-ally="SHANG_CHI"]',
    );
    expect(legacy.checked).toBe(true);
    expect(legacy.disabled).toBe(false);
    changeInput(legacy, false);

    expect(harness.draft.scenarios.scenario4.alliesRemovedFromCampaign).toEqual([]);
  });

  it('omits the removed-allies group when no hero offers a signature ally and none is stored', () => {
    const run = makeValidRun({
      playerCount: 1,
      players: [player(1, 'SMPP', 'Spider-Man')],
      scenarios: scenariosWith('scenario4'),
    });

    const harness = createOptionsHarness(
      run,
      'scenario4',
      lookupFrom({ SMPP: { heroeName: 'Spider-Man', heroeSpecificAlly: [] } }),
    );

    expect(harness.container.querySelector('[data-role="removed-allies-group"]')).toBeNull();
    expect(harness.container.querySelectorAll('[data-role="removed-ally"]')).toHaveLength(0);
  });

  it('clears and disables removals when the Hydra prison is defeated, warning when values were present', () => {
    const run = makeValidRun({
      playerCount: 1,
      players: [player(1, 'SMPP', 'Spider-Man')],
      scenarios: scenariosWith('scenario4', {
        scenario4: { alliesRemovedFromCampaign: ['SHANG_CHI'] },
      }),
    });

    const harness = createOptionsHarness(
      run,
      'scenario4',
      lookupFrom({ SMPP: { heroeName: 'Spider-Man', heroeSpecificAlly: ['Elektra'] } }),
    );
    const prison = required<HTMLInputElement>(harness.container, '[data-role="hydra-prison-defeated"]');
    changeInput(prison, true);

    expect(harness.draft.scenarios.scenario4.hydraPrisonDefeated).toBe(true);
    expect(harness.draft.scenarios.scenario4.alliesRemovedFromCampaign).toEqual([]);
    expect(harness.notifications).toContain(
      'La cárcel está derrotada; la lista de aliados eliminados se ha vaciado.',
    );
    const removedInputs = harness.container.querySelectorAll<HTMLInputElement>('[data-role="removed-ally"]');
    expect(removedInputs.length).toBeGreaterThan(0);
    expect(Array.from(removedInputs).every((input) => input.disabled)).toBe(true);
  });

  it('summarizes Scenario 4 fields and warnings and leaves Scenario 5 without a summary', () => {
    const run = makeValidRun({
      playerCount: 1,
      players: [player(1, 'SMPP', 'Spider-Man', { rescuedAlly: ['ELEKTRA'] })],
      scenarios: scenariosWith('scenario4', {
        scenario4: {
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [],
          alliesRemovedFromCampaign: ['Spider-Man - Elektra'],
        },
      }),
    });

    const summary = document.createElement('div');
    appendScenarioSummary(summary, run, 'scenario4');
    expect(summary.textContent).toContain('Cárcel de Hydra derrotada: No');
    expect(summary.textContent).toContain('Jugadores que acabaron en modo Héroe: Spider-Man');
    expect(summary.textContent).toContain('Jugadores enfrentados a Esbirros: Ninguno');
    expect(summary.textContent).toContain('Spider-Man - Elektra');
    expect(summary.textContent).toContain('Elektra queda eliminada el resto de la campaña.');

    const scenario5 = document.createElement('div');
    appendScenarioSummary(scenario5, { ...run, scenarios: scenariosWith('scenario5') }, 'scenario5');
    expect(scenario5.childNodes).toHaveLength(0);
  });

  it('renders the Scenario 1 legend and exact instruction above the weapon checkboxes', () => {
    const run = makeValidRun({
      scenarios: scenariosWith('scenario1'),
    });

    const harness = createOptionsHarness(run, 'scenario1');
    const fieldset = fieldsetByLegend(harness.container, 'Armas experimentales');
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="scenario-instruction"]',
    );
    expect(instruction.tagName).toBe('P');
    expect(instruction.textContent).toBe(
      'Marca cada accesorio de Armas experimentales que haya entrado en juego durante el escenario.',
    );
    const checkboxes = fieldset.querySelectorAll<HTMLInputElement>('[data-role="weapon-checkbox"]');
    expect(checkboxes).toHaveLength(4);
    const firstCheckbox = required<HTMLInputElement>(
      fieldset,
      '[data-role="weapon-checkbox"]',
    );
    expect(
      instruction.compareDocumentPosition(firstCheckbox) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('renders the Scenario 2 legend and exact delay-counter instruction', () => {
    const run = makeValidRun({
      scenarios: scenariosWith('scenario2'),
    });

    const harness = createOptionsHarness(run, 'scenario2');
    const fieldset = fieldsetByLegend(harness.container, 'Contadores de retraso');
    const instruction = required<HTMLParagraphElement>(
      fieldset,
      'p[data-role="scenario-instruction"]',
    );
    expect(instruction.tagName).toBe('P');
    expect(instruction.textContent).toBe(
      'Indica cuántos contadores de retraso quedan en el plan principal al ganar el escenario.',
    );
    expect(fieldset.querySelector('[data-role="delay-counter"]')).toBeInstanceOf(HTMLInputElement);
  });

  it('renders the Scenario 3 instruction and per-player fieldsets with J-number hero legends', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'SMPP', 'Spider-Man'), player(2, 'HULK', 'Hulk')],
      scenarios: scenariosWith('scenario3'),
    });

    const harness = createOptionsHarness(run, 'scenario3');
    const instruction = required<HTMLParagraphElement>(
      harness.container,
      'p[data-role="scenario-instruction"]',
    );
    expect(instruction.tagName).toBe('P');
    expect(instruction.textContent).toBe(
      'Marca los aliados del conjunto de encuentro del Supervisor que rescató cada jugador. El total debe coincidir con la lista.',
    );
    expect(instruction.closest('fieldset')).not.toBeNull();

    const firstGroup = required<HTMLFieldSetElement>(
      harness.container,
      '[data-role="rescued-ally"][data-player="1"]',
    );
    expect(firstGroup.tagName).toBe('FIELDSET');
    expect(directLegendText(firstGroup)).toBe('J1 — Spider-Man');
    expect(
      firstGroup.querySelector('[data-role="rescued-ally-checkbox"][data-ally="ELEKTRA"]'),
    ).not.toBeNull();

    const secondGroup = required<HTMLFieldSetElement>(
      harness.container,
      '[data-role="rescued-ally"][data-player="2"]',
    );
    expect(secondGroup.tagName).toBe('FIELDSET');
    expect(directLegendText(secondGroup)).toBe('J2 — Hulk');
    expect(secondGroup.querySelectorAll('[data-role="rescued-ally-checkbox"]').length).toBeGreaterThan(0);

    expect(
      harness.container.querySelector('[data-role="rescued-allies-count"]'),
    ).toBeInstanceOf(HTMLInputElement);
  });

  it('renders Scenario 4 fieldset legends and exact instructions around the existing controls', () => {
    const lookup = lookupFrom({
      SMPP: { heroeName: 'Spider-Man', heroeSpecificAlly: ['Elektra'] },
      HULK: { heroeName: 'Hulk', heroeSpecificAlly: [] },
    });
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'SMPP', 'Spider-Man'), player(2, 'HULK', 'Hulk')],
      scenarios: scenariosWith('scenario4'),
    });

    const harness = createOptionsHarness(run, 'scenario4', lookup);
    const groups = [
      {
        legend: 'Cárcel de Hydra derrotada',
        instruction:
          'Marca esta casilla si el plan secundario Cárcel de Hydra no está en juego al ganar. Solo entonces los jugadores en modo Héroe podrán sustituir su mejora básica por la superior.',
        control: '[data-role="hydra-prison-defeated"]',
      },
      {
        legend: 'Jugadores que acabaron en modo Héroe',
        instruction:
          'Marca los jugadores que acabaron el escenario con su identidad de Héroe activa.',
        control: '[data-role="hero-mode"]',
      },
      {
        legend: 'Jugadores enfrentados a un esbirro',
        instruction:
          'Marca cada jugador que estuviera enfrentado a un enemigo al ganar. En Experto, recibirá una carta de encuentro en la preparación del escenario 5.',
        control: '[data-role="engaged-enemy"]',
      },
      {
        legend: 'Aliados eliminados de la campaña',
        instruction:
          'Marca los aliados que quedaron bajo la Cárcel de Hydra. No podrán incluirse en ningún mazo durante el resto de la campaña.',
        control: '[data-role="removed-ally"]',
      },
    ];

    for (const group of groups) {
      const fieldset = fieldsetByLegend(harness.container, group.legend);
      const instruction = required<HTMLParagraphElement>(
        fieldset,
        'p[data-role="scenario-instruction"]',
      );
      expect(instruction.tagName).toBe('P');
      expect(instruction.textContent).toBe(group.instruction);
      const control = required(fieldset, group.control);
      expect(
        instruction.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }

    expect(
      fieldsetByLegend(harness.container, 'Aliados eliminados de la campaña').querySelector(
        '[data-role="removed-ally"][data-ally="Spider-Man - Elektra"]',
      ),
    ).not.toBeNull();
  });
});

describe('campaign 001 player panel upgrade controls', () => {
  it('shows recorded upgrades read-only and renders no select when no draft is open', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [
        player(1, 'SMPP', 'Spider-Man', {
          techUpgrade: 'LASER_CANNON',
          basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
        }),
        player(2, 'SMPP', 'Hulk'),
      ],
    });

    const harness = createPlayerHarness(run, 1);

    expect(required(harness.container, '[data-field="tech-upgrade"]').textContent).toBe('Cañón láser');
    expect(required(harness.container, '[data-field="basic-upgrade"]').textContent).toContain(
      'Mejora básica de Ataque',
    );
    expect(harness.container.querySelector('[data-role="tech-upgrade-select"]')).toBeNull();
    expect(harness.container.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();
    expect(harness.container.querySelector('select')).toBeNull();
  });

  it('keeps the select for a legacy open TECHNOLOGY draft and resolves it', () => {
    const run = openDraft(
      makeValidRun({
        playerCount: 1,
        players: [player(1, 'SMPP', 'Spider-Man')],
      }),
      'TECH',
    );

    const harness = createPlayerHarness(run, 1);
    const select = required<HTMLSelectElement>(harness.container, '[data-role="tech-upgrade-select"]');
    expect(select.disabled).toBe(false);
    expect(harness.container.querySelector('[data-role="basic-upgrade-select"]')).toBeNull();

    changeInput(select, 'LASER_CANNON');

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.players[0].techUpgrade).toBe('LASER_CANNON');
    expect(harness.draft.drafts?.techUpgrade?.finalized).toBe(true);
    expect(harness.notifications).toHaveLength(0);
  });

  it('keeps the select for a legacy open BASIC draft and resolves it', () => {
    const run = openDraft(
      makeValidRun({
        playerCount: 1,
        players: [player(1, 'SMPP', 'Spider-Man')],
      }),
      'BASIC',
    );

    const harness = createPlayerHarness(run, 1);
    const select = required<HTMLSelectElement>(harness.container, '[data-role="basic-upgrade-select"]');
    expect(select.disabled).toBe(false);
    expect(harness.container.querySelector('[data-role="tech-upgrade-select"]')).toBeNull();

    changeInput(select, 'ATTACK');

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    expect(harness.draft.drafts?.basicUpgrade?.finalized).toBe(true);
    expect(harness.notifications).toHaveLength(0);
  });
});
