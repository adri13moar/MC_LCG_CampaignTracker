import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { createCampaign005Section } from './campaign-005-section';
import type { Campaign005Section } from './campaign-005-section';

function player(number: number, name = 'Ana'): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer({ playerName: name }) };
}

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 2,
    players: [player(1), player(2, 'Luis')],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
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
  const section = createCampaign005Section({ save, notify, random: () => 0.99 });
  return { section, save, notify };
}

function mountPlayer(section: Campaign005Section, run: CampaignRun) {
  const panel = document.createElement('div');
  document.body.append(panel);
  section.appendPlayerControls(panel, run, run.players[0], false);
  return panel;
}

function mountScenario(
  section: Campaign005Section,
  run: CampaignRun,
  key: string,
  readOnly = false,
) {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
}

function required<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function changeCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

interface OptionsHarness {
  container: HTMLElement;
  applied: CampaignRun[];
  notifications: string[];
  save: ReturnType<typeof setup>['save'];
  readonly draft: CampaignRun;
}

function createOptionsHarness(run: CampaignRun, scenarioKey: string): OptionsHarness {
  const container = document.createElement('div');
  document.body.append(container);
  const { section, save } = setup(run);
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
    save,
    get draft() {
      return current;
    },
  };
}

function summarize(run: CampaignRun, scenarioKey: string): HTMLElement {
  const container = document.createElement('div');
  document.body.append(container);
  const { section } = setup(run);
  section.appendScenarioSummary(container, run, scenarioKey);
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 005 role controls', () => {
  it('offers the roles, shows aspects and blocks scenario 1 without roles', async () => {
    const run = run005();
    const { section, save } = setup(run);
    const panel = mountPlayer(section, run);

    const select = panel.querySelector<HTMLSelectElement>('[data-role="role-select"]');
    expect([...(select?.options ?? [])].map((option) => option.textContent)).toEqual([
      'Selecciona un rol',
      'Luchador',
      'Comandante',
      'Defensor',
      'Pacificador',
    ]);
    expect(panel.querySelector('[data-field="role-aspects"]')?.textContent).toBe('—');
    expect(section.isSuccessBlocked(run, 'scenario1')).toContain('Asigna un rol único');

    if (select) {
      select.value = 'BRAWLER';
      select.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].players[0].role).toBe('BRAWLER');
    expect(save.mock.calls[0][0].players[0].roleAspects).toEqual(['Aggression', 'Protection']);
  });

  it('filters taken roles and disables roles after scenario 1', () => {
    const run = run005();
    run.players[1].role = 'DEFENDER';
    run.players[1].roleAspects = ['Justice', 'Protection'];
    const { section } = setup(run);
    const panel = mountPlayer(section, run);
    const options = [...panel.querySelectorAll('option')].map((option) => option.value);

    expect(options).not.toContain('DEFENDER');

    const successful = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    const locked = mountPlayer(setup(successful).section, successful);
    expect(locked.querySelector<HTMLSelectElement>('[data-role="role-select"]')?.disabled).toBe(
      true,
    );
  });
});

