import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createCampaign006Section } from './campaign-006-section';

function run006(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '006',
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
}

function setup(run: CampaignRun) {
  void run;
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign006Section({ save, notify, confirm, random: () => 0.99 });
  return { section, save, notify, confirm };
}

function deferredSetup() {
  const saves: CampaignRun[] = [];
  const resolvers: Array<(saved: boolean) => void> = [];
  const save = vi.fn((next: CampaignRun) => {
    saves.push(next);
    return new Promise<boolean>((resolve) => {
      resolvers.push(resolve);
    });
  });
  const section = createCampaign006Section({
    save,
    notify: vi.fn(),
    confirm: () => true,
    random: () => 0.99,
  });
  return { section, save, saves, resolvers };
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

describe('campaign 006 Marauder and resource controls', () => {
  it('selects three unique Marauders, filters duplicates and resets the selection', async () => {
    const run = run006();
    const { section, save } = setup(run);
    section.render(run, false);

    const select = (slot: number) =>
      section.element.querySelector<HTMLSelectElement>(
        `[data-role="marauder-select"][data-slot="${slot}"]`,
      );
    expect(section.element.querySelectorAll('[data-role="marauder-select"]')).toHaveLength(3);

    select(0)!.value = 'ARCLIGHT';
    select(0)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    let saved = save.mock.calls[0][0];
    section.render(saved, false);

    const secondOptions = [...select(1)!.options].map((option) => option.value);
    expect(secondOptions).toContain('BLOCKBUSTER');
    expect(secondOptions).not.toContain('ARCLIGHT');

    select(1)!.value = 'BLOCKBUSTER';
    select(1)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    saved = save.mock.calls[1][0];
    section.render(saved, false);

    select(2)!.value = 'CHIMERA';
    select(2)!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(3));
    saved = save.mock.calls[2][0];
    expect(saved.defeatedMarauders).toEqual(['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA']);

    section.render(saved, false);
    section.element.querySelector<HTMLButtonElement>('[data-action="reset-marauders"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(4));
    expect(save.mock.calls[3][0].defeatedMarauders).toEqual([]);
    expect(save.mock.calls[3][0].marauderScenario2).toBeNull();
  });

  it('reports the scenario 1 prerequisite without rendering an inline blocked message', () => {
    const run = run006();
    const { section } = setup(run);
    expect(section.isSuccessBlocked(run, 'scenario1')).toBe(
      'Selecciona tres merodeadores únicos antes de superar el escenario 1.',
    );
    const row = mountScenario(section, run, 'scenario1');
    expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(row.textContent).not.toContain('tres merodeadores únicos');
    expect(row.querySelector('input, select, textarea')).toBeNull();

    const missingMorlocks = run006();
    missingMorlocks.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    expect(setup(missingMorlocks).section.isSuccessBlocked(missingMorlocks, 'scenario1')).toBe(
      'Indica cuántos morlocks se salvaron (1–4) antes de superar el escenario 1.',
    );

    const complete = run006();
    complete.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    complete.savedMorlocks = 3;
    expect(setup(complete).section.isSuccessBlocked(complete, 'scenario1')).toBeUndefined();
    const completeRow = mountScenario(setup(complete).section, complete, 'scenario1');
    expect(completeRow.querySelector('[data-role="success-blocked"]')).toBeNull();

    const successful = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const successfulRow = mountScenario(setup(successful).section, successful, 'scenario1');
    expect(successfulRow.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(successfulRow.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
    expect(successfulRow.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    expect(successfulRow.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
    expect(successfulRow.querySelector('input, select, textarea')).toBeNull();
  });

  it('draws the scenario 2 Marauder deterministically and disables a second draw', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    const { section, save } = setup(run);
    section.render(run, false);

    section.element.querySelector<HTMLButtonElement>('[data-action="marauder-random"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].marauderScenario2).toBe('VERTIGO');

    section.render(save.mock.calls[0][0], false);
    expect(
      section.element.querySelector<HTMLButtonElement>('[data-action="marauder-random"]')?.disabled,
    ).toBe(true);
  });

  it('stores Morlocks and Hope damage', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup(run);
    section.render(run, false);

    const morlocks = section.element.querySelector<HTMLSelectElement>('[data-role="saved-morlocks"]');
    morlocks!.value = '3';
    morlocks!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].savedMorlocks).toBe(3);

    const hope = section.element.querySelector<HTMLSelectElement>(
      '[data-role="hope-damage"][data-scenario="3"]',
    );
    hope!.value = '2';
    hope!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][0].hopeSummersDamageScenario3).toBe(2);
  });
});

