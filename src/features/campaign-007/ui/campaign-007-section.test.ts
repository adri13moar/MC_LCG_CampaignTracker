import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_007_SCENARIO_KEYS } from '../data/catalogs';
import type { SideMissionKey } from '../data/catalogs';
import { initializeCampaign007Run } from '../domain/creation';
import { readMission, readOverseers } from '../domain/run-fields';
import { createCampaign007Section } from './campaign-007-section';

const MISSION_KEYS: SideMissionKey[] = [
  'SEATTLE_CORE',
  'EVACUATE',
  'SEA_WALL',
  'MISSING_MUTANTS',
  'PROTECT_PROFESSOR',
];

const MISSION_NAMES = [
  'Liberar el Núcleo de Seattle',
  'Evacuar a los supervivientes',
  'Sabotear la Muralla Marina',
  'Encontrar a los mutantes desaparecidos',
  'Proteger al Profesor',
];

const OVERSEER_NAMES = [
  'Mister Siniestro',
  'El Rey Sombra',
  'Abismo',
  'Hombre de Azúcar',
  'Mikhail Rasputin',
];

const INITIAL_STATUSES: ScenarioStatus[] = ['CURRENT', 'PENDING', 'PENDING', 'PENDING', 'PENDING'];

function run007(
  statuses: ScenarioStatus[] = INITIAL_STATUSES,
  status: CampaignRun['status'] = 'IN_PROGRESS',
): CampaignRun {
  const base = makeValidRun({
    runId: '007-UI-TEST',
    campaignId: '007',
    status,
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_007_SCENARIO_KEYS.map((key, index): [string, ScenarioEntry] => [
        key,
        { status: statuses[index] ?? 'PENDING' },
      ]),
    ),
  });
  return initializeCampaign007Run(base, () => 0);
}

function withMission(
  run: CampaignRun,
  missionKey: SideMissionKey,
  assignedScenario: number | null,
  result: { isDefeated?: boolean; isNotDefeated?: boolean } = {},
): CampaignRun {
  return {
    ...run,
    sideMissions: (run.sideMissions ?? []).map((mission) =>
      mission.missionKey === missionKey
        ? {
            ...mission,
            assignedScenario,
            isDefeated: result.isDefeated === true,
            isNotDefeated: result.isNotDefeated === true,
          }
        : mission,
    ),
  };
}