describe('campaign 005 modal scenario option editors', () => {
  it('renders the role upgrades and gates them by the previous defeat inside the modal', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleAspects = ['Aggression', 'Protection'];
    const first = createOptionsHarness(run, 'scenario1');

    const fieldset = required(
      first.container,
      '[data-role="role-upgrades"][data-player="1"][data-scenario="scenario1"]',
    );
    expect(fieldset.textContent).toContain('Mejoras de función (Escenario 1) — Ana');
    expect(fieldset.querySelectorAll('[data-role="role-upgrade"]')).toHaveLength(5);
    expect(fieldset.querySelector<HTMLInputElement>('[data-role="role-upgrade"][data-card="176"]')?.disabled).toBe(false);
    expect(fieldset.textContent).toContain('Golpe de gracia');
    const random = required<HTMLButtonElement>(
      fieldset,
      '[data-action="random-upgrade"][data-player="1"]',
    );
    expect(random.textContent).toBe('Aleatorio');
    expect(random.disabled).toBe(false);
    expect(first.container.querySelector('[data-role="role-upgrades"][data-player="2"]')).toBeNull();

    const run2 = run005();
    run2.scenarios.scenario2 = { status: 'CURRENT' };
    run2.players[0].role = 'BRAWLER';
    const locked = createOptionsHarness(run2, 'scenario2');
    expect(
      required<HTMLInputElement>(locked.container, '[data-role="role-upgrade"][data-card="176"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(
        locked.container,
        '[data-action="random-upgrade"][data-player="1"]',
      ).disabled,
    ).toBe(true);

    const unlockedRun = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    unlockedRun.players[0].role = 'BRAWLER';
    unlockedRun.scenarioDefeats = { scaredPoliceDefeated: true };
    const unlocked = createOptionsHarness(unlockedRun, 'scenario2');
    expect(
      required<HTMLInputElement>(unlocked.container, '[data-role="role-upgrade"][data-card="176"]')
        .disabled,
    ).toBe(false);
    expect(
      required<HTMLButtonElement>(
        unlocked.container,
        '[data-action="random-upgrade"][data-player="1"]',
      ).disabled,
    ).toBe(false);
  });

  it('toggles an upgrade and uses the deterministic random selection through draft handlers', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    const harness = createOptionsHarness(run, 'scenario1');

    const checkbox = required<HTMLInputElement>(
      harness.container,
      '[data-role="role-upgrade"][data-card="176"]',
    );
    expect(checkbox.checked).toBe(false);
    changeCheckbox(checkbox, true);

    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.players[0].roleUpgradesUsed?.[1]).toEqual([176]);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');
    expect(harness.notifications).toHaveLength(0);
    expect(harness.save).not.toHaveBeenCalled();

    expect(
      required<HTMLInputElement>(harness.container, '[data-role="role-upgrade"][data-card="176"]')
        .checked,
    ).toBe(true);

    required<HTMLButtonElement>(
      harness.container,
      '[data-action="random-upgrade"][data-player="1"]',
    ).click();
    expect(harness.applied).toHaveLength(2);
    expect(harness.draft.players[0].roleUpgradesUsed?.[1]).toEqual([176, 180]);
    expect(harness.notifications).toHaveLength(0);
    expect(harness.save).not.toHaveBeenCalled();
    expect(
      required<HTMLInputElement>(harness.container, '[data-role="role-upgrade"][data-card="180"]')
        .checked,
    ).toBe(true);
  });

  it('disables the random upgrade when every role card is already used', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleUpgradesUsed = { 1: [176, 177, 178, 179, 180] };
    const harness = createOptionsHarness(run, 'scenario1');

    const checkboxes = Array.from(
      harness.container.querySelectorAll<HTMLInputElement>('[data-role="role-upgrade"]'),
    );
    expect(checkboxes).toHaveLength(5);
    expect(checkboxes.every((input) => input.checked)).toBe(true);
    expect(
      required<HTMLButtonElement>(
        harness.container,
        '[data-action="random-upgrade"][data-player="1"]',
      ).disabled,
    ).toBe(true);
  });

  it('toggles scenario defeat flags on the draft and disables them outside CURRENT', () => {
    const run = run005();
    const harness = createOptionsHarness(run, 'scenario1');

    const defeat = required<HTMLInputElement>(
      harness.container,
      '[data-role="scenario-defeat"][data-field="scaredPoliceDefeated"]',
    );
    expect(defeat.closest('label')?.textContent).toContain('Policías asustados Derrotado');
    expect(defeat.checked).toBe(false);
    expect(defeat.disabled).toBe(false);

    changeCheckbox(defeat, true);
    expect(harness.applied).toHaveLength(1);
    expect(harness.draft.scenarioDefeats?.scaredPoliceDefeated).toBe(true);
    expect(harness.draft.scenarios.scenario1.status).toBe('CURRENT');
    expect(harness.notifications).toHaveLength(0);
    expect(harness.save).not.toHaveBeenCalled();
    expect(
      required<HTMLInputElement>(
        harness.container,
        '[data-role="scenario-defeat"][data-field="scaredPoliceDefeated"]',
      ).checked,
    ).toBe(true);

    const scenario5Run = run005();
    scenario5Run.scenarios.scenario5 = { status: 'CURRENT' };
    const scenario5 = createOptionsHarness(scenario5Run, 'scenario5');
    const fortress = required<HTMLInputElement>(
      scenario5.container,
      '[data-role="scenario-defeat"][data-field="magnetoFortressDefeated"]',
    );
    expect(fortress.closest('label')?.textContent).toContain('Fortaleza de Magneto Derrotado');
    expect(fortress.disabled).toBe(false);

    const successful = run005();
    successful.scenarios.scenario1 = { status: 'SUCCESSFUL' };
    successful.players[0].role = 'BRAWLER';
    const locked = createOptionsHarness(successful, 'scenario1');
    expect(
      required<HTMLInputElement>(
        locked.container,
        '[data-role="scenario-defeat"][data-field="scaredPoliceDefeated"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLInputElement>(locked.container, '[data-role="role-upgrade"][data-card="176"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(
        locked.container,
        '[data-action="random-upgrade"][data-player="1"]',
      ).disabled,
    ).toBe(true);
  });

  it('notifies validation errors through the draft handlers without saving', () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.players[0].role = 'BRAWLER';
    const locked = createOptionsHarness(run, 'scenario2');
    const upgrade = required<HTMLInputElement>(
      locked.container,
      '[data-role="role-upgrade"][data-card="176"]',
    );
    expect(upgrade.disabled).toBe(true);
    upgrade.dispatchEvent(new Event('change', { bubbles: true }));
    expect(locked.applied).toHaveLength(0);
    expect(locked.notifications).toEqual([
      'Supera el escenario anterior para desbloquear estas mejoras.',
    ]);
    expect(locked.save).not.toHaveBeenCalled();

    const pending = createOptionsHarness(run005(), 'scenario2');
    const ally = required<HTMLInputElement>(
      pending.container,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    expect(ally.disabled).toBe(true);
    ally.dispatchEvent(new Event('change', { bubbles: true }));
    expect(pending.applied).toHaveLength(0);
    expect(pending.notifications).toEqual(['Ese dato no se puede editar en este momento.']);
    expect(pending.save).not.toHaveBeenCalled();
  });

  it('toggles Jubilee controls on the draft and cascades the locked scenario 4 state', () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    run.jubileeState = { scenario3InPlay: true, scenario4InPlay: true };
    const third = createOptionsHarness(run, 'scenario3');

    const inPlay = required<HTMLInputElement>(
      third.container,
      '[data-role="jubilee-in-play"][data-scenario="3"]',
    );
    expect(inPlay.closest('label')?.textContent).toContain('Júbilo está en juego (Escenario 3)');
    expect(inPlay.checked).toBe(true);
    expect(inPlay.disabled).toBe(false);
    const removed = required<HTMLInputElement>(
      third.container,
      '[data-role="jubilee-removed"][data-scenario="3"]',
    );
    expect(removed.closest('label')?.textContent).toContain(
      'Júbilo retirada de la campaña (Escenario 3)',
    );
    expect(removed.checked).toBe(false);
    expect(removed.disabled).toBe(false);

    changeCheckbox(removed, true);
    expect(third.applied).toHaveLength(1);
    expect(third.draft.jubileeState?.scenario3Removed).toBe(true);
    expect(third.notifications).toHaveLength(0);
    expect(third.save).not.toHaveBeenCalled();

    const refreshedInPlay = required<HTMLInputElement>(
      third.container,
      '[data-role="jubilee-in-play"][data-scenario="3"]',
    );
    expect(refreshedInPlay.checked).toBe(false);
    expect(refreshedInPlay.disabled).toBe(true);
    expect(
      required<HTMLInputElement>(
        third.container,
        '[data-role="jubilee-removed"][data-scenario="3"]',
      ).checked,
    ).toBe(true);

    const fourth = createOptionsHarness(third.draft, 'scenario4');
    const fourthInPlay = required<HTMLInputElement>(
      fourth.container,
      '[data-role="jubilee-in-play"][data-scenario="4"]',
    );
    expect(fourthInPlay.checked).toBe(false);
    expect(fourthInPlay.disabled).toBe(true);
    const fourthRemoved = required<HTMLInputElement>(
      fourth.container,
      '[data-role="jubilee-removed"][data-scenario="4"]',
    );
    expect(fourthRemoved.checked).toBe(true);
    expect(fourthRemoved.disabled).toBe(true);

    const second = createOptionsHarness(run, 'scenario2');
    expect(
      required<HTMLInputElement>(
        second.container,
        '[data-role="jubilee-in-play"][data-scenario="2"]',
      ).checked,
    ).toBe(false);
    expect(second.container.querySelector('[data-role="jubilee-removed"]')).toBeNull();

    const fourthRun = run005();
    fourthRun.scenarios.scenario4 = { status: 'CURRENT' };
    const fourthHarness = createOptionsHarness(fourthRun, 'scenario4');
    const removed4 = required<HTMLInputElement>(
      fourthHarness.container,
      '[data-role="jubilee-removed"][data-scenario="4"]',
    );
    expect(removed4.disabled).toBe(false);
    changeCheckbox(removed4, true);
    expect(fourthHarness.draft.jubileeState?.scenario4Removed).toBe(true);
    expect(fourthHarness.save).not.toHaveBeenCalled();
  });

  it('records captured allies and the scenario 3 note on the draft', () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    const second = createOptionsHarness(run, 'scenario2');

    const fieldset = required(second.container, '[data-role="captured-allies"]');
    expect(fieldset.querySelector('legend')?.textContent).toBe(
      'Aliados capturados (Escenario 2)',
    );
    const boxes = Array.from(
      fieldset.querySelectorAll<HTMLInputElement>('[data-role="captured-ally"]'),
    );
    expect(boxes).toHaveLength(4);
    expect(boxes.map((input) => input.closest('label')?.textContent)).toEqual([
      'Bala de cañón',
      'Bum bum',
      'Rictor',
      'Loba venenosa',
    ]);
    const rictor = required<HTMLInputElement>(
      second.container,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    expect(rictor.checked).toBe(false);
    expect(rictor.disabled).toBe(false);
    changeCheckbox(rictor, true);
    expect(second.applied).toHaveLength(1);
    expect(second.draft.capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);
    expect(second.notifications).toHaveLength(0);
    expect(second.save).not.toHaveBeenCalled();
    expect(
      required<HTMLInputElement>(
        second.container,
        '[data-role="captured-ally"][data-ally="RICTOR"]',
      ).checked,
    ).toBe(true);

    const third = createOptionsHarness(run, 'scenario3');
    const note = required<HTMLTextAreaElement>(
      third.container,
      '[data-role="removed-allies-note"]',
    );
    expect(note.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      'Aliados retirados de la campaña',
    );
    expect(note.value).toBe('');
    expect(note.disabled).toBe(false);
    note.value = '  Rictor  ';
    note.dispatchEvent(new Event('change', { bubbles: true }));
    expect(third.applied).toHaveLength(1);
    expect(third.draft.capturedAllies?.scenario3RemovedAllies).toBe('Rictor');
    expect(third.notifications).toHaveLength(0);
    expect(third.save).not.toHaveBeenCalled();
    expect(
      required<HTMLTextAreaElement>(third.container, '[data-role="removed-allies-note"]').value,
    ).toBe('Rictor');
  });

  it('disables modal option controls outside CURRENT scenarios and in terminal runs', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    run.players[0].role = 'BRAWLER';

    const first = createOptionsHarness(run, 'scenario1');
    expect(
      required<HTMLInputElement>(
        first.container,
        '[data-role="scenario-defeat"][data-field="scaredPoliceDefeated"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLInputElement>(first.container, '[data-role="role-upgrade"][data-card="176"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLButtonElement>(
        first.container,
        '[data-action="random-upgrade"][data-player="1"]',
      ).disabled,
    ).toBe(true);

    const second = createOptionsHarness(run, 'scenario2');
    expect(
      required<HTMLInputElement>(
        second.container,
        '[data-role="captured-ally"][data-ally="RICTOR"]',
      ).disabled,
    ).toBe(true);

    const third = createOptionsHarness(run, 'scenario3');
    expect(
      required<HTMLInputElement>(
        third.container,
        '[data-role="jubilee-in-play"][data-scenario="3"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLInputElement>(
        third.container,
        '[data-role="jubilee-removed"][data-scenario="3"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLTextAreaElement>(third.container, '[data-role="removed-allies-note"]').disabled,
    ).toBe(true);

    const terminal = run005({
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
    terminal.players[0].role = 'BRAWLER';
    const terminalOptions = createOptionsHarness(terminal, 'scenario1');
    expect(
      required<HTMLInputElement>(
        terminalOptions.container,
        '[data-role="scenario-defeat"][data-field="scaredPoliceDefeated"]',
      ).disabled,
    ).toBe(true);
    expect(
      required<HTMLInputElement>(
        terminalOptions.container,
        '[data-role="role-upgrade"][data-card="176"]',
      ).disabled,
    ).toBe(true);
  });

  it('renders the approved step-1 groups and instructions', () => {
    const sameDefeatInstruction =
      'Marca esta casilla si el Plan secundario ha sido derrotado. Si está marcada, cada jugador cogerá 1 Mejora al azar del conjunto de su función en el siguiente escenario.';
    const defeatCopy: Readonly<Record<string, { legend: string; instruction: string }>> = {
      scenario1: { legend: 'Policías asustados', instruction: sameDefeatInstruction },
      scenario2: { legend: 'El enemigo de mi enemigo', instruction: sameDefeatInstruction },
      scenario3: { legend: 'Localizar a los prisioneros', instruction: sameDefeatInstruction },
      scenario4: { legend: 'Ataque sorpresa', instruction: sameDefeatInstruction },
      scenario5: {
        legend: 'La fortaleza de Magneto',
        instruction:
          'Marca esta casilla si el Plan secundario ha sido derrotado. Es un registro informativo: no habilita mejoras.',
      },
    };

    function group(container: HTMLElement, role: string): HTMLFieldSetElement {
      const fieldset = required<HTMLFieldSetElement>(
        container,
        `fieldset[data-role="${role}"]`,
      );
      const instruction = required<HTMLParagraphElement>(
        fieldset,
        'p[data-role="scenario-instruction"]',
      );
      expect(instruction.previousElementSibling?.tagName).toBe('LEGEND');
      return fieldset;
    }

    for (const [key, copy] of Object.entries(defeatCopy)) {
      const run = run005();
      run.scenarios[key] = { status: 'CURRENT' };
      const harness = createOptionsHarness(run, key);
      const defeat = group(harness.container, 'scenario-defeat-group');
      expect(defeat.querySelector('legend')?.textContent).toBe(copy.legend);
      expect(
        defeat.querySelector('p[data-role="scenario-instruction"]')?.textContent,
      ).toBe(copy.instruction);
      expect(defeat.querySelector('[data-role="scenario-defeat"]')).not.toBeNull();
    }

    const firstRun = run005();
    firstRun.players[0].role = 'BRAWLER';
    const first = createOptionsHarness(firstRun, 'scenario1');
    const upgrades = required<HTMLFieldSetElement>(
      first.container,
      '[data-role="role-upgrades"][data-player="1"]',
    );
    expect(upgrades.querySelector('p[data-role="scenario-instruction"]')?.textContent).toBe(
      'Marca las Mejoras de función que hayas usado. Todas las que empezaron el escenario en juego se retiran al finalizarlo, se hayan usado o no.',
    );

    for (const key of ['scenario2', 'scenario3', 'scenario4']) {
      const run = run005();
      run.scenarios[key] = { status: 'CURRENT' };
      const harness = createOptionsHarness(run, key);
      const inPlay = group(harness.container, 'jubilee-in-play-group');
      expect(inPlay.querySelector('legend')?.textContent).toBe('Júbilo está en juego');
      expect(inPlay.querySelector('[data-role="jubilee-in-play"]')).not.toBeNull();

      const removed = harness.container.querySelector(
        'fieldset[data-role="jubilee-removed-group"]',
      );
      if (key === 'scenario2') {
        expect(removed).toBeNull();
      } else {
        const removedGroup = group(harness.container, 'jubilee-removed-group');
        expect(removedGroup.querySelector('legend')?.textContent).toBe(
          'Júbilo retirada de la campaña',
        );
        expect(removedGroup.querySelector('[data-role="jubilee-removed"]')).not.toBeNull();
      }
    }

    const secondRun = run005();
    secondRun.scenarios.scenario2 = { status: 'CURRENT' };
    const second = createOptionsHarness(secondRun, 'scenario2');
    const captured = required<HTMLFieldSetElement>(
      second.container,
      '[data-role="captured-allies"]',
    );
    expect(
      captured.querySelector('p[data-role="scenario-instruction"]')?.textContent,
    ).toBe('Marca cada Aliado CAUTIVO que haya entrado en juego.');

    const thirdRun = run005();
    thirdRun.scenarios.scenario3 = { status: 'CURRENT' };
    const third = createOptionsHarness(thirdRun, 'scenario3');
    const removedAllies = group(third.container, 'removed-allies-group');
    expect(removedAllies.querySelector('legend')?.textContent).toBe(
      'Aliados retirados de la campaña',
    );
    expect(
      removedAllies.querySelector('p[data-role="scenario-instruction"]')?.textContent,
    ).toBe(
      'Anota los Aliados que hayan terminado la partida debajo de «Localizar a los prisioneros» o «Rescatar a los cautivos». No podrán utilizarse durante el resto de la campaña.',
    );
    expect(removedAllies.querySelector('[data-role="removed-allies-note"]')).not.toBeNull();
  });
});

describe('campaign 005 scenario option summaries', () => {
  it('summarizes defeats and role upgrades as read-only Spanish text', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    run.players[0].role = 'BRAWLER';
    run.players[0].roleUpgradesUsed = { 1: [176] };
    run.players[1].role = 'DEFENDER';
    run.scenarioDefeats = { scaredPoliceDefeated: true };

    const scenario1 = summarize(run, 'scenario1');
    expect(scenario1.textContent).toContain('Policías asustados Derrotado: Sí');
    expect(scenario1.textContent).toContain(
      'Mejoras de función (Escenario 1) — Ana: Golpe de gracia',
    );
    expect(scenario1.textContent).toContain('Mejoras de función (Escenario 1) — Luis: Ninguna');
    expect(scenario1.querySelector('input, select, textarea, button')).toBeNull();

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('El enemigo de mi enemigo Derrotado: No');
    expect(scenario2.textContent).toContain('Mejoras de función (Escenario 2) — Ana: Ninguna');
    expect(scenario2.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('summarizes captured allies and the scenario 3 removed-allies note', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    run.players[0].role = 'BRAWLER';
    run.players[1].role = 'DEFENDER';
    run.capturedAllies = {
      scenario2CapturedAllies: ['RICTOR', 'CANNONBALL'],
      scenario3RemovedAllies: 'Rictor, Loba venenosa',
    };
    run.scenarioDefeats = { enemyOfMyEnemyDefeated: true };

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('El enemigo de mi enemigo Derrotado: Sí');
    expect(scenario2.textContent).toContain(
      'Aliados capturados (Escenario 2): Rictor, Bala de cañón',
    );
    expect(scenario2.querySelector('input, select, textarea, button')).toBeNull();

    const scenario3 = summarize(run, 'scenario3');
    expect(scenario3.textContent).toContain('Localizar a los prisioneros Derrotado: No');
    expect(scenario3.textContent).toContain(
      'Aliados retirados de la campaña (Escenario 3): Rictor, Loba venenosa',
    );
    expect(scenario3.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('summarizes Jubilee state and cascaded removals per scenario', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    run.jubileeState = {
      scenario2InPlay: true,
      scenario3InPlay: true,
      scenario3Removed: true,
      scenario4InPlay: true,
    };

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('Júbilo está en juego (Escenario 2): Sí');
    expect(scenario2.querySelector('input, select, textarea, button')).toBeNull();

    const scenario3 = summarize(run, 'scenario3');
    expect(scenario3.textContent).toContain('Júbilo está en juego (Escenario 3): No');
    expect(scenario3.textContent).toContain(
      'Júbilo retirada de la campaña (Escenario 3): Sí',
    );
    expect(scenario3.querySelector('input, select, textarea, button')).toBeNull();

    const scenario4 = summarize(run, 'scenario4');
    expect(scenario4.textContent).toContain('Júbilo está en juego (Escenario 4): No');
    expect(scenario4.textContent).toContain(
      'Júbilo retirada de la campaña (Escenario 4): Sí',
    );
    expect(scenario4.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('shows explicit Spanish defaults when no choices are stored and nothing for unknown scenarios', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    run.players[0].role = 'BRAWLER';
    run.players[1].role = 'DEFENDER';

    const scenario1 = summarize(run, 'scenario1');
    expect(scenario1.textContent).toContain('Policías asustados Derrotado: No');
    expect(scenario1.textContent).toContain('— Ana: Ninguna');
    expect(scenario1.textContent).toContain('— Luis: Ninguna');

    const scenario2 = summarize(run, 'scenario2');
    expect(scenario2.textContent).toContain('Aliados capturados (Escenario 2): Ninguno');
    expect(scenario2.textContent).toContain('Júbilo está en juego (Escenario 2): No');

    const scenario3 = summarize(run, 'scenario3');
    expect(scenario3.textContent).toContain(
      'Aliados retirados de la campaña (Escenario 3): Ninguno',
    );

    const scenario5 = summarize(run, 'scenario5');
    expect(scenario5.textContent).toContain('Fortaleza de Magneto Derrotado: No');
    expect(scenario5.querySelector('input, select, textarea, button')).toBeNull();

    const unknown = summarize(run, 'unknownScenario');
    expect(unknown.childNodes).toHaveLength(0);
  });
});

describe('campaign 005 scenario controls', () => {
  it('renders no inline option controls or blocked messages in scenario rows', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    run.scenarios.scenario5 = { status: 'CURRENT' };
    const { section } = setup(run);

    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5']) {
      for (const readOnly of [false, true]) {
        const row = mountScenario(section, run, key, readOnly);
        for (const selector of [
          '[data-role="scenario-defeat"]',
          '[data-role="role-upgrades"]',
          '[data-role="role-upgrade"]',
          '[data-role="jubilee-in-play"]',
          '[data-role="jubilee-removed"]',
          '[data-role="captured-allies"]',
          '[data-role="captured-ally"]',
          '[data-role="removed-allies-note"]',
          '[data-role="success-blocked"]',
        ]) {
          expect(row.querySelector(selector)).toBeNull();
        }
        expect(row.querySelector('input, select, textarea')).toBeNull();
      }
    }
  });

  it('records multiple Future Past cards per scenario without cross-scenario uniqueness', async () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup(run);
    section.render(run, false);

    const cell = (card: string, scenario: number) =>
      section.element.querySelector<HTMLInputElement>(
        `[data-role="future-past-card"][data-card="${card}"][data-scenario="${scenario}"]`,
      );

    expect(section.element.querySelectorAll('[data-role="future-past-card"]')).toHaveLength(20);
    expect(cell('NIMROD', 1)?.disabled).toBe(false);

    cell('NIMROD', 1)!.checked = true;
    cell('NIMROD', 1)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].futurePastEncounterDeck?.[1]).toEqual(['NIMROD']);

    cell('BASTION', 1)!.checked = true;
    cell('BASTION', 1)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][0].futurePastEncounterDeck?.[1]).toEqual(['NIMROD', 'BASTION']);

    cell('NIMROD', 2)!.checked = true;
    cell('NIMROD', 2)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(3));
    expect(save.mock.calls[2][0].futurePastEncounterDeck).toEqual({
      1: ['NIMROD', 'BASTION'],
      2: ['NIMROD'],
    });

    const victory = section.element.querySelector<HTMLInputElement>(
      '[data-role="victory-flag"][data-field="nimrodInVictoryDisplay"]',
    );
    expect(victory?.checked).toBe(false);
  });
});
