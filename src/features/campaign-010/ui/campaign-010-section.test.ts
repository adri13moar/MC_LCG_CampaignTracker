import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from '../domain/catalogs';
import { initializeCampaign010Run } from '../domain/creation';
import { freeVillains, readScenario } from '../domain/run-fields';
import { assignVillain, setCompleted } from '../domain/state';
import { createCampaign010Section } from './campaign-010-section';

function run010(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  const run = makeValidRun({
    campaignId: '010',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }]),
    ),
    ...overrides,
  });
  return initializeCampaign010Run(run, 'ORDER');
}

function completeAllScenarios(run: CampaignRun): CampaignRun {
  let current = run;
  for (const scenario of CAMPAIGN_010_SCENARIOS) {
    const assigned = assignVillain(current, scenario.key, freeVillains(current)[0]);
    if (!assigned.ok) throw new Error(assigned.error);
    const completed = setCompleted(assigned.run, scenario.key, true);
    if (!completed.ok) throw new Error(completed.error);
    current = completed.run;
  }
  return current;
}

function setup(run: CampaignRun, random: () => number = () => 0) {
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const section = createCampaign010Section({ save, notify, today: '2026-12-10', random });
  section.render(run, false);
  return { section, save, notify };
}

function scenarioRow(section: ReturnType<typeof setup>['section'], key: string): HTMLElement {
  const row = section.element.querySelector<HTMLElement>(
    `[data-role="campaign-010-scenario"][data-scenario="${key}"]`,
  );
  if (row === null) throw new Error(`Missing scenario row ${key}`);
  return row;
}

