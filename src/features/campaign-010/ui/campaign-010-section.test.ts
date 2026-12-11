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
    expect(section.element.querySelector('h2')?.textContent).toContain('Escenarios y villanos');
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

  it('limits the villain draw to scenarios without an assigned villain', () => {
    const assigned = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section } = setup(assigned.run);

    const assignedDraw = scenarioRow(section, 'scenario205').querySelector<HTMLButtonElement>(
      '[data-action="draw-villain"]',
    );
    const freeDraw = scenarioRow(section, 'scenario206').querySelector<HTMLButtonElement>(
      '[data-action="draw-villain"]',
    );
    expect(assignedDraw?.disabled).toBe(true);
    expect(freeDraw?.disabled).toBe(false);
  });

  it('toggles an attempt off across rapid clicks before persistence resolves', async () => {
    const run = run010();
    const pendingSaves: Array<(value: boolean) => void> = [];
    const save = vi.fn(
      (next: CampaignRun) =>
        new Promise<boolean>((resolve) => {
          void next;
          pendingSaves.push(resolve);
        }),
    );
    const section = createCampaign010Section({
      save,
      notify: vi.fn(),
      today: '2026-12-10',
      random: () => 0,
    });
    section.render(run, false);

    const attempt = scenarioRow(section, 'scenario205').querySelector<HTMLButtonElement>(
      '[data-attempt="ATTEMPT_1"]',
    );
    if (attempt === null) throw new Error('Missing attempt button');
    attempt.click();
    attempt.click();

    await vi.waitFor(() => expect(pendingSaves).toHaveLength(1));
    pendingSaves[0](true);
    await vi.waitFor(() => expect(pendingSaves).toHaveLength(2));
    pendingSaves[1](true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));

    expect(readScenario(save.mock.calls[1][0], 'scenario205').attemptState).toBe('NONE');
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

  it('shows the Expert progress message when a scenario fails', async () => {
    const run = run010({ campaignDifficulty: 'EXPERT' });
    const assigned = assignVillain(run, 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section, notify } = setup(assigned.run);

    scenarioRow(section, 'scenario205')
      .querySelector<HTMLButtonElement>('[data-attempt="FAILED"]')
      ?.click();

    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith(
        'Registra el progreso de Robo al Museo de Arte en el registro de campaña.',
      ),
    );
  });

  it('announces the Expert message only after a successful save', async () => {
    const run = run010({ campaignDifficulty: 'EXPERT' });
    const assigned = assignVillain(run, 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const save = vi.fn(async () => false);
    const notify = vi.fn();
    const section = createCampaign010Section({
      save,
      notify,
      today: '2026-12-10',
      random: () => 0,
    });
    section.render(assigned.run, false);

    scenarioRow(section, 'scenario205')
      .querySelector<HTMLButtonElement>('[data-attempt="FAILED"]')
      ?.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(notify).not.toHaveBeenCalled();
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

  it('lists the five villains and marks the assigned ones', () => {
    const assigned = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section } = setup(assigned.run);

    const list = section.element.querySelector('[data-role="villain-list"]');
    if (list === null) throw new Error('Missing villain list');
    const entries = [...list.querySelectorAll<HTMLElement>('[data-role="villain-list-entry"]')];
    expect(entries).toHaveLength(5);

    const assignedEntry = entries.find((entry) => entry.dataset.villain === 'HAMMERHEAD');
    expect(assignedEntry?.dataset.assigned).toBe('true');
    expect(assignedEntry?.textContent).toContain('Cabeza de Martillo');
    expect(assignedEntry?.textContent).toContain('Asignado');
    expect(assignedEntry?.getAttribute('aria-label')).toContain('Robo al Museo de Arte');

    const freeEntry = entries.find((entry) => entry.dataset.villain === 'BULLSEYE');
    expect(freeEntry?.dataset.assigned).toBe('false');
    expect(freeEntry?.textContent).toContain('Libre');
  });

  it('groups each scenario and gives its controls an accessible name', () => {
    const assigned = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    const { section } = setup(assigned.run);
    const row = scenarioRow(section, 'scenario205');

    expect(row.getAttribute('role')).toBe('group');
    const labelledBy = row.getAttribute('aria-labelledby');
    if (labelledBy === null) throw new Error('Missing accessible group label');
    const groupLabel = row.querySelector<HTMLElement>(`[id="${labelledBy}"]`);
    expect(groupLabel?.textContent).toContain('Robo al Museo de Arte');

    const villain = row.querySelector('[data-role="villain-select"]') as HTMLSelectElement;
    expect(villain.getAttribute('aria-label')).toContain('Robo al Museo de Arte');
    expect([...villain.options].map((option) => option.value)).not.toContain('');
    expect(villain.value).toBe('HAMMERHEAD');
    const attempt = row.querySelector('[data-attempt="ATTEMPT_1"]');
    expect(attempt?.getAttribute('aria-label')).toContain('Intento 1');
    expect(attempt?.getAttribute('aria-label')).toContain('Robo al Museo de Arte');
    const draw = row.querySelector('[data-action="draw-villain"]');
    expect(draw?.getAttribute('aria-label')).toContain('Robo al Museo de Arte');
    const completed = row.querySelector('[data-role="scenario-completed"]');
    expect(completed?.getAttribute('aria-label')).toContain('Completado');
    expect(completed?.getAttribute('aria-label')).toContain('Robo al Museo de Arte');
  });

  it('labels the removed-card inputs and names each remove action', () => {
    const run = run010();
    run.removedCards = [{ type: 'ALLY', name: 'Rictor' }];
    const { section } = setup(run);

    const remove = section.element.querySelector<HTMLButtonElement>('[data-action="remove-card"]');
    expect(remove?.getAttribute('aria-label')).toContain('Rictor');

    const type = section.element.querySelector<HTMLElement>('[data-role="removed-card-type"]');
    const name = section.element.querySelector<HTMLElement>('[data-role="removed-card-name"]');
    if (type === null || name === null) throw new Error('Missing removed-card inputs');
    expect(section.element.querySelector(`label[for="${type.id}"]`)?.textContent).toContain('Tipo');
    expect(section.element.querySelector(`label[for="${name.id}"]`)?.textContent).toContain('Nombre');
  });

  it('disables the randomizer with a caption when no scenario is available', () => {
    const run = completeAllScenarios(run010());
    const { section } = setup(run);

    const randomizer = section.element.querySelector<HTMLButtonElement>(
      '[data-action="scenario-randomizer"]',
    );
    expect(randomizer?.disabled).toBe(true);
    expect(section.element.querySelector('[data-field="randomizer-empty"]')?.textContent).toContain(
      'No quedan escenarios',
    );
  });

  it('labels each card with its scenario edition number', () => {
    const { section } = setup(run010());
    expect(
      scenarioRow(section, 'scenario205').querySelector('[data-field="scenario-edition"]')
        ?.textContent,
    ).toContain('205');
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
