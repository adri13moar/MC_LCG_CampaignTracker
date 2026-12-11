import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createCampaign005Section } from './campaign-005-section';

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

function mountPlayer(section: ReturnType<typeof setup>['section'], run: CampaignRun) {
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
) {
  const row = document.createElement('li');
  document.body.append(row);
  section.appendScenarioControls(row, run, key, readOnly);
  return row;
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

describe('campaign 005 scenario controls', () => {
  it('renders the role upgrades and gates them by the previous defeat', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleAspects = ['Aggression', 'Protection'];
    const { section } = setup(run);

    const first = mountScenario(section, run, 'scenario1');
    expect(first.querySelectorAll('[data-role="role-upgrade"]')).toHaveLength(5);
    expect(first.querySelector<HTMLInputElement>('[data-role="role-upgrade"]')?.disabled).toBe(
      false,
    );

    const locked = mountScenario(section, run, 'scenario2');
    expect(locked.querySelector<HTMLInputElement>('[data-role="role-upgrade"]')?.disabled).toBe(
      true,
    );

    const unlocked = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    unlocked.players[0].role = 'BRAWLER';
    unlocked.scenarioDefeats = { scaredPoliceDefeated: true };
    const available = mountScenario(setup(unlocked).section, unlocked, 'scenario2');
    expect(
      available.querySelector<HTMLInputElement>('[data-role="role-upgrade"]')?.disabled,
    ).toBe(false);
  });

  it('toggles an upgrade and uses the deterministic random selection', async () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    const { section, save } = setup(run);
    const row = mountScenario(section, run, 'scenario1');

    const checkbox = row.querySelector<HTMLInputElement>(
      '[data-role="role-upgrade"][data-card="176"]',
    );
    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].players[0].roleUpgradesUsed?.[1]).toEqual([176]);

    row.querySelector<HTMLButtonElement>('[data-action="random-upgrade"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][0].players[0].roleUpgradesUsed?.[1]).toContain(180);
  });

  it('gates defeat flags, with Magneto current-only', () => {
    const run = run005();
    run.scenarios.scenario5 = { status: 'CURRENT' };
    const { section } = setup(run);

    const first = mountScenario(section, run, 'scenario1');
    expect(first.textContent).toContain('Policías asustados Derrotado');
    expect(first.querySelector<HTMLInputElement>('[data-role="scenario-defeat"]')?.disabled).toBe(
      false,
    );

    const successful = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(
      mountScenario(section, successful, 'scenario1').querySelector<HTMLInputElement>(
        '[data-role="scenario-defeat"]',
      )?.disabled,
    ).toBe(false);

    expect(
      mountScenario(section, successful, 'scenario5').querySelector<HTMLInputElement>(
        '[data-role="scenario-defeat"]',
      )?.disabled,
    ).toBe(true);
    expect(
      mountScenario(section, run, 'scenario5').querySelector<HTMLInputElement>(
        '[data-role="scenario-defeat"]',
      )?.disabled,
    ).toBe(false);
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

  it('cascades a Jubilee removal and locks scenario 4', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'SUCCESSFUL' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    run.jubileeState = { scenario3InPlay: true, scenario4InPlay: true };
    const { section, save } = setup(run);

    const row = mountScenario(section, run, 'scenario3');
    const removed = row.querySelector<HTMLInputElement>('[data-role="jubilee-removed"]');
    if (removed) {
      removed.checked = true;
      removed.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));

    const saved = save.mock.calls[0][0];
    const cascade = mountScenario(section, saved, 'scenario4');
    const inPlay = cascade.querySelector<HTMLInputElement>('[data-role="jubilee-in-play"]');
    const removed4 = cascade.querySelector<HTMLInputElement>('[data-role="jubilee-removed"]');
    expect(inPlay?.checked).toBe(false);
    expect(inPlay?.disabled).toBe(true);
    expect(removed4?.checked).toBe(true);
    expect(removed4?.disabled).toBe(true);
  });

  it('records captured allies and the scenario 3 note', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    const { section, save } = setup(run);

    const second = mountScenario(section, run, 'scenario2');
    expect(second.querySelectorAll('[data-role="captured-ally"]')).toHaveLength(4);
    const rictor = second.querySelector<HTMLInputElement>(
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    if (rictor) {
      rictor.checked = true;
      rictor.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);

    const third = mountScenario(section, run, 'scenario3');
    const note = third.querySelector<HTMLTextAreaElement>('[data-role="removed-allies-note"]');
    if (note) {
      note.value = '  Rictor  ';
      note.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][0].capturedAllies?.scenario3RemovedAllies).toBe('Rictor');
  });

  it('disables every 005 control in a terminal run', () => {
    const run = run005({ status: 'COMPLETED', endDate: '2026-12-10' });
    run.players[0].role = 'BRAWLER';
    run.scenarios.scenario1 = { status: 'SUCCESSFUL' };
    const { section } = setup(run);

    const row = mountScenario(section, run, 'scenario1', true);
    expect(
      row.querySelector<HTMLInputElement>('[data-role="role-upgrade"]')?.disabled,
    ).toBe(true);
    expect(
      row.querySelector<HTMLInputElement>('[data-role="scenario-defeat"]')?.disabled,
    ).toBe(true);
    section.render(run, true);
    expect(
      section.element.querySelector<HTMLInputElement>(
        '[data-role="future-past-card"][data-card="NIMROD"][data-scenario="1"]',
      )?.disabled,
    ).toBe(true);

    expect(
      section.element.querySelector<HTMLInputElement>('[data-role="victory-flag"]')?.disabled,
    ).toBe(true);

    const panel = mountPlayer(section, run);
    expect(panel.querySelector<HTMLSelectElement>('[data-role="role-select"]')?.disabled).toBe(
      true,
    );
  });
});
