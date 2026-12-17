import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';
import {
  cancelSuccessDialog,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-12-09';
const RUN_ID = '006-DEV-TEST';
const NAMES = ['Asedio Morlock', 'A la Fuga', 'Juggernaut', 'Mister Siniestro', 'Dyscordia'];

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: CampaignRun['scenarios'];
};

function players(count: number, difficulty: Difficulty = 'NORMAL'): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...(difficulty === 'EXPERT'
      ? makeValidExpertPlayer({ playerName: `Jugador ${index + 1}`, currentHp: 10 })
      : makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` })),
  }));
}

function run006(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '006',
    players: players(1),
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

function final006(difficulty: Difficulty): CampaignRun {
  return run006({
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: players(1, difficulty),
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT' },
    },
  });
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
    campaignName: 'Próxima Evolución',
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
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

async function waitForRender(element: Element): Promise<void> {
  await vi.waitFor(() => expect(element.isConnected).toBe(false));
}

afterEach(() => {
  document.body.replaceChildren();
  removeSuccessDialog();
});

describe('campaign 006 run detail', () => {
  it('renders the labels and blocks the modal confirm until Marauders and Morlocks are set', async () => {
    const run = run006();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    expect(element.querySelector('[data-role="campaign-006-section"]')).not.toBeNull();
    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const succeed = required<HTMLButtonElement>(
      row,
      '[data-action="succeed"][data-scenario="scenario1"]',
    );
    expect(succeed.disabled).toBe(false);
    expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(element.querySelector('[data-role="scenario-options-summary"]')).toBeNull();

    const marauderMessage =
      'Selecciona tres merodeadores únicos antes de superar el escenario 1.';
    const blockedDialog = openSuccessDialog(element, 'scenario1');
    expect(
      required(blockedDialog, '[data-role="scenario-success-options"]').childNodes,
    ).toHaveLength(0);
    const blockedConfirm = required<HTMLButtonElement>(
      blockedDialog,
      '[data-action="confirm-success"]',
    );
    expect(blockedConfirm.disabled).toBe(true);
    expect(blockedConfirm.title).toBe(marauderMessage);
    expect(
      required(blockedDialog, '[data-role="scenario-success-message"]').textContent,
    ).toContain(marauderMessage);
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();

    for (const [slot, marauder] of [
      [0, 'ARCLIGHT'],
      [1, 'BLOCKBUSTER'],
      [2, 'CHIMERA'],
    ] as const) {
      const select = required<HTMLSelectElement>(
        element,
        `[data-role="marauder-select"][data-slot="${slot}"]`,
      );
      select.value = marauder;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await vi.waitFor(async () => {
        expect((await repository.get(RUN_ID))?.defeatedMarauders?.length).toBe(slot + 1);
      });
      await waitForRender(select);
    }

    const morlocksMessage =
      'Indica cuántos morlocks se salvaron (1–4) antes de superar el escenario 1.';
    const missingMorlocksDialog = openSuccessDialog(element, 'scenario1');
    const missingMorlocksConfirm = required<HTMLButtonElement>(
      missingMorlocksDialog,
      '[data-action="confirm-success"]',
    );
    expect(missingMorlocksConfirm.disabled).toBe(true);
    expect(missingMorlocksConfirm.title).toBe(morlocksMessage);
    expect(
      required(missingMorlocksDialog, '[data-role="scenario-success-message"]').textContent,
    ).toContain(morlocksMessage);
    cancelSuccessDialog();

    const morlocks = required<HTMLSelectElement>(
      element,
      '[data-role="saved-morlocks"]',
    );
    morlocks.value = '3';
    morlocks.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.savedMorlocks).toBe(3);
    });
    await waitForRender(morlocks);

    const readyDialog = openSuccessDialog(element, 'scenario1');
    expect(
      required(readyDialog, '[data-role="scenario-success-options"]').childNodes,
    ).toHaveLength(0);
    const readyConfirm = required<HTMLButtonElement>(
      readyDialog,
      '[data-action="confirm-success"]',
    );
    expect(readyConfirm.disabled).toBe(false);
    expect(readyConfirm.title).toBe('');
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const successfulRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"]',
    );
    expect(successfulRow.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
    expect(successfulRow.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(required(successfulRow, '[data-action="revert-scenario"]')).toBeTruthy();
    expect(required(successfulRow, '[data-action="reopen-scenario"]')).toBeTruthy();
  });

  it('draws the scenario 2 Marauder and manages a side scheme', async () => {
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
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="marauder-random"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.marauderScenario2).toBeDefined();
    });

    const scenario = required<HTMLSelectElement>(
      element,
      '[data-role="side-scheme-row"][data-key="GATHER_THE_TEAM"] [data-role="side-scheme-scenario"]',
    );
    scenario.value = '2';
    scenario.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.playerSideSchemes?.[0]?.chosenScenario).toBe(2);
    });

    const achieved = required<HTMLInputElement>(
      element,
      '[data-role="side-scheme-row"][data-key="GATHER_THE_TEAM"] [data-role="side-scheme-achieved"]',
    );
    achieved.checked = true;
    achieved.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.playerSideSchemes?.[0]?.isAchieved).toBe(true);
    });
  });

  it('locks unachieved side schemes on a full reversion', async () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.hopeSummersDamageScenario3 = 2;
    run.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 3, isAchieved: false, isLocked: false },
    ];
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario3"]');
    required(row, '[data-action="revert-scenario"]').click();
    expect(deps.confirm).toHaveBeenCalledTimes(1);

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario3.status).toBe('CURRENT');
      expect(stored?.hopeSummersDamageScenario3).toBe(0);
      expect(stored?.playerSideSchemes?.[0]?.isLocked).toBe(true);
      expect(stored?.playerSideSchemes?.[0]?.chosenScenario).toBe(3);
    });
  });

  it('sets LOST on the Expert final defeat and offers no Normal final defeat', async () => {
    for (const difficulty of ['EXPERT', 'NORMAL'] as const) {
      const run = final006(difficulty);
      const repository = new InMemoryRunRepository([run]);
      const { element } = await mountRun(run, repository);
      const fail = element.querySelector<HTMLButtonElement>(
        '[data-action="fail"][data-scenario="scenario5"]',
      );

      if (difficulty === 'NORMAL') {
        expect(fail).toBeNull();
      } else {
        fail?.click();
        await vi.waitFor(async () => {
          const stored = await repository.get(RUN_ID);
          expect(stored?.status).toBe('LOST');
          expect(stored?.endDate).toBe(TODAY);
        });
      }
    }
  });

  it('keeps the previous state and reports a failed Marauder save', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run006();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const select = required<HTMLSelectElement>(
      element,
      '[data-role="marauder-select"][data-slot="0"]',
    );
    select.value = 'ARCLIGHT';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    expect((await repository.get(RUN_ID))?.defeatedMarauders).toBeUndefined();
  });

  it('keeps the previous state and reports a failed save confirmed from the modal', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run006();
    run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    run.savedMorlocks = 3;
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(
      required<HTMLButtonElement>(dialog, '[data-action="confirm-success"]').disabled,
    ).toBe(false);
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

  it('disables 006 controls in a completed run without summaries or inline messages', async () => {
    const run = final006('EXPERT');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    const { element } = await mountRun(run);

    expect(
      (required(element, '[data-role="marauder-select"]') as HTMLSelectElement).disabled,
    ).toBe(true);
    expect(
      (required(element, '[data-role="saved-morlocks"]') as HTMLSelectElement).disabled,
    ).toBe(true);
    expect(
      (required(element, '[data-role="side-scheme-scenario"]') as HTMLSelectElement).disabled,
    ).toBe(true);
    expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).disabled).toBe(true);
    expect(element.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
    expect(element.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
  });
});