function setup() {
  const save = vi.fn(async (next: CampaignRun) => {
    void next;
    return true;
  });
  const notify = vi.fn();
  const confirm = vi.fn(() => true);
  const section = createCampaign007Section({ save, notify, confirm });
  document.body.append(section.element);
  return { section, save, notify, confirm };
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

function missionRow(
  section: ReturnType<typeof setup>['section'],
  missionKey: SideMissionKey,
): HTMLElement {
  const row = section.element.querySelector<HTMLElement>(
    `[data-role="mission-row"][data-mission="${missionKey}"]`,
  );
  if (row === null) throw new Error(`Missing mission row ${missionKey}`);
  return row;
}

function missionControls(section: ReturnType<typeof setup>['section'], missionKey: SideMissionKey) {
  const row = missionRow(section, missionKey);
  const select = row.querySelector<HTMLSelectElement>('[data-role="mission-assignment"]');
  const defeated = row.querySelector<HTMLInputElement>('[data-role="mission-defeated"]');
  const notDefeated = row.querySelector<HTMLInputElement>('[data-role="mission-not-defeated"]');
  if (select === null || defeated === null || notDefeated === null) {
    throw new Error(`Mission ${missionKey} is missing its controls`);
  }
  return { select, defeated, notDefeated };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 007 section', () => {
  it('renders the five side missions with their Spanish name and controls', () => {
    const run = run007();
    const { section } = setup();
    section.render(run, false);

    expect(section.element.getAttribute('data-role')).toBe('campaign-007-section');
    expect(section.element.querySelector('h2')?.textContent).toBe('Misiones secundarias');

    const rows = [...section.element.querySelectorAll<HTMLElement>('[data-role="mission-row"]')];
    expect(rows).toHaveLength(5);
    expect(rows.map((row) => row.dataset.mission)).toEqual(MISSION_KEYS);
    expect(rows.map((row) => row.querySelector('[data-field="mission-name"]')?.textContent)).toEqual(
      MISSION_NAMES,
    );

    for (const row of rows) {
      const select = row.querySelector<HTMLSelectElement>('[data-role="mission-assignment"]');
      expect(select).not.toBeNull();
      const values = [...select!.options].map((option) => option.value);
      expect(values.slice(-5)).toEqual(['1', '2', '3', '4', '5']);
      const assigned = select!.value !== '';
      expect(values).toEqual(assigned ? ['1', '2', '3', '4', '5'] : ['', '1', '2', '3', '4', '5']);
      if (!assigned) {
        expect([...select!.options][0].textContent).toBe('Sin asignar');
      }
      expect(row.querySelector('[data-role="mission-defeated"]')).not.toBeNull();
      expect(row.querySelector('[data-role="mission-not-defeated"]')).not.toBeNull();
      const name = row.querySelector('[data-field="mission-name"]')?.textContent ?? '';
      for (const role of ['mission-defeated', 'mission-not-defeated']) {
        expect(row.querySelector(`[data-role="${role}"]`)?.getAttribute('aria-label')).toContain(name);
      }
    }
  });

  it('edits only the mission assigned to the current scenario of an in-progress run', () => {
    const run = withMission(run007(), 'EVACUATE', 2);
    const { section } = setup();
    section.render(run, false);

    const current = missionControls(section, 'SEATTLE_CORE');
    expect(current.select.value).toBe('1');
    expect(current.select.disabled).toBe(false);
    expect(current.defeated.disabled).toBe(false);
    expect(current.notDefeated.disabled).toBe(false);

    const pending = missionControls(section, 'EVACUATE');
    expect(pending.select.disabled).toBe(true);
    expect(pending.defeated.disabled).toBe(true);
    expect(pending.notDefeated.disabled).toBe(true);

    const unassigned = missionControls(section, 'SEA_WALL');
    expect(unassigned.select.disabled).toBe(true);
    expect(unassigned.defeated.disabled).toBe(true);
    expect(unassigned.notDefeated.disabled).toBe(true);

    const professor = missionControls(section, 'PROTECT_PROFESSOR');
    expect(professor.select.value).toBe('5');
    expect(professor.select.disabled).toBe(true);
    expect(professor.defeated.disabled).toBe(true);
    expect(professor.notDefeated.disabled).toBe(true);
  });

  it('saves a valid manual reassignment of a current mission', async () => {
    const run = run007();
    const { section, save } = setup();
    section.render(run, false);

    const { select } = missionControls(section, 'SEATTLE_CORE');
    select.value = '4';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(readMission(saved, 'SEATTLE_CORE').assignedScenario).toBe(4);
    expect(saved.scenarios.scenario1?.status).toBe('CURRENT');
  });

  it('notifies and does not save an invalid reassignment target', async () => {
    const run = run007();
    const { section, save, notify } = setup();
    section.render(run, false);

    const { select } = missionControls(section, 'SEATTLE_CORE');
    select.value = '5';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    expect(notify.mock.calls[0]?.[0]).toEqual(expect.any(String));
    expect(save).not.toHaveBeenCalled();
    expect(select.value).toBe('1');
  });

  it('clears No derrotada when Derrotada is checked', async () => {
    const run = withMission(run007(), 'SEATTLE_CORE', 1, { isNotDefeated: true });
    const { section, save } = setup();
    section.render(run, false);

    const { defeated } = missionControls(section, 'SEATTLE_CORE');
    defeated.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(readMission(saved, 'SEATTLE_CORE')).toMatchObject({
      isDefeated: true,
      isNotDefeated: false,
    });
  });

  it('clears Derrotada when No derrotada is checked', async () => {
    const run = withMission(run007(), 'SEATTLE_CORE', 1, { isDefeated: true });
    const { section, save } = setup();
    section.render(run, false);

    const { notDefeated } = missionControls(section, 'SEATTLE_CORE');
    notDefeated.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(readMission(saved, 'SEATTLE_CORE')).toMatchObject({
      isDefeated: false,
      isNotDefeated: true,
    });
  });

  it('renders the five Overseers with Spanish aria-labels and saves only the toggled one', async () => {
    const run = run007();
    const { section, save } = setup();
    section.render(run, false);

    const group = section.element.querySelector('[data-role="overseers"]');
    expect(group).not.toBeNull();
    const inputs = [...group!.querySelectorAll<HTMLInputElement>('[data-role="overseer"]')];
    expect(inputs).toHaveLength(5);
    expect(inputs.map((input) => input.getAttribute('aria-label'))).toEqual(OVERSEER_NAMES);
    expect(inputs.every((input) => !input.checked)).toBe(true);

    const sugarMan = inputs.find(
      (input) => input.getAttribute('aria-label') === 'Hombre de Azúcar',
    );
    expect(sugarMan).toBeDefined();
    sugarMan!.click();

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(readOverseers(saved)).toEqual({
      MISTER_SINISTER: false,
      SHADOW_KING: false,
      ABYSS: false,
      SUGAR_MAN: true,
      MIKHAIL_RASPUTIN: false,
    });
  });

  it('disables every control in a terminal run', () => {
    const run = run007(INITIAL_STATUSES, 'COMPLETED');
    const { section } = setup();
    section.render(run, false);

    expect(section.element.querySelectorAll('[data-role="mission-row"]')).toHaveLength(5);
    expect(section.element.querySelectorAll('[data-role="mission-assignment"]')).toHaveLength(5);
    expect(section.element.querySelectorAll('[data-role="mission-defeated"]')).toHaveLength(5);
    expect(section.element.querySelectorAll('[data-role="mission-not-defeated"]')).toHaveLength(5);
    expect(section.element.querySelectorAll('[data-role="overseer"]')).toHaveLength(5);

    const controls = [
      ...section.element.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
    ];
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) expect(control.disabled).toBe(true);
  });
});

