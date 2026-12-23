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
  clickSucceedAndConfirm,
  confirmSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-12-09';
const RUN_ID = '003-DEV-TEST';
const NAMES = ['Fauces Negras', 'Defender la Torre', 'Thanos', 'Hela', 'Loki'];
const DEFAULT_ASPECTS = ['LEADERSHIP'] as const;

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: CampaignRun['scenarios'];
};

function players(count: number, difficulty: Difficulty = 'NORMAL'): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...(difficulty === 'EXPERT'
      ? makeValidExpertPlayer({ playerName: `Jugador ${index + 1}`, currentHp: 10 })
      : makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` })),
    aspects: [...DEFAULT_ASPECTS],
  }));
}

function run003(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '003',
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

function final003(difficulty: Difficulty): CampaignRun {
  return run003({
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
    campaignName: 'La Sombra del Titán Loco',
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function requiredInput(root: ParentNode, selector: string): HTMLInputElement {
  return required(root, selector) as HTMLInputElement;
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

describe('campaign 003 run detail', () => {
  it('renders no inline flag controls and opens the success dialog from the row button', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    expect(element.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
    expect(element.textContent).not.toContain('Cosmo añadido a la reserva');
    expect(await repository.get(RUN_ID)).toEqual(run);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
  });

  it('opens the success dialog with the current scenario flags and discards draft edits on Cancelar', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.querySelector('[data-role="campaign-003-flags"]')).not.toBeNull();
    expect(dialog.querySelectorAll('[data-role="campaign-003-flag"]')).toHaveLength(2);
    expect(dialog.textContent).toContain('Cosmo añadido a la reserva');
    expect(dialog.textContent).toContain('Violación de seguridad añadida a la reserva');

    const cosmo = requiredInput(
      dialog,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(cosmo.checked).toBe(false);
    toggleCheckbox(cosmo, true);

    expect(put).not.toHaveBeenCalled();
    const refreshedCosmo = requiredInput(
      dialog,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(refreshedCosmo.checked).toBe(true);

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);

    const reopened = openSuccessDialog(element, 'scenario1');
    const reopenedCosmo = requiredInput(
      reopened,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(reopenedCosmo.checked).toBe(false);
    cancelSuccessDialog();
  });

  it('saves the chosen flags and the success result together and shows a read-only summary', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const cosmo = requiredInput(
      dialog,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    toggleCheckbox(cosmo, true);
    expect(put).not.toHaveBeenCalled();

    confirmSuccessDialog();
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );

    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(stored?.scenarios.scenario1.hasSecurityBreachBeenAdded).toBeUndefined();
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Registro de campaña: ');
    expect(summary.textContent).toContain('Cosmo añadido a la reserva');
    expect(summary.textContent).not.toContain('Violación de seguridad añadida a la reserva');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();

    expect(element.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    const nextRow = required(element, '[data-role="scenario-row"][data-scenario="scenario2"]');
    expect(nextRow.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
  });

  it('shows the empty campaign log message for a successful scenario without checked flags', async () => {
    const completed = run003({
      status: 'COMPLETED',
      endDate: TODAY,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL' },
      },
    });
    const repository = new InMemoryRunRepository([completed]);
    const { element } = await mountRun(completed, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Sin registros de campaña.');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders no flag controls in the Scenario 5 modal and no summary on its successful row', async () => {
    const finalRun = final003('NORMAL');
    const repository = new InMemoryRunRepository([finalRun]);
    const { element } = await mountRun(finalRun, repository);

    const dialog = openSuccessDialog(element, 'scenario5');
    const fieldset5 = required(dialog, '[data-role="campaign-003-flags"]');
    expect(fieldset5.querySelector('legend')?.textContent).toBe('Registro de campaña');
    expect(fieldset5.querySelector('p[data-role="scenario-instruction"]')).toBeNull();
    expect(dialog.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
    expect(dialog.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    cancelSuccessDialog();

    const completed = final003('NORMAL');
    completed.status = 'COMPLETED';
    completed.endDate = TODAY;
    completed.scenarios.scenario5 = { status: 'SUCCESSFUL' };
    const completedMount = await mountRun(completed, new InMemoryRunRepository([completed]));
    const row5 = required(
      completedMount.element,
      '[data-role="scenario-row"][data-scenario="scenario5"]',
    );
    expect(row5.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
  });

  it('shows the unsupported state for a campaign without definitions', async () => {
    const { element } = await mountRun(run003({ campaignId: '009' }));

    expect(element.dataset.state).toBe('unsupported');
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    expect(element.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
  });

  it('shows the inconsistent state for a missing or unknown scenario key', async () => {
    const mutations = [
      (run: CampaignRun) => {
        delete run.scenarios.scenario5;
      },
      (run: CampaignRun) => {
        run.scenarios.scenario6 = { status: 'PENDING' };
      },
    ];

    for (const mutate of mutations) {
      const run = run003();
      mutate(run);
      const { element } = await mountRun(run);

      expect(element.dataset.state).toBe('inconsistent');
      expect(element.textContent).toContain(
        'Los escenarios guardados no coinciden con la definición de la campaña.',
      );
      expect(element.querySelector('[data-action="back"]')).toBeNull();
      expect(element.querySelector('[data-role="notes"]')).toBeNull();
      expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    }
  });

  it('keeps the previous state and reports a failed save confirmed from the modal', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run003();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const cosmo = requiredInput(
      dialog,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    toggleCheckbox(cosmo, true);
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(element.dataset.state).toBe('error');
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBeUndefined();
  });

  it('reloads an external flag change after tab synchronization', async () => {
    const tabSync = createTabSync();
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository, { tabSync });

    const changed = structuredClone(run);
    changed.scenarios.scenario1 = { status: 'SUCCESSFUL', hasCosmoBeenAdded: true };
    changed.scenarios.scenario2 = { status: 'CURRENT' };
    await repository.put(changed);
    tabSync.listener();

    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
      const summary = required(row, '[data-role="scenario-options-summary"]');
      expect(summary.textContent).toContain('Cosmo añadido a la reserva');
    });
    expect(element.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
  });

  it('advances and completes the campaign', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario2.status).toBe('CURRENT');
    });

    const final = final003('NORMAL');
    const finalRepository = new InMemoryRunRepository([final]);
    const finalMount = await mountRun(final, finalRepository);
    clickSucceedAndConfirm(finalMount.element, 'scenario5');
    await vi.waitFor(async () => {
      const stored = await finalRepository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.endDate).toBe(TODAY);
    });
  });

  it('keeps both final defeats retryable and never sets LOST', async () => {
    for (const difficulty of ['NORMAL', 'EXPERT'] as const) {
      const run = final003(difficulty);
      const repository = new InMemoryRunRepository([run]);
      const { element } = await mountRun(run, repository);

      required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
      await vi.waitFor(async () => {
        const stored = await repository.get(RUN_ID);
        expect(stored?.scenarios.scenario5.status).toBe('FAILED');
        expect(stored?.status).toBe('IN_PROGRESS');
        expect(stored?.endDate).toBeNull();
      });

      await vi.waitFor(() => expect(element.querySelector('[data-action="retry-scenario"]')).not.toBeNull());
      required(element, '[data-action="retry-scenario"]').click();
      await vi.waitFor(async () => {
        expect((await repository.get(RUN_ID))?.scenarios.scenario5.status).toBe('CURRENT');
      });
    }
  });

  it('reverts a scenario with its flags reset and removes its summary after confirmation', async () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true },
        scenario3: { status: 'CURRENT' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Cosmo añadido a la reserva');
    expect(summary.textContent).not.toContain('Violación de seguridad añadida a la reserva');

    required(row, '[data-action="revert-scenario"]').click();

    expect(deps.confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
      expect(stored?.scenarios.scenario2.status).toBe('PENDING');
      expect(stored?.scenarios.scenario2.hasShawarmaBeenAdded).toBe(false);
    });
    await vi.waitFor(() => {
      expect(element.querySelector('[data-role="scenario-options-summary"]')).toBeNull();
    });
  });

  it('reopens the last successful scenario preserving stored flags and pre-fills the modal', async () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    required(row, '[data-action="reopen-scenario"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
      expect(stored?.scenarios.scenario2.status).toBe('PENDING');
    });
    await vi.waitFor(() =>
      expect(
        element.querySelector('[data-action="succeed"][data-scenario="scenario1"]'),
      ).not.toBeNull(),
    );

    const dialog = openSuccessDialog(element, 'scenario1');
    const cosmo = requiredInput(
      dialog,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    );
    expect(cosmo.checked).toBe(true);
    cancelSuccessDialog();
  });

  it('renders terminal runs read-only with read-only flag summaries and editable notes', async () => {
    const run = final003('NORMAL');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.scenarios.scenario1.hasCosmoBeenAdded = true;
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="campaign-003-flag"]')).toBeNull();
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const summary = required(row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Cosmo añadido a la reserva');
    expect(summary.textContent).not.toContain('Violación de seguridad añadida a la reserva');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();

    const notes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    expect(notes.disabled).toBe(false);

    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="reopen-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(required(element, '[data-action="reopen"]')).toBeTruthy();

    const aspect = required(
      element,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(aspect.disabled).toBe(true);
    expect(element.querySelector('[data-action="complete-campaign"]')).toBeNull();
    expect(element.querySelector('[data-action="lose-campaign"]')).toBeNull();

    notes.value = 'Nota final de la campaña';
    notes.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.endDate).toBe(TODAY);
      expect(stored?.notes).toBe('Nota final de la campaña');
    });
  });

  it('captures ending HP on Expert success confirmed through the modal', async () => {
    const run = run003({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: players(1, 'EXPERT'),
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.endingHp).toEqual({ 1: 10 });
    });
    const row = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"]',
    );
    expect(row.textContent).not.toContain('HP al final:');
    const endingHp = required(row, '[data-role="ending-hp"]');
    expect(endingHp.dataset.field).toBe('ending-hp');
    expect(endingHp.getAttribute('aria-label')).toBe('HP al final');
    const chip = required(
      endingHp,
      '[data-role="ending-hp-chip"][data-player="1"]',
    );
    expect(chip.textContent).toBe('Spider-Man: 10');
    expect(chip.dataset.value).toBe('LEADERSHIP');
    expect(chip.hasAttribute('data-split')).toBe(false);
  });

  it('renders carried HP as read-only non-input text in a completed Expert run', async () => {
    const run = final003('EXPERT');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.players[0].currentHp = 7;
    const { element } = await mountRun(run);

    const hp = required(element, '[data-role="current-hp"]');
    expect(hp.tagName).not.toBe('INPUT');
    expect(hp.textContent).toBe('HP actual: 7');
    expect(hp.hasAttribute('disabled')).toBe(false);
    expect(element.querySelector('input[data-role="current-hp"]')).toBeNull();
    expect(element.querySelector('[data-role="player-card"] input[type="number"]')).toBeNull();
    expect(element.querySelector('[data-action="complete-campaign"]')).toBeNull();
    expect(element.querySelector('[data-action="lose-campaign"]')).toBeNull();
  });

  it('renders an empty player-card body for each player in campaign 003', async () => {
    const { element } = await mountRun(run003());

    const frame = required(element, '[data-role="player-cards"]');
    expect(frame.dataset.players).toBe('2');
    const cards = Array.from(frame.children) as HTMLElement[];
    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.dataset.role)).toEqual(['player-card', 'player-card']);
    expect(cards.map((card) => card.dataset.player)).toEqual(['1', '2']);

    for (const card of cards) {
      expect(card.children).toHaveLength(2);
      const header = card.children[0] as HTMLElement;
      const body = card.children[1] as HTMLElement;
      expect(header.dataset.role).toBe('player-card-header');
      expect(body.dataset.role).toBe('player-card-body');
      expect(body.children).toHaveLength(0);
      expect(body.childNodes).toHaveLength(0);
      expect(required(header, '[data-field="hero-name"]')).toBeTruthy();
    }
  });
});
