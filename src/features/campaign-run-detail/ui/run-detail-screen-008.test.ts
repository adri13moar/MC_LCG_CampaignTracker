import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';
import {
  cancelSuccessDialog,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-12-09';
const RUN_ID = '008-DEV-TEST';
const NAMES = ['Viuda Negra', 'Batroc', 'M.O.D.O.K.', 'Thunderbolts', 'Barón Zemo'];
const MISSING_ADAPTOID_MESSAGE =
  'Faltan campos requeridos para completar el escenario: Mejoras de Adaptoide.';
const MISSING_THUNDERBOLTS_MESSAGE =
  'Faltan campos requeridos para completar el escenario: Thunderbolts supervivientes.';
const MISSING_MOLE_MESSAGE =
  'Debe marcar si acertó el topo (¿Acertó? sí/no) antes de completar el Escenario 5.';
const GUESS_CONFIRMATION =
  'Ha marcado que acertó el topo, pero aún hay más de una sospecha posible. ¿Confirma que acertó?';

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & { scenarios?: CampaignRun['scenarios'] };

function players(count: number, difficulty: Difficulty = 'NORMAL'): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...(difficulty === 'EXPERT'
      ? makeValidExpertPlayer({ playerName: `Jugador ${index + 1}`, currentHp: 10 })
      : makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` })),
  }));
}

function run008(overrides: RunOverrides = {}): CampaignRun {
  const run = makeValidRun({
    runId: RUN_ID,
    campaignId: '008',
    players: players(1),
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING', guessedMole: null },
    },
    ...overrides,
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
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

function createDeps(run: CampaignRun | undefined, repository: RunRepository = new InMemoryRunRepository(run === undefined ? [] : [run]), overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {}): RunDetailDeps {
  return {
    runId: RUN_ID,
    repository,
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Agentes de S.H.I.E.L.D.',
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function changeInput(input: HTMLInputElement, value: boolean | string): void {
  if (typeof value === 'boolean') {
    input.checked = value;
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function changeSelect(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

async function mountRun(run: CampaignRun | undefined, repository?: RunRepository, overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {}) {
  const deps = createDeps(run, repository, overrides);
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { deps, element: screen.element, screen };
}

afterEach(() => {
  removeSuccessDialog();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('campaign 008 run detail', () => {
  it('renders the labels, evidence section, grids and does not mutate the run', async () => {
    const run = run008();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map((field) => field.textContent)).toEqual(NAMES);
    expect(element.querySelector('[data-role="campaign-008-section"]')).not.toBeNull();
    expect(element.querySelector('[data-action="reveal-evidence"]')).not.toBeNull();
    expect(element.querySelectorAll('[data-role="deduction-grid"]')).toHaveLength(3);
    const firstRow = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    expect(firstRow.querySelector('input, select, textarea')).toBeNull();
    expect(firstRow.querySelector('[data-role="total-threat"]')).toBeNull();
    expect(firstRow.querySelector('[data-role="success-blocked"]')).toBeNull();
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('persists an evidence reveal and a negative accusation', async () => {
    const run = run008();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="reveal-evidence"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.revealedEvidenceScenarios1To4?.[1]).toBeDefined();
    });

    const allSuccessful = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT', guessedMole: null },
    } });
    const secondRepository = new InMemoryRunRepository([allSuccessful]);
    const second = await mountRun(allSuccessful, secondRepository);
    const dialog = openSuccessDialog(second.element, 'scenario5');
    const guessed = required<HTMLSelectElement>(dialog, '[data-role="guessed-mole"]');
    changeSelect(guessed, 'false');
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await secondRepository.get(RUN_ID);
      expect(stored?.moleRevealed).toBe(true);
      expect(stored?.scenarios.scenario5.guessedMole).toBe(false);
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
  });

  it('blocks scenarios 3, 4 and 5 until their required fields are set', async () => {
    const scenario3Run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'CURRENT', adaptoidUpgrades: { flightUpgrade: false, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
      scenario4: { status: 'PENDING' }, scenario5: { status: 'PENDING', guessedMole: null },
    } });
    const thirdRepository = new InMemoryRunRepository([scenario3Run]);
    const thirdPut = vi.spyOn(thirdRepository, 'put');
    const third = await mountRun(scenario3Run, thirdRepository);
    const succeed3 = required<HTMLButtonElement>(third.element, '[data-action="succeed"][data-scenario="scenario3"]');
    expect(succeed3.disabled).toBe(false);
    const thirdDialog = openSuccessDialog(third.element, 'scenario3');
    expect(thirdDialog.open).toBe(true);
    const thirdConfirm = required<HTMLButtonElement>(thirdDialog, '[data-action="confirm-success"]');
    expect(thirdConfirm.disabled).toBe(false);
    confirmSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(
      required(thirdDialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe(MISSING_ADAPTOID_MESSAGE);
    expect(thirdPut).not.toHaveBeenCalled();
    expect((await thirdRepository.get(RUN_ID))?.scenarios.scenario3.status).toBe('CURRENT');
    const flight = required<HTMLInputElement>(
      thirdDialog,
      '[data-role="adaptoid-upgrade"][data-field="flightUpgrade"]',
    );
    expect(flight.checked).toBe(false);
    changeInput(flight, true);
    const refreshedFlight = required<HTMLInputElement>(
      thirdDialog,
      '[data-role="adaptoid-upgrade"][data-field="flightUpgrade"]',
    );
    expect(refreshedFlight.checked).toBe(true);
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await thirdRepository.get(RUN_ID);
      expect(stored?.scenarios.scenario3.status).toBe('SUCCESSFUL');
      expect(
        (stored?.scenarios.scenario3.adaptoidUpgrades as { flightUpgrade?: boolean } | undefined)
          ?.flightUpgrade,
      ).toBe(true);
      expect(stored?.scenarios.scenario4.status).toBe('CURRENT');
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const row3 = required(third.element, '[data-role="scenario-row"][data-scenario="scenario3"]');
    const summary3 = required(row3, '[data-role="scenario-options-summary"]');
    expect(summary3.textContent).toContain('Mejora de vuelo');
    expect(row3.querySelector('input, select, textarea')).toBeNull();

    const scenario4Run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING', guessedMole: null },
    } });
    const fourthRepository = new InMemoryRunRepository([scenario4Run]);
    const fourthPut = vi.spyOn(fourthRepository, 'put');
    const fourth = await mountRun(scenario4Run, fourthRepository);
    const succeed4 = required<HTMLButtonElement>(fourth.element, '[data-action="succeed"][data-scenario="scenario4"]');
    expect(succeed4.disabled).toBe(false);
    const fourthDialog = openSuccessDialog(fourth.element, 'scenario4');
    expect(fourthDialog.open).toBe(true);
    const fourthConfirm = required<HTMLButtonElement>(fourthDialog, '[data-action="confirm-success"]');
    expect(fourthConfirm.disabled).toBe(false);
    confirmSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(
      required(fourthDialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe(MISSING_THUNDERBOLTS_MESSAGE);
    expect(fourthPut).not.toHaveBeenCalled();
    expect((await fourthRepository.get(RUN_ID))?.scenarios.scenario4.status).toBe('CURRENT');
    const none = required<HTMLInputElement>(
      fourthDialog,
      '[data-role="no-surviving-thunderbolts"]',
    );
    expect(none.checked).toBe(false);
    changeInput(none, true);
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await fourthRepository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.survivingThunderbolts).toEqual([]);
      expect(stored?.scenarios.scenario5?.status).toBe('CURRENT');
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const row4 = required(fourth.element, '[data-role="scenario-row"][data-scenario="scenario4"]');
    const summary4 = required(row4, '[data-role="scenario-options-summary"]');
    expect(summary4.textContent).toContain('Thunderbolts supervivientes: Ninguno sobrevivió');
    expect(row4.querySelector('input, select, textarea')).toBeNull();

    const scenario5Run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT', guessedMole: null, neededExtraAttempts: false },
    } });
    const fifthRepository = new InMemoryRunRepository([scenario5Run]);
    const fifthPut = vi.spyOn(fifthRepository, 'put');
    const fifth = await mountRun(scenario5Run, fifthRepository);
    const succeed5 = required<HTMLButtonElement>(fifth.element, '[data-action="succeed"][data-scenario="scenario5"]');
    expect(succeed5.disabled).toBe(false);
    const fifthDialog = openSuccessDialog(fifth.element, 'scenario5');
    expect(fifthDialog.open).toBe(true);
    const fifthConfirm = required<HTMLButtonElement>(fifthDialog, '[data-action="confirm-success"]');
    expect(fifthConfirm.disabled).toBe(false);
    confirmSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).not.toBeNull();
    expect(
      required(fifthDialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe(MISSING_MOLE_MESSAGE);
    expect(fifthPut).not.toHaveBeenCalled();
    expect((await fifthRepository.get(RUN_ID))?.scenarios.scenario5.status).toBe('CURRENT');
    const guessed = required<HTMLSelectElement>(fifthDialog, '[data-role="guessed-mole"]');
    changeSelect(guessed, 'true');
    expect(fifth.deps.confirm).toHaveBeenCalledWith(GUESS_CONFIRMATION);
    const extra = required<HTMLInputElement>(
      fifthDialog,
      '[data-role="needed-extra-attempts"]',
    );
    changeInput(extra, true);
    expect(required<HTMLSelectElement>(fifthDialog, '[data-role="guessed-mole"]').value).toBe('true');
    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await fifthRepository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.scenarios.scenario5.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario5.guessedMole).toBe(true);
      expect(stored?.scenarios.scenario5.neededExtraAttempts).toBe(true);
    });
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const row5 = required(fifth.element, '[data-role="scenario-row"][data-scenario="scenario5"]');
    const summary5 = required(row5, '[data-role="scenario-options-summary"]');
    expect(summary5.textContent).toContain('¿Acertó el topo?: Sí');
    expect(summary5.textContent).toContain('¿Se necesitó más de un intento?: Sí');
    expect(row5.querySelector('input, select, textarea')).toBeNull();
  });

  it('opens the modal for a current scenario and discards draft edits on Cancelar and Escape', async () => {
    const run = run008();
    const repository = new InMemoryRunRepository([run]);
    const putSpy = vi.spyOn(repository, 'put');
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.open).toBe(true);
    const input = required<HTMLInputElement>(dialog, '[data-role="total-threat"]');
    expect(input.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
      'Total de amenazas en juego',
    );
    expect(input.value).toBe('0');
    changeInput(input, '5');
    expect(putSpy).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);
    expect(required<HTMLInputElement>(dialog, '[data-role="total-threat"]').value).toBe('5');

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);

    const reopened = openSuccessDialog(element, 'scenario1');
    expect(required<HTMLInputElement>(reopened, '[data-role="total-threat"]').value).toBe('0');
    changeInput(required<HTMLInputElement>(reopened, '[data-role="total-threat"]'), '7');
    reopened.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('saves modal options with the scenario result and renders a read-only summary', async () => {
    const run = run008();
    const repository = new InMemoryRunRepository([run]);
    const putSpy = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const input = required<HTMLInputElement>(dialog, '[data-role="total-threat"]');
    changeInput(input, '4');
    expect(putSpy).not.toHaveBeenCalled();
    confirmSuccessDialog();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.totalThreat).toBe(4);
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    });
    expect(putSpy).toHaveBeenCalledTimes(1);
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Total de amenazas en juego: 4');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    expect(element.querySelector('[data-role="total-threat"]')).toBeNull();
    expect(row.querySelector('input, select, textarea')).toBeNull();
    expect(row.querySelector('[data-action="reopen-scenario"]')).not.toBeNull();
    expect(row.querySelector('[data-action="revert-scenario"]')).not.toBeNull();
  });

  it('renders terminal runs with read-only summaries and no inline controls or reversion actions', async () => {
    const run = run008({
      status: 'COMPLETED',
      endDate: TODAY,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
        scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
        scenario3: {
          status: 'SUCCESSFUL',
          adaptoidUpgrades: {
            flightUpgrade: true,
            sarahGarzaUpgrade: false,
            psionicUpgrade: true,
            strengthUpgrade: false,
          },
        },
        scenario4: {
          status: 'SUCCESSFUL',
          survivingThunderbolts: ['MOONSTONE', 'BLACK_WIDOW'],
        },
        scenario5: {
          status: 'SUCCESSFUL',
          guessedMole: false,
          neededExtraAttempts: true,
          assignedEvidence: ['EVD-005', 'EVD-006'],
        },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const expectedSummaries: Record<string, string[]> = {
      scenario1: ['Total de amenazas en juego: 3'],
      scenario2: ['Cautivos rescatados: 2'],
      scenario3: ['Mejoras de Adaptoide: Mejora de vuelo, Mejora de psiónica'],
      scenario4: ['Thunderbolts supervivientes: Piedra lunar, Viuda Negra'],
      scenario5: [
        '¿Acertó el topo?: No',
        '¿Se necesitó más de un intento?: Sí',
        'Evidencias del escenario 5: Chantaje, Ideología',
      ],
    };

    for (const [key, expected] of Object.entries(expectedSummaries)) {
      const row = required(element, `[data-role="scenario-row"][data-scenario="${key}"]`);
      const summary = required(row, '[data-role="scenario-options-summary"]');
      for (const text of expected) expect(summary.textContent).toContain(text);
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
      expect(row.querySelector('input, select, textarea')).toBeNull();
      expect(row.querySelector('[data-role="success-blocked"]')).toBeNull();
      expect(row.querySelector('[data-action="succeed"]')).toBeNull();
      expect(row.querySelector('[data-action="reopen-scenario"]')).toBeNull();
      expect(row.querySelector('[data-action="revert-scenario"]')).toBeNull();
    }
  });

  it('keeps the previous state and reports a failed save confirmed from the modal', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run008();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const input = required<HTMLInputElement>(dialog, '[data-role="total-threat"]');
    changeInput(input, '5');
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(element.dataset.state).toBe('error');
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('sets LOST on the Expert final defeat and disables terminal controls', async () => {
    const expert = run008({
      campaignDifficulty: 'EXPERT', scenarioDifficulty: 'EXPERT', players: players(1, 'EXPERT'),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    const repository = new InMemoryRunRepository([expert]);
    const { element } = await mountRun(expert, repository);
    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('LOST');
      expect(stored?.endDate).toBe(TODAY);
    });
    expect(
      (required(element, '[data-action="reveal-evidence"]') as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('keeps the Normal final defeat retryable', async () => {
    const normal = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'CURRENT', guessedMole: true },
      },
    });
    const repository = new InMemoryRunRepository([normal]);
    const { element } = await mountRun(normal, repository);

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('IN_PROGRESS');
      expect(stored?.endDate).toBeNull();
      expect(stored?.scenarios.scenario5.status).toBe('FAILED');
    });

    required(element, '[data-action="retry-scenario"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario5.status).toBe('CURRENT');
    });
  });
});