describe('campaign 007 scenario rows', () => {
  it('renders no scenario-row option controls and keeps missions and overseers in the section', () => {
    const run = run007();
    const { section } = setup();
    section.render(run, false);

    const currentRow = mountScenario(section, run, 'scenario1');
    expect(currentRow.querySelector('input, select, textarea')).toBeNull();
    expect(currentRow.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(currentRow.querySelector('[data-role="campaign-007-scenario-controls"]')).toBeNull();

    expect(section.element.querySelectorAll('[data-role="mission-row"]')).toHaveLength(5);
    expect(section.element.querySelectorAll('[data-role="overseer"]')).toHaveLength(5);
  });

  it('keeps reversion actions without inline options on successful rows', () => {
    const run = run007(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']);
    const { section } = setup();
    section.render(run, false);

    const row = mountScenario(section, run, 'scenario1');
    expect(row.querySelector('input, select, textarea')).toBeNull();
    expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(row.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    expect(row.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('offers reopen only for the last successful scenario', () => {
    const run = run007(['SUCCESSFUL', 'SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING']);
    const { section } = setup();
    section.render(run, false);

    const first = mountScenario(section, run, 'scenario1');
    expect(first.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(first.querySelector('[data-action="revert-scenario"]')).not.toBeNull();

    const second = mountScenario(section, run, 'scenario2');
    expect(second.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    expect(second.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('reopens the last successful scenario after confirmation', async () => {
    const run = run007(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']);
    const { section, save, confirm } = setup();
    section.render(run, false);

    const row = mountScenario(section, run, 'scenario1');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')!.click();
    expect(confirm).toHaveBeenCalledWith(
      '¿Reabrir el escenario? Los escenarios posteriores en curso se reiniciarán.',
    );
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0].scenarios.scenario1.status).toBe('CURRENT');
  });

  it('reverts a successful scenario to pending after confirmation', async () => {
    const run = run007(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']);
    const { section, save, confirm } = setup();
    section.render(run, false);

    const row = mountScenario(section, run, 'scenario1');
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')!.click();
    expect(confirm).toHaveBeenCalledWith(
      '¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.',
    );
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const saved = save.mock.calls[0][0] as CampaignRun;
    expect(saved.scenarios.scenario1.status).toBe('CURRENT');
    expect(saved.scenarios.scenario2.status).toBe('PENDING');
  });

  it('does not reopen or revert when the confirmation is declined', async () => {
    const run = run007(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']);
    const { section, save, confirm } = setup();
    confirm.mockReturnValue(false);
    section.render(run, false);

    const row = mountScenario(section, run, 'scenario1');
    row.querySelector<HTMLButtonElement>('[data-action="reopen-scenario"]')!.click();
    row.querySelector<HTMLButtonElement>('[data-action="revert-scenario"]')!.click();

    await Promise.resolve();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(save).not.toHaveBeenCalled();
  });

  it('omits reversion actions on current scenarios and terminal runs', () => {
    const run = run007(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']);
    const { section } = setup();

    const currentRow = mountScenario(section, run, 'scenario2');
    expect(currentRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(currentRow.querySelector('[data-action="revert-scenario"]')).toBeNull();

    const completed = run007(
      ['SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL', 'SUCCESSFUL'],
      'COMPLETED',
    );
    for (const key of ['scenario1', 'scenario5']) {
      const terminalRow = mountScenario(section, completed, key, true);
      expect(terminalRow.querySelector('input, select, textarea')).toBeNull();
      expect(terminalRow.querySelector('[data-action="reopen-scenario"]')).toBeNull();
      expect(terminalRow.querySelector('[data-action="revert-scenario"]')).toBeNull();
    }
  });
});