function selectChange(element: HTMLSelectElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function check(element: HTMLInputElement, value: boolean): void {
  element.checked = value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 010 section', () => {
  it('renders the five scenarios, villain mode, locked Kingpin, Mary and removed cards', () => {
    const run = run010();
    const { section } = setup(run);

    expect(
      section.element.querySelectorAll('[data-role="campaign-010-scenario"]'),
    ).toHaveLength(5);
    expect(
      section.element.querySelector('[data-field="villain-mode"]')?.textContent,
    ).toContain('Orden reglamento');
    expect(
      section.element.querySelector('[data-role="campaign-010-scenario"][data-scenario="scenario205"]')
        ?.textContent,
    ).toContain('Robo al Museo de Arte');
    expect(
      (section.element.querySelector('[data-role="kingpin-defeated"]') as HTMLInputElement).disabled,
    ).toBe(true);
    expect(section.element.querySelector('[data-field="kingpin-locked"]')?.textContent).toContain(
      'Completa o fracasa los cinco escenarios',
    );
    expect(
      (section.element.querySelector('[data-role="mary-trust"]') as HTMLInputElement).checked,
    ).toBe(false);
    expect(
      (section.element.querySelector('[data-role="mary-mary"]') as HTMLInputElement).checked,
    ).toBe(false);
    expect(section.element.querySelector('[data-role="removed-cards"]')?.children).toHaveLength(0);
    expect(section.element.querySelector('[data-field="mary-ally"]')).toBeNull();
  });

  it('suggests the rulebook villain in ORDER mode and persists a unique assignment', async () => {
    const run = run010();
    const { section, save } = setup(run);

    expect(
      scenarioRow(section, 'scenario205').querySelector('[data-field="villain-suggestion"]')
        ?.textContent,
    ).toContain('Cabeza de Martillo');

    const select = scenarioRow(section, 'scenario205').querySelector<HTMLSelectElement>(
      '[data-role="villain-select"]',
    );
    if (select === null) throw new Error('Missing villain select');
    selectChange(select, 'BULLSEYE');

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(readScenario(save.mock.calls[0][0], 'scenario205').assignedVillain).toBe('BULLSEYE');
  });

  it('draws a random free villain with Sortear Villano', async () => {
    const run = run010();
    const { section, save } = setup(run, () => 0.99);

    const draw = scenarioRow(section, 'scenario206').querySelector<HTMLButtonElement>(
      '[data-action="draw-villain"]',
    );
    if (draw === null) throw new Error('Missing draw button');
    draw.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(readScenario(save.mock.calls[0][0], 'scenario206').assignedVillain).toBe('TYPHOID_MARY');
  });

  it('requires a villain to complete a scenario and freezes the villain after an attempt', async () => {
    const first = setup(run010());
    const checkbox = scenarioRow(first.section, 'scenario205').querySelector<HTMLInputElement>(
      '[data-role="scenario-completed"]',
    );
    expect((checkbox as HTMLInputElement).disabled).toBe(true);

    const assigned = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section, save } = setup(assigned.run);

    const attempt = scenarioRow(section, 'scenario205').querySelector<HTMLButtonElement>(
      '[data-attempt="ATTEMPT_1"]',
    );
    if (attempt === null) throw new Error('Missing attempt button');
    attempt.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));

    const attempted = save.mock.calls[0][0];
    section.render(attempted, false);
    expect(
      (scenarioRow(section, 'scenario205').querySelector(
        '[data-role="villain-select"]',
      ) as HTMLSelectElement).disabled,
    ).toBe(true);

    const completed = scenarioRow(section, 'scenario205').querySelector<HTMLInputElement>(
      '[data-role="scenario-completed"]',
    );
    if (completed === null) throw new Error('Missing completed checkbox');
    check(completed, true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(readScenario(save.mock.calls[1][0], 'scenario205').isCompleted).toBe(true);
  });

  it('advances two scenarios with Generar Escenarios', async () => {
    let run = run010();
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      const assigned = assignVillain(run, scenario.key, freeVillains(run)[0]);
      if (!assigned.ok) throw new Error(assigned.error);
      run = assigned.run;
    }
    const { section, save } = setup(run);

    const randomizer = section.element.querySelector<HTMLButtonElement>(
      '[data-action="scenario-randomizer"]',
    );
    if (randomizer === null) throw new Error('Missing randomizer');
    randomizer.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const advanced = CAMPAIGN_010_SCENARIOS.filter(
      (scenario) => readScenario(save.mock.calls[0][0], scenario.key).attemptState === 'ATTEMPT_1',
    );
    expect(advanced).toHaveLength(2);
  });

  it('shows the Expert progress message when a scenario fails', () => {
    const run = run010({ campaignDifficulty: 'EXPERT' });
    const assigned = assignVillain(run, 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section, notify } = setup(assigned.run);

    scenarioRow(section, 'scenario205')
      .querySelector<HTMLButtonElement>('[data-attempt="FAILED"]')
      ?.click();

    expect(notify).toHaveBeenCalledWith(
      'Registra el progreso de Robo al Museo de Arte en el registro de campaña.',
    );
  });

  it('unlocks Kingpin only at the end and records the victory date', async () => {
    const run = completeAllScenarios(run010());
    const { section, save } = setup(run);

    const kingpin = section.element.querySelector<HTMLInputElement>(
      '[data-role="kingpin-defeated"]',
    );
    expect((kingpin as HTMLInputElement).disabled).toBe(false);
    if (kingpin === null) throw new Error('Missing Kingpin checkbox');
    check(kingpin, true);

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const persisted = save.mock.calls[0][0];
    expect(persisted.status).toBe('COMPLETED');
    expect(persisted.endDate).toBe('2026-12-10');
    expect(persisted.kingpin).toEqual({ isDefeated: true });
  });

  it('keeps Mary independent and shows the ally message without her defeat', async () => {
    const run = run010();
    const { section, save } = setup(run);

    const trust = section.element.querySelector<HTMLInputElement>('[data-role="mary-trust"]');
    if (trust === null) throw new Error('Missing trust checkbox');
    check(trust, true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));

    const trusted = save.mock.calls[0][0];
    section.render(trusted, false);
    expect(section.element.querySelector('[data-field="mary-ally"]')?.textContent).toContain(
      'María Tifoidea',
    );
    expect(
      (section.element.querySelector('[data-role="mary-mary"]') as HTMLInputElement).checked,
    ).toBe(false);
  });

  it('adds trimmed removed cards, rejects duplicates and removes one', async () => {
    const run = run010();
    const { section, save, notify } = setup(run);

    const name = section.element.querySelector<HTMLInputElement>(
      '[data-role="removed-card-name"]',
    );
    if (name === null) throw new Error('Missing card name input');
    name.value = '  Rictor  ';
    section.element.querySelector<HTMLButtonElement>('[data-action="add-card"]')?.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].removedCards).toEqual([{ type: 'ALLY', name: 'Rictor' }]);

    notify.mockClear();
    section.render(save.mock.calls[0][0], false);
    const duplicate = section.element.querySelector<HTMLInputElement>(
      '[data-role="removed-card-name"]',
    );
    if (duplicate === null) throw new Error('Missing card name input');
    duplicate.value = 'Rictor';
    section.element.querySelector<HTMLButtonElement>('[data-action="add-card"]')?.click();
    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith('Esa carta ya está en la lista.'),
    );
    expect(save).toHaveBeenCalledTimes(1);

    section.element.querySelector<HTMLButtonElement>('[data-action="remove-card"]')?.click();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][0].removedCards).toEqual([]);
  });

  it('locks every control in a terminal run', () => {
    const run = completeAllScenarios(run010());
    run.status = 'COMPLETED';
    run.endDate = '2026-12-10';
    const save = vi.fn(async () => true);
    const section = createCampaign010Section({
      save,
      notify: vi.fn(),
      today: '2026-12-10',
      random: () => 0,
    });
    section.render(run, true);

    for (const button of section.element.querySelectorAll<HTMLButtonElement>('button')) {
      expect(button.disabled).toBe(true);
    }
    for (const input of section.element.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      'input, select',
    )) {
      expect(input.disabled).toBe(true);
    }
    expect(
      section.element.querySelector('[data-role="campaign-010-scenario"] [data-field="scenario-name"]'),
    ).toBeTruthy();
  });
});