describe('campaign 006 side schemes and reversion', () => {
  it('assigns and achieves a side scheme', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, save } = setup(run);
    section.render(run, false);

    expect(section.element.querySelectorAll('[data-role="side-scheme-row"]')).toHaveLength(6);
    expect(section.element.textContent).toContain('Reunir al equipo');
    expect(section.element.textContent).toContain('Malicia');

    const scenario = section.element.querySelector<HTMLSelectElement>(
      '[data-role="side-scheme-row"][data-key="GATHER_THE_TEAM"] [data-role="side-scheme-scenario"]',
    );
    scenario!.value = '2';
    scenario!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    let saved = save.mock.calls[0][0];
    expect(saved.playerSideSchemes?.[0]?.chosenScenario).toBe(2);

    section.render(saved, false);
    const achieved = section.element.querySelector<HTMLInputElement>(
      '[data-role="side-scheme-row"][data-key="GATHER_THE_TEAM"] [data-role="side-scheme-achieved"]',
    );
    achieved!.checked = true;
    achieved!.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    saved = save.mock.calls[1][0];
    expect(saved.playerSideSchemes?.[0]?.isAchieved).toBe(true);
  });

  it('shows locked schemes and confirms reversion', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: false, isLocked: true },
    ];
    const { section, confirm, save } = setup(run);
    section.render(run, false);

    expect(
      section.element.querySelector('[data-role="side-scheme-locked"]')?.textContent,
    ).toBe('Bloqueado');
    expect(
      section.element.querySelector<HTMLSelectElement>('[data-role="side-scheme-scenario"]')
        ?.disabled,
    ).toBe(true);

    const row = mountScenario(section, run, 'scenario1');
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')?.click();
    expect(confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.status).toBe('CURRENT');
  });

  it('builds a queued reversion from the latest saved edit', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const { section, saves, resolvers } = deferredSetup();
    section.render(run, false);

    const hope = section.element.querySelector<HTMLSelectElement>(
      '[data-role="hope-damage"][data-scenario="3"]',
    );
    hope!.value = '2';
    hope!.dispatchEvent(new Event('change'));

    const row = mountScenario(section, run, 'scenario3');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')?.click();

    await vi.waitFor(() => expect(saves).toHaveLength(1));
    resolvers[0](true);
    await vi.waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].hopeSummersDamageScenario3).toBe(2);
    expect(saves[1].scenarios.scenario3.status).toBe('CURRENT');
  });

  it('disables every 006 control in a terminal run', () => {
    const run = run006({ status: 'COMPLETED', endDate: '2026-12-10' });
    run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    const { section } = setup(run);
    section.render(run, true);

    expect(
      section.element.querySelector<HTMLSelectElement>('[data-role="marauder-select"]')?.disabled,
    ).toBe(true);
    expect(
      section.element.querySelector<HTMLSelectElement>('[data-role="saved-morlocks"]')?.disabled,
    ).toBe(true);
    expect(
      section.element.querySelector<HTMLSelectElement>('[data-role="side-scheme-scenario"]')
        ?.disabled,
    ).toBe(true);

    const assigned = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    assigned.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 2, isAchieved: false, isLocked: false },
    ];
    const assignedSection = setup(assigned).section;
    assignedSection.render(assigned, false);
    expect(
      (assignedSection.element.querySelector('[data-role="side-scheme-scenario"]') as HTMLSelectElement)
        .disabled,
    ).toBe(true);
  });
});
