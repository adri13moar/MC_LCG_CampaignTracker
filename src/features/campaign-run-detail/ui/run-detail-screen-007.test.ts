import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  PlayerData,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_007_SCENARIO_KEYS } from '../../campaign-007/data/catalogs';
import type { SideMissionKey } from '../../campaign-007/data/catalogs';
import { initializeCampaign007Run } from '../../campaign-007/domain/creation';
import { readMission, readMissionForScenario } from '../../campaign-007/domain/run-fields';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';
import {
  cancelSuccessDialog,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-12-11';
const RUN_ID = '007-DEV-TEST';
const CAMPAIGN_NAME = 'La Era de Apocalipsis';

const INITIAL_STATUSES: ScenarioStatus[] = ['CURRENT', 'PENDING', 'PENDING', 'PENDING', 'PENDING'];
const FINAL_STATUSES: ScenarioStatus[] = [
  'SUCCESSFUL',
  'SUCCESSFUL',
  'SUCCESSFUL',
  'SUCCESSFUL',
  'CURRENT',
];

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: CampaignRun['scenarios'];
};

function players(count: number): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` }),
  }));
}

function scenarioMap(statuses: ScenarioStatus[]): CampaignRun['scenarios'] {
  return Object.fromEntries(
    CAMPAIGN_007_SCENARIO_KEYS.map((key, index): [string, ScenarioEntry] => [
      key,
      { status: statuses[index] ?? 'PENDING' },
    ]),
  );
}

function run007(overrides: RunOverrides = {}, random: () => number = () => 0): CampaignRun {
  const base = makeValidRun({
    runId: RUN_ID,
    campaignId: '007',
    players: players(1),
    scenarios: scenarioMap(INITIAL_STATUSES),
    ...overrides,
  });
  return initializeCampaign007Run(base, random);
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

function finalRun(professor: { isDefeated?: boolean; isNotDefeated?: boolean } = {}): CampaignRun {
  const run = run007({ scenarios: scenarioMap(FINAL_STATUSES) });
  return withMission(run, 'PROTECT_PROFESSOR', 5, professor);
}

function createTabSync(): TabSync & { listener: () => void } {
  let registered: (() => void) | undefined;
  return {
    listener: () => registered?.(),
    publish: vi.fn(),
    subscribe(next: () => void): () => void {
      registered = next;
      return () => {
        registered = undefined;
      };
    },
    close: vi.fn(),
  };
}

function createDeps(
  run: CampaignRun | undefined,
  repository: RunRepository = new InMemoryRunRepository(run === undefined ? [] : [run]),
  overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {},
): RunDetailDeps {
  return {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: CAMPAIGN_NAME,
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

async function mountRun(
  run: CampaignRun | undefined,
  repository?: RunRepository,
  overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {},
) {
  const deps = createDeps(run, repository, overrides);
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { deps, element: screen.element, screen };
}

afterEach(() => {
  removeSuccessDialog();
  document.body.replaceChildren();
});

describe('campaign 007 run detail', () => {
  it('mounts only the campaign 007 section for a 007 run', async () => {
    const run = run007();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="campaign-007-section"]')).not.toBeNull();
    const sectionRoles = [
      ...element.querySelectorAll<HTMLElement>('[data-role$="-section"]'),
    ].map((section) => section.getAttribute('data-role'));
    expect(sectionRoles).toEqual(['campaign-007-section']);
  });

  it('offers only the scenario 5 result allowed by the professor mission', async () => {
    const defeated = await mountRun(finalRun({ isDefeated: true }));
    const defeatedRow = required(
      defeated.element,
      '[data-role="scenario-row"][data-scenario="scenario5"]',
    );
    const defeatedSucceed = defeatedRow.querySelector<HTMLButtonElement>('[data-action="succeed"]');
    expect(defeatedSucceed).not.toBeNull();
    expect(defeatedSucceed?.disabled).toBe(false);
    expect(defeatedRow.querySelector('[data-action="fail"]')).toBeNull();

    const notDefeated = await mountRun(finalRun({ isNotDefeated: true }));
    const notDefeatedRow = required(
      notDefeated.element,
      '[data-role="scenario-row"][data-scenario="scenario5"]',
    );
    expect(notDefeatedRow.querySelector('[data-action="succeed"]')).toBeNull();
    expect(notDefeatedRow.querySelector('[data-action="fail"]')).not.toBeNull();

    const unresolved = await mountRun(finalRun());
    const unresolvedRow = required(
      unresolved.element,
      '[data-role="scenario-row"][data-scenario="scenario5"]',
    );
    expect(unresolvedRow.querySelector('[data-action="succeed"]')).toBeNull();
    expect(unresolvedRow.querySelector('[data-action="fail"]')).toBeNull();
  });

  it('completes the campaign with a WIN when scenario 5 succeeds', async () => {
    const run = finalRun({ isDefeated: true });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario5');
    expect(dialog.open).toBe(true);
    expect(
      dialog.querySelector('[data-role="scenario-success-options"]')?.childNodes,
    ).toHaveLength(0);
    expect(dialog.querySelector('input, select, textarea')).toBeNull();
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.campaignResult).toBe('WIN');
      expect(stored?.endDate).toBe(TODAY);
    });
  });

  it('opens an empty options modal for a current scenario with no inline controls', async () => {
    const run = run007();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    expect(row.querySelector('input, select, textarea')).toBeNull();
    expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const options = dialog.querySelector('[data-role="scenario-success-options"]');
    expect(options?.childNodes).toHaveLength(0);
    expect(dialog.querySelector('[data-action="cancel-success"]')?.textContent).toBe('Cancelar');
    expect(dialog.querySelector('[data-action="confirm-success"]')?.textContent).toBe('Superado');
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('loses the campaign when scenario 5 fails on a normal run with the professor not defeated', async () => {
    const run = withMission(
      run007({
        campaignDifficulty: 'NORMAL',
        scenarioDifficulty: 'NORMAL',
        scenarios: scenarioMap(FINAL_STATUSES),
      }),
      'PROTECT_PROFESSOR',
      5,
      { isNotDefeated: true },
    );
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario5"] [data-action="fail"]',
    ).click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('LOST');
      expect(stored?.campaignResult).toBe('LOST');
      expect(stored?.endDate).toBe(TODAY);
    });
  });

  it('assigns a mission to scenario 2 when scenario 1 succeeds', async () => {
    const run = run007();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(
      dialog.querySelector('[data-role="scenario-success-options"]')?.childNodes,
    ).toHaveLength(0);
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1?.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario2?.status).toBe('CURRENT');
      const assigned = readMissionForScenario(stored as CampaignRun, 2);
      expect(assigned).toBeDefined();
      expect(assigned?.missionKey).not.toBe('PROTECT_PROFESSOR');
    });
  });

  it('keeps the previous state and reports a failed save confirmed from the modal', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run007();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(
      dialog.querySelector('[data-role="scenario-success-options"]')?.childNodes,
    ).toHaveLength(0);
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(element.dataset.state).toBe('error');
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
  });

  it('reverts scenario 1 to pending and cascades scenario 2 with its mission unassigned', async () => {
    let run = run007({ scenarios: scenarioMap(['SUCCESSFUL', 'CURRENT', 'PENDING', 'PENDING', 'PENDING']) });
    run = withMission(run, 'EVACUATE', 2, { isDefeated: true });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const revert = required(row, '[data-action="revert-scenario"]');
    expect(revert.textContent).toBe('Revertir a pendiente');
    revert.click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1?.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario2?.status).toBe('PENDING');
      expect(readMission(stored as CampaignRun, 'EVACUATE').assignedScenario).toBeNull();
    });
  });

  it('renders a terminal run read-only with a reopen action', async () => {
    const run = run007({
      status: 'COMPLETED',
      endDate: TODAY,
      scenarios: scenarioMap([
        'SUCCESSFUL',
        'SUCCESSFUL',
        'SUCCESSFUL',
        'SUCCESSFUL',
        'SUCCESSFUL',
      ]),
    });
    const { element } = await mountRun(run);

    const section = required(element, '[data-role="campaign-007-section"]');
    expect(section.querySelectorAll('[data-role="mission-row"]')).toHaveLength(5);
    const controls = [
      ...section.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
    ];
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) expect(control.disabled).toBe(true);

    const reopen = required(element, '[data-action="reopen"]');
    expect(reopen.textContent).toBe('Reabrir');
  });

  it('clears the campaign result and end date when reopening a terminal run', async () => {
    const run = run007({
      status: 'LOST',
      endDate: TODAY,
      scenarios: scenarioMap([
        'SUCCESSFUL',
        'SUCCESSFUL',
        'SUCCESSFUL',
        'SUCCESSFUL',
        'FAILED',
      ]),
    });
    run.campaignResult = 'LOST';
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="reopen"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('IN_PROGRESS');
      expect(stored?.endDate).toBeNull();
      expect(stored?.campaignResult).toBeNull();
    });
  });
});
