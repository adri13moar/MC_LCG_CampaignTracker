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
const RUN_ID = '005-DEV-TEST';
const NAMES = ['Dientes de Sable', 'Proyecto Despertar', 'Molde Maestro', 'Ataque a la Mansión', 'Magneto'];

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

function run005(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '005',
    players: players(2),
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

function final005(difficulty: Difficulty): CampaignRun {
  return run005({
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
    campaignName: 'Génesis Mutante',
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

function toggleCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.body.replaceChildren();
  removeSuccessDialog();
});

describe('campaign 005 run detail', () => {
  it('enables scenario 1 without roles and blocks the modal confirm until roles are unique', async () => {
    const run = run005();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const succeed = required<HTMLButtonElement>(
      row,
      '[data-action="succeed"][data-scenario="scenario1"]',
    );
    expect(succeed.disabled).toBe(false);
    expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(
      element.querySelector(
        '[data-role="role-upgrade"], [data-role="scenario-defeat"], [data-role="captured-ally"]',
      ),
    ).toBeNull();

    const blockedDialog = openSuccessDialog(element, 'scenario1');
    const blockedMessage =
      'Asigna un rol único a cada jugador antes de superar el escenario 1.';
    const blockedConfirm = required<HTMLButtonElement>(
      blockedDialog,
      '[data-action="confirm-success"]',
    );
    expect(blockedConfirm.disabled).toBe(true);
    expect(blockedConfirm.title).toBe(blockedMessage);
    expect(
      required(blockedDialog, '[data-role="scenario-success-message"]').textContent,
    ).toContain(blockedMessage);
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();

    const first = required<HTMLSelectElement>(
      element,
      '[data-role="role-select"][data-player="1"]',
    );
    first.value = 'BRAWLER';
    first.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].role).toBe('BRAWLER');
    });

    const second = required<HTMLSelectElement>(
      element,
      '[data-role="role-select"][data-player="2"]',
    );
    second.value = 'DEFENDER';
    second.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[1].role).toBe('DEFENDER');
    });
    await vi.waitFor(() => {
      const player2 = required(
        element,
        '[data-role="campaign-005-role"][data-player="2"]',
      );
      expect(required(player2, '[data-field="role-aspects"]').textContent).toBe(
        'Justicia + Protección',
      );
    });

    const reopened = openSuccessDialog(element, 'scenario1');
    const confirm = required<HTMLButtonElement>(
      reopened,
      '[data-action="confirm-success"]',
    );
    expect(confirm.disabled).toBe(false);
    expect(confirm.title).toBe('');
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].role).toBe('BRAWLER');
      expect(stored?.players[1].role).toBe('DEFENDER');
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    await vi.waitFor(() => {
      expect(
        required<HTMLSelectElement>(element, '[data-role="role-select"][data-player="1"]')
          .disabled,
      ).toBe(true);
    });
  });

  it('applies role upgrades inside the modal, persists once on confirm and gates the next scenario', async () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleAspects = ['Aggression', 'Protection'];
    run.players[1].role = 'DEFENDER';
    run.players[1].roleAspects = ['Justice', 'Protection'];
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    expect(row.querySelector('[data-role="role-upgrade"]')).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario1');
    const checkbox = required<HTMLInputElement>(
      dialog,
      '[data-role="role-upgrade"][data-card="176"]',
    );
    expect(checkbox.disabled).toBe(false);
    expect(checkbox.closest('label')?.textContent).toContain('Golpe de gracia');
    toggleCheckbox(checkbox, true);

    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    expect((await repository.get(RUN_ID))?.players[0].roleUpgradesUsed?.[1]).toBeUndefined();
    expect(
      required<HTMLInputElement>(dialog, '[data-role="role-upgrade"][data-card="176"]').checked,
    ).toBe(true);

    confirmSuccessDialog();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.players[0].roleUpgradesUsed?.[1]).toEqual([176]);
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const gated = run005({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    gated.players[0].role = 'BRAWLER';
    const gatedMount = await mountRun(gated);
    const gatedRow = required(
      gatedMount.element,
      '[data-role="scenario-row"][data-scenario="scenario2"]',
    );
    expect(gatedRow.querySelector('[data-role="role-upgrade"]')).toBeNull();
    const gatedDialog = openSuccessDialog(gatedMount.element, 'scenario2');
    expect(
      required<HTMLInputElement>(
        gatedDialog,
        '[data-role="role-upgrade"][data-card="176"]',
      ).disabled,
    ).toBe(true);
    cancelSuccessDialog();
  });

  it('discards modal option edits on Cancelar and Escape without saving', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    const rictor = required<HTMLInputElement>(
      dialog,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    toggleCheckbox(rictor, true);
    expect(
      required<HTMLInputElement>(dialog, '[data-role="captured-ally"][data-ally="RICTOR"]')
        .checked,
    ).toBe(true);
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.capturedAllies?.scenario2CapturedAllies).toBeUndefined();

    cancelSuccessDialog();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);

    const reopened = openSuccessDialog(element, 'scenario2');
    const reopenedRictor = required<HTMLInputElement>(
      reopened,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    expect(reopenedRictor.checked).toBe(false);
    reopened.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('persists Future Past cards and victory display from the section controls', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const futurePast = required<HTMLInputElement>(
      element,
      '[data-role="future-past-card"][data-card="NIMROD"][data-scenario="1"]',
    );
    toggleCheckbox(futurePast, true);
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.futurePastEncounterDeck?.[1]).toEqual(['NIMROD']);
    });

    const victory = required<HTMLInputElement>(
      element,
      '[data-role="victory-flag"][data-field="nimrodInVictoryDisplay"]',
    );
    toggleCheckbox(victory, true);
    await vi.waitFor(async () => {
      expect(
        (await repository.get(RUN_ID))?.futurePastVictoryDisplay?.nimrodInVictoryDisplay,
      ).toBe(true);
    });
  });

  it('records captured allies, the removed-allies note and Jubilee inside the modal and shows read-only summaries', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const secondDialog = openSuccessDialog(element, 'scenario2');
    const rictor = required<HTMLInputElement>(
      secondDialog,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    );
    toggleCheckbox(rictor, true);
    expect(
      (await repository.get(RUN_ID))?.capturedAllies?.scenario2CapturedAllies,
    ).toBeUndefined();
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const secondRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario2"]',
    );
    const secondSummary = required(secondRow, '[data-role="scenario-options-summary"]');
    expect(secondSummary.textContent).toContain('Aliados capturados (Escenario 2): Rictor');
    expect(secondSummary.querySelector('input, select, textarea, button')).toBeNull();
    expect(secondRow.querySelector('[data-role="captured-ally"]')).toBeNull();

    const thirdDialog = openSuccessDialog(element, 'scenario3');
    const note = required<HTMLTextAreaElement>(
      thirdDialog,
      '[data-role="removed-allies-note"]',
    );
    note.value = '  Rictor  ';
    note.dispatchEvent(new Event('change', { bubbles: true }));
    const removed = required<HTMLInputElement>(
      thirdDialog,
      '[data-role="jubilee-removed"][data-scenario="3"]',
    );
    toggleCheckbox(removed, true);
    expect((await repository.get(RUN_ID))?.capturedAllies?.scenario3RemovedAllies).toBeUndefined();
    expect((await repository.get(RUN_ID))?.jubileeState?.scenario3Removed).toBeUndefined();
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario3.status).toBe('SUCCESSFUL');
      expect(stored?.capturedAllies?.scenario3RemovedAllies).toBe('Rictor');
      expect(stored?.jubileeState?.scenario3Removed).toBe(true);
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const thirdRow = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario3"]',
    );
    const thirdSummary = required(thirdRow, '[data-role="scenario-options-summary"]');
    expect(thirdSummary.textContent).toContain(
      'Aliados retirados de la campaña (Escenario 3): Rictor',
    );
    expect(thirdSummary.textContent).toContain(
      'Júbilo retirada de la campaña (Escenario 3): Sí',
    );
    expect(thirdSummary.querySelector('input, select, textarea, button')).toBeNull();
    expect(thirdRow.querySelector('[data-role="removed-allies-note"]')).toBeNull();
    expect(thirdRow.querySelector('[data-role="jubilee-removed"]')).toBeNull();
  });

  it('sets LOST on the Expert final defeat and offers no Normal final defeat', async () => {
    for (const difficulty of ['EXPERT', 'NORMAL'] as const) {
      const run = final005(difficulty);
      const repository = new InMemoryRunRepository([run]);
      const { element } = await mountRun(run, repository);
      const fail = element.querySelector<HTMLButtonElement>('[data-action="fail"][data-scenario="scenario5"]');

      if (difficulty === 'NORMAL') {
        expect(fail).toBeNull();
      } else {
        fail?.click();
        await vi.waitFor(async () => {
          const stored = await repository.get(RUN_ID);
          expect(stored?.scenarios.scenario5.status).toBe('FAILED');
          expect(stored?.status).toBe('LOST');
          expect(stored?.endDate).toBe(TODAY);
        });
        expect(element.querySelector('[data-action="retry-scenario"]')).toBeNull();
      }
    }
  });

  it('keeps the previous state and reports a failed save confirmed from the modal', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[1].role = 'DEFENDER';
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const checkbox = required<HTMLInputElement>(
      dialog,
      '[data-role="role-upgrade"][data-card="176"]',
    );
    toggleCheckbox(checkbox, true);
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(element.dataset.state).toBe('error');
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.players[0].roleUpgradesUsed).toBeUndefined();
  });

  it('renders terminal 005 runs read-only with read-only summaries and no inline option controls', async () => {
    const run = final005('EXPERT');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.players[0].role = 'BRAWLER';
    run.scenarioDefeats = {
      scaredPoliceDefeated: true,
      enemyOfMyEnemyDefeated: true,
      locatePrisonersDefeated: true,
    };
    run.capturedAllies = { scenario2CapturedAllies: ['RICTOR'] };
    run.jubileeState = { scenario3InPlay: true, scenario3Removed: true };
    const { element } = await mountRun(run);

    expect(
      required<HTMLSelectElement>(element, '[data-role="role-select"][data-player="1"]')
        .disabled,
    ).toBe(true);
    expect(
      required<HTMLInputElement>(element, '[data-role="victory-flag"]').disabled,
    ).toBe(true);
    expect(
      required<HTMLTextAreaElement>(element, '[data-role="notes"]').disabled,
    ).toBe(true);
    expect(element.querySelector('[data-role="role-upgrade"]')).toBeNull();
    expect(element.querySelector('[data-role="scenario-defeat"]')).toBeNull();
    expect(element.querySelector('[data-role="captured-ally"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(element.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario2"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Aliados capturados (Escenario 2): Rictor');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });
});
