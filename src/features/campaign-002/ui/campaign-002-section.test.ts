import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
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

describe('campaign 002 scenario controls', () => {
  it('names each scenario control after its scenario', () => {
    const run = run002();
    const { section } = setup(run);
    const row = mountScenario(section, run, 'scenario4');

    const earned = row.querySelector('[data-role="earned-units"]');
    const headhunter = row.querySelector('[data-role="headhunter-defeated"]');
    const evasion = row.querySelector('[data-role="evasion-counters"]');
    expect(earned?.getAttribute('aria-label')).toContain('Nébula');
    expect(headhunter?.getAttribute('aria-label')).toContain('Nébula');
    expect(evasion?.getAttribute('aria-label')).toContain('Nébula');

    const first = mountScenario(section, run, 'scenario1');
    expect(
      first.querySelector('[data-role="earned-units"]')?.getAttribute('aria-label'),
    ).toContain('Hermandad de los Badoon');
  });

  it('edits earned units outside pending scenarios', async () => {
    const run = run002();
    const { section, save } = setup(run);
    const row = mountScenario(section, run, 'scenario1');

    expect(row.textContent).toContain('Unidades conseguidas');
    const input = row.querySelector<HTMLInputElement>('[data-role="earned-units"]');
    expect(input?.disabled).toBe(false);
    if (input) {
      input.value = '4';
      input.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.earnedUnits).toBe(4);

    const pendingSetup = setup(run002());
    const pendingRow = mountScenario(pendingSetup.section, run002(), 'scenario4');
    expect(
      pendingRow.querySelector<HTMLInputElement>('[data-role="earned-units"]')?.disabled,
    ).toBe(true);
  });

  it('blocks a reduction that would leave a player negative', async () => {
    const run = run002();
    run.players[0].purchasedMarketCards = [{ cardId: '1' }, { cardId: '5' }];
    const { section, save, notify } = setup(run);
    const row = mountScenario(section, run, 'scenario1');

    const input = row.querySelector<HTMLInputElement>('[data-role="earned-units"]');
    if (input) {
      input.value = '0';
      input.dispatchEvent(new Event('change'));
    }

    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith(
        'No puedes reducir las unidades conseguidas: algún jugador tendría unidades disponibles negativas.',
      ),
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('toggles the headhunter checkbox on current scenarios only', async () => {
    const run = run002();
    const { section, save } = setup(run);
    const row = mountScenario(section, run, 'scenario3');

    expect(row.textContent).toContain('¿Ha sido derrotado el Cazador de cabezas?');
    const checkbox = row.querySelector<HTMLInputElement>('[data-role="headhunter-defeated"]');
    expect(checkbox?.disabled).toBe(false);
    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario3.headhunterDefeated).toBe(true);

    const locked = mountScenario(section, run, 'scenario1');
    expect(
      locked.querySelector<HTMLInputElement>('[data-role="headhunter-defeated"]')?.disabled,
    ).toBe(true);
  });

  it('records evasion counters only on scenario 4', async () => {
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
    const row = mountScenario(section, run, 'scenario4');

    expect(row.textContent).toContain('Contadores de Evasión');
    const input = row.querySelector<HTMLInputElement>('[data-role="evasion-counters"]');
    if (input) {
      input.value = '2';
      input.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario4.evasionCounters).toBe(2);

    const other = mountScenario(section, run, 'scenario3');
    expect(other.querySelector('[data-role="evasion-counters"]')).toBeNull();
  });

  it('shows eliminated players only in Expert scenarios 1-4', async () => {
    const expert = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { playerNumber: 1, ...makeValidNormalPlayer({ heroeName: 'Spider-Man' }), currentHp: 10 },
        { playerNumber: 2, ...makeValidNormalPlayer({ heroeName: 'Iron Man' }), currentHp: 9 },
      ],
    });
    const { section, save } = setup(expert);
    const row = mountScenario(section, expert, 'scenario3');

    expect(row.textContent).toContain('Jugadores eliminados');
    expect(row.textContent).toContain('Spider-Man');
    expect(row.textContent).toContain('Iron Man');
    const checkboxes = row.querySelectorAll<HTMLInputElement>('[data-role="eliminated-player"]');
    expect(checkboxes).toHaveLength(2);
    checkboxes[1].checked = true;
    checkboxes[1].dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario3.eliminatedPlayers).toEqual([2]);

    const normalRow = mountScenario(setup(run002()).section, run002(), 'scenario3');
    expect(normalRow.querySelector('[data-role="eliminated-players"]')).toBeNull();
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
    expect(row.textContent).toContain('Amenaza en Pincer Maneuver: 1');

    const pendingRow = mountScenario(setup(run002()).section, run002(), 'scenario5');
    expect(pendingRow.textContent).toContain('Amenaza en Pincer Maneuver: —');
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

  it('serializes rapid mutations and builds each from the latest saved run', async () => {
    const run = run002();
    const { section, saves, resolvers } = deferredSetup();
    const row = mountScenario(section, run, 'scenario3');

    const checkbox = row.querySelector<HTMLInputElement>('[data-role="headhunter-defeated"]');
    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    const input = row.querySelector<HTMLInputElement>('[data-role="earned-units"]');
    if (input) {
      input.value = '4';
      input.dispatchEvent(new Event('change'));
    }

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0]();
    await vi.waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].scenarios.scenario3.headhunterDefeated).toBe(true);
    expect(saves[1].scenarios.scenario3.earnedUnits).toBe(4);
    resolvers[1]();
  });

  it('stops queued mutations after a failed save', async () => {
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
    const row = mountScenario(section, run, 'scenario3');

    const checkbox = row.querySelector<HTMLInputElement>('[data-role="headhunter-defeated"]');
    if (checkbox) {
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
    }
    const input = row.querySelector<HTMLInputElement>('[data-role="earned-units"]');
    if (input) {
      input.value = '4';
      input.dispatchEvent(new Event('change'));
    }

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0](false);
    await Promise.resolve();
    await Promise.resolve();
    expect(saves).toHaveLength(1);
  });

  it('shows the stored 002 scenario data disabled in terminal runs', () => {
    const run = run002({
      status: 'COMPLETED',
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { playerNumber: 1, ...makeValidNormalPlayer({ heroeName: 'Spider-Man' }), currentHp: 10 },
        { playerNumber: 2, ...makeValidNormalPlayer({ heroeName: 'Iron Man' }), currentHp: 9 },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3, headhunterDefeated: true },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 2 },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const { section } = setup(run);

    const row = mountScenario(section, run, 'scenario1', true);
    const earned = row.querySelector<HTMLInputElement>('[data-role="earned-units"]');
    const headhunter = row.querySelector<HTMLInputElement>('[data-role="headhunter-defeated"]');
    expect(earned?.disabled).toBe(true);
    expect(earned?.value).toBe('3');
    expect(headhunter?.disabled).toBe(true);
    expect(headhunter?.checked).toBe(true);
    expect(
      row.querySelectorAll<HTMLInputElement>('[data-role="eliminated-player"]')[0]?.disabled,
    ).toBe(true);
    expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();

    const evasionRow = mountScenario(section, run, 'scenario4', true);
    const evasion = evasionRow.querySelector<HTMLInputElement>('[data-role="evasion-counters"]');
    expect(evasion?.disabled).toBe(true);
    expect(evasion?.value).toBe('2');
  });
});
