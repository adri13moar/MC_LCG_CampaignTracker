import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import {
  readReputationCalculator,
  type Campaign004ScenarioFields,
} from '../../campaign-004/domain/run-fields';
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
const RUN_ID = '004-DEV-TEST';
const NAMES = ['Hombre de Arena', 'Veneno', 'Mysterio', 'Los Seis Siniestros', 'Duende Veneno'];
const DEFAULT_ASPECTS = ['LEADERSHIP'] as const;

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: CampaignRun['scenarios'];
};

function players(count: number, difficulty: Difficulty = 'NORMAL'): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...(difficulty === 'EXPERT'
      ? makeValidExpertPlayer({ playerName: `Jugador ${index + 1}` })
      : makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` })),
    aspects: [...DEFAULT_ASPECTS],
  }));
}

function run004(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '004',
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

function final004(difficulty: Difficulty): CampaignRun {
  return run004({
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
    campaignName: 'Motivos Siniestros',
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
  document.body.replaceChildren();
  removeSuccessDialog();
});

function expectNoInlineOptionControls(root: ParentNode): void {
  for (const selector of [
    '[data-role="victory-points"]',
    '[data-role="reputation-condition"]',
    '[data-role="scenario-reputation-total"]',
    '[data-role="community-service"]',
    '[data-action="community-random"]',
    '[data-role="waking-nightmare"]',
    '[data-action="nightmare-increment"]',
    '[data-action="nightmare-decrement"]',
    '[data-role="light-at-end-threat"]',
    '[data-role="last-ones-standing"]',
    '[data-role="villain-select"]',
    '[data-action="add-villain"]',
    '[data-action="remove-villain"]',
    '[data-role="inherited-villains"]',
    '[data-role="final-reputation-score"]',
    '[data-action="clear-final-score"]',
  ]) {
    expect(root.querySelector(selector)).toBeNull();
  }
}

describe('campaign 004 run detail entry and data integrity', () => {
  it('opens the themed run with five source labels without changing stored data', async () => {
    const run = run004({ playerCount: 2, players: players(2) });
    const repository = new InMemoryRunRepository([run]);
    const before = structuredClone(run);
    const { element } = await mountRun(run, repository);

    expect(element.dataset.state).toBe('ready');
    expect(element.dataset.campaign).toBe('004');
    expect(required(element, '[data-field="campaign-name"]').textContent).toBe('Motivos Siniestros');
    expect(required(element, '[data-field="status"]').textContent).toBe('En curso');
    expect(required(element, '[data-field="difficulty"]').textContent).toBe('Normal');
    expect(required(element, '[data-field="player-count"]').textContent).toBe('2');
    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map((field) => field.textContent),
    ).toEqual(NAMES);
    expect(await repository.get(RUN_ID)).toEqual(before);
  });

  it('shows an unsupported state instead of another campaign labels or controls', async () => {
    const run = run004({ campaignId: '009' });
    const { element } = await mountRun(run);

    expect(element.dataset.state).toBe('unsupported');
    expect(required(element, '[data-role="unsupported-state"]').textContent).toContain(
      'Esta campaña todavía no tiene una vista de detalle disponible.',
    );
    expect(element.querySelector('[data-role="scenario-row"]')).toBeNull();
    expect(element.querySelector('[data-role="notes"]')).toBeNull();
    expect(element.querySelector('[data-action="back"]')).toBeNull();
  });

  it('reports missing or extra stored scenario keys without dropping data', async () => {
    const run = run004();
    delete run.scenarios.scenario5;
    run.scenarios.extra = { status: 'PENDING' };
    const repository = new InMemoryRunRepository([run]);
    const before = structuredClone(run);
    const { element } = await mountRun(run, repository);

    expect(element.dataset.state).toBe('inconsistent');
    expect(required(element, '[data-role="inconsistent-state"]')).toBeTruthy();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(await repository.get(RUN_ID)).toEqual(before);
  });
});

describe('campaign 004 results, defeat, retry and lifecycle', () => {
  it('records success and advances to the next scenario', async () => {
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    });
  });

  it('opens the success dialog from the row button and discards edits on Cancelar and Escape', async () => {
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.textContent).toContain('Hombre de Arena');
    expect(dialog.querySelector('[data-action="cancel-success"]')?.textContent).toBe('Cancelar');
    expect(dialog.querySelector('[data-action="confirm-success"]')?.textContent).toBe('Superado');
    expect(dialog.querySelector('[data-role="scenario-success-options"] [data-role="victory-points"]')).not.toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-options"] [data-role="community-service"]')).not.toBeNull();
    expect(dialog.querySelector('[data-role="scenario-success-options"] [data-action="community-random"]')).not.toBeNull();
    expect(dialog.querySelector('[data-action="reset-scenario"]')).toBeNull();
    expect(dialog.querySelector('[data-action="start-scenario"]')).toBeNull();

    const victory = required(dialog, '[data-role="victory-points"][data-scenario="scenario1"]') as HTMLInputElement;
    victory.value = '5';
    victory.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    expect(required(dialog, '[data-role="scenario-reputation-total"]').textContent).toBe('Total de reputación: 5');

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);

    const reopened = openSuccessDialog(element, 'scenario1');
    const condition = required(
      reopened,
      '[data-role="reputation-condition"][data-scenario="scenario1"][data-condition="noMinionsInPlay"]',
    ) as HTMLInputElement;
    condition.checked = true;
    condition.dispatchEvent(new Event('change', { bubbles: true }));
    expect(put).not.toHaveBeenCalled();
    reopened.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('completes the run after the fifth success', async () => {
    const run = final004('NORMAL');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    clickSucceedAndConfirm(element, 'scenario5');
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.status).toBe('COMPLETED');
      expect((await repository.get(RUN_ID))?.endDate).toBe(TODAY);
    });
  });

  it('records the Expert final defeat as LOST and reopens scenario 5', async () => {
    const run = final004('EXPERT');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.status).toBe('LOST'));
    expect((await repository.get(RUN_ID))?.endDate).toBe(TODAY);

    required(element, '[data-action="reopen"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('IN_PROGRESS');
      expect(stored?.scenarios.scenario5.status).toBe('CURRENT');
      expect(stored?.endDate).toBeNull();
    });
    await vi.waitFor(() => {
      expect(element.querySelector('[data-action="succeed"][data-scenario="scenario5"]')).not.toBeNull();
    });
  });

  it('keeps the Normal final defeat retryable and can complete it afterwards', async () => {
    const run = final004('NORMAL');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario5.status).toBe('FAILED');
    });
    expect((await repository.get(RUN_ID))?.status).toBe('IN_PROGRESS');
    expect((await repository.get(RUN_ID))?.endDate).toBeNull();
    expect(element.querySelector('[data-action="succeed"][data-scenario="scenario5"]')).toBeNull();

    required(element, '[data-action="retry-scenario"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario5.status).toBe('CURRENT');
    });
    clickSucceedAndConfirm(element, 'scenario5');
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.status).toBe('COMPLETED'));
  });

  it('offers no defeat for scenarios 1-4 and no result for pending scenarios', async () => {
    const { element } = await mountRun(run004({ campaignDifficulty: 'EXPERT', players: players(1, 'EXPERT') }));

    expect(element.querySelector('[data-action="fail"][data-scenario="scenario1"]')).toBeNull();
    expect(element.querySelector('[data-action="fail"][data-scenario="scenario4"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"][data-scenario="scenario2"]')).toBeNull();
    expect(element.querySelector('[data-action="retry-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="revert"]')).toBeNull();
    expect(element.querySelector('[data-action="reset-scenario"]')).toBeNull();
  });

  it('keeps the previous 004 state and reports a failed result save', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run004();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const victory = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario1"]',
    ) as HTMLInputElement;
    victory.value = '6';
    victory.dispatchEvent(new Event('change', { bubbles: true }));
    expect(await repository.get(RUN_ID)).toEqual(run);
    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
    expect(stored?.scenarios.scenario1.reputationCalculator).toBeUndefined();
    expect(required(element, '[data-action="retry"]')).toBeTruthy();
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)('renders a %s run read-only', async (status) => {
    const run = final004('EXPERT');
    run.status = status;
    run.endDate = TODAY;
    run.players[0].currentHp = 7;
    const { element } = await mountRun(run);

    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(element.querySelector('[data-action="fail"]')).toBeNull();
    expect(element.querySelector('[data-action="retry-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="reset-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="start-scenario"]')).toBeNull();
    expectNoInlineOptionControls(element);
    expect(element.querySelectorAll('[data-role="scenario-options-summary"]')).toHaveLength(4);
    const firstSummary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
    );
    expect(firstSummary.textContent).toContain('Puntos de Victoria: 0');
    expect(firstSummary.textContent).toContain('Condiciones de reputación: Ninguna');
    expect(firstSummary.textContent).toContain('Total de reputación: 0');
    expect(firstSummary.textContent).toContain('Carta de Servicio Comunitario: Sin carta');
    expect(firstSummary.querySelector('input, select, textarea, button')).toBeNull();
    const thirdSummary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario3"] [data-role="scenario-options-summary"]',
    );
    expect(thirdSummary.textContent).toContain('Pesadilla despierta: 0');
    expect(thirdSummary.querySelector('input, select, textarea, button')).toBeNull();
    const fourthSummary = required(
      element,
      '[data-role="scenario-row"][data-scenario="scenario4"] [data-role="scenario-options-summary"]',
    );
    expect(fourthSummary.textContent).toContain('Últimos en pie: —');
    expect(fourthSummary.querySelector('input, select, textarea, button')).toBeNull();
    expect(
      element.querySelector(
        '[data-role="scenario-row"][data-scenario="scenario5"] [data-role="scenario-options-summary"]',
      ),
    ).toBeNull();
    const currentHp = required(element, '[data-role="current-hp"]');
    expect(currentHp.tagName).not.toBe('INPUT');
    expect(currentHp.textContent).toBe('HP actual: 7');
    expect(element.querySelector('input[data-role="current-hp"]')).toBeNull();
    expect(element.querySelector('[data-role="player-card"] input[type="number"]')).toBeNull();
    expect(
      (required(element, '[data-role="aspect"][data-player="1"]') as HTMLSelectElement).disabled,
    ).toBe(true);
    expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).disabled).toBe(true);
    expect(required(element, '[data-action="reopen"]')).toBeTruthy();
  });

  it('abandons an active 004 run and reopens its first non-successful scenario', async () => {
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    required(element, '[data-action="abandon"]').click();
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.status).toBe('ABANDONED'));
    expect(deps.confirm).toHaveBeenCalled();
    await vi.waitFor(() => expect(element.querySelector('[data-action="reopen"]')).not.toBeNull());

    required(element, '[data-action="reopen"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.status).toBe('IN_PROGRESS');
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    });
  });
});

describe('campaign 004 players, labels, notes and synchronization', () => {
  it.each([1, 2, 3, 4])('captures and initializes clamped Expert HP for %i player(s)', async (count) => {
    const run = run004({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: count,
      players: players(count, 'EXPERT'),
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);
    expect(element.querySelectorAll('[data-role="current-hp"]')).toHaveLength(count);
    expect(element.querySelectorAll('[data-field="base-hp"]')).toHaveLength(count);

    const dialog = openSuccessDialog(element, 'scenario1');
    const values = [-5, 7, 99, 4];
    const expected = [0, 7, 10, 4];
    for (let number = 1; number <= count; number += 1) {
      const input = required(
        dialog,
        `[data-role="ending-hp-input"][data-player="${number}"]`,
      ) as HTMLInputElement;
      expect(input.value).toBe('10');
      input.value = String(values[number - 1]);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    expect(await repository.get(RUN_ID)).toEqual(run);

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    });
    const stored = await repository.get(RUN_ID);
    const expectedEndingHp = Object.fromEntries(
      Array.from({ length: count }, (_, index) => [index + 1, expected[index]]),
    );
    expect(stored?.scenarios.scenario1.endingHp).toEqual(expectedEndingHp);
    expect(stored?.players.map((player) => player.currentHp)).toEqual(expected.slice(0, count));
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
  });

  it('runs campaign 004 post-success reputation behavior with modal-edited Expert HP', async () => {
    const run = run004({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: players(1, 'EXPERT'),
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const hp = required(
      dialog,
      '[data-role="ending-hp-input"][data-player="1"]',
    ) as HTMLInputElement;
    hp.value = '7';
    hp.dispatchEvent(new Event('input', { bubbles: true }));
    hp.dispatchEvent(new Event('change', { bubbles: true }));
    const victory = required(
      dialog,
      '[data-role="victory-points"][data-scenario="scenario1"]',
    ) as HTMLInputElement;
    victory.value = '7';
    victory.dispatchEvent(new Event('change', { bubbles: true }));
    confirmSuccessDialog();

    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario1.endingHp).toEqual({ 1: 7 });
    const scenario1 = stored?.scenarios.scenario1 as Campaign004ScenarioFields | undefined;
    expect(readReputationCalculator(scenario1 ?? {}).victoryPoints).toBe(7);
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    expect(stored?.players[0].currentHp).toBe(7);
    await vi.waitFor(() =>
      expect(required(element, '[data-role="reputation-track"]').dataset.value).toBe('7'),
    );
    expect(required(document.body, '[data-role="milestone-dialog"]').textContent).toContain('Nivel 5');
  });

  it('hides HP in Normal and keeps currentHp and endingHp absent', async () => {
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);
    expect(element.querySelector('[data-role="current-hp"]')).toBeNull();

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    });
    const stored = await repository.get(RUN_ID);
    expect(stored?.players[0].currentHp).toBeNull();
    expect(stored?.scenarios.scenario1.endingHp).toBeUndefined();
    expect(element.querySelector('[data-role="ending-hp"]')).toBeNull();
    expect(element.querySelector('[data-role="ending-hp-chip"]')).toBeNull();
  });

  it('rejects fractional or missing Expert HP without replacing the stored value', async () => {
    const run = run004({ campaignDifficulty: 'EXPERT', players: players(1, 'EXPERT') });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const input = required(
      dialog,
      '[data-role="ending-hp-input"][data-player="1"]',
    ) as HTMLInputElement;
    expect(input.value).toBe('10');

    input.value = '1.5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    confirmSuccessDialog();

    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBe(dialog);
    expect(dialog.open).toBe(true);
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');
    expect(await repository.get(RUN_ID)).toEqual(run);

    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    confirmSuccessDialog();

    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBe(dialog);
    expect(dialog.open).toBe(true);
    expect(
      required(dialog, '[data-role="scenario-success-message"] [data-role="success-blocked"]').textContent,
    ).toBe('Los puntos de vida no son válidos.');
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('uses the shared status and aspect labels and persists aspect changes', async () => {
    const run = run004();
    run.scenarios.scenario2.status = 'FAILED';
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      required(element, '[data-scenario="scenario1"] [data-field="scenario-status"]').textContent,
    ).toBe('Actual');
    expect(
      required(element, '[data-scenario="scenario2"] [data-field="scenario-status"]').textContent,
    ).toBe('Fallido');
    const aspect = required(
      element,
      '[data-role="aspect"][data-player="1"]',
    ) as HTMLSelectElement;
    expect(aspect.value).toBe('LEADERSHIP');
    expect(Array.from(aspect.options).map((option) => option.value)).toEqual([
      'LEADERSHIP',
      'JUSTICE',
      'PROTECTION',
      'AGGRESSION',
      'POOL',
    ]);
    expect(Array.from(aspect.options).map((option) => option.textContent)).toEqual([
      'Liderazgo',
      'Justicia',
      'Protección',
      'Agresividad',
      'Masacrismo',
    ]);

    aspect.value = 'AGGRESSION';
    aspect.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.players[0].aspects).toEqual(['AGGRESSION']);
      expect(stored?.players[0].heroeId).toBe(run.players[0].heroeId);
      expect(stored?.playerCount).toBe(1);
      expect(stored?.campaignDifficulty).toBe('NORMAL');
    });
  });

  it('persists 2000-character notes, rejects longer notes and preserves immutable run data', async () => {
    const run = run004({ notes: 'Anterior' });
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);
    const notes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    expect(notes.maxLength).toBe(2000);

    notes.value = 'x'.repeat(2000);
    notes.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => expect((await repository.get(RUN_ID))?.notes).toHaveLength(2000));

    const currentNotes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    currentNotes.value = 'x'.repeat(2001);
    currentNotes.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(deps.notify).toHaveBeenCalledWith(
      'Las notas no pueden superar los 2000 caracteres.',
    ));
    const stored = await repository.get(RUN_ID);
    expect(stored?.notes).toBe('x'.repeat(2000));
    expect(stored?.campaignDifficulty).toBe('NORMAL');
    expect(stored?.playerCount).toBe(1);
    expect(stored?.players[0].heroeId).toBe('SMPP');
  });

  it('reloads a 004 run after tab synchronization', async () => {
    const tabSync = createTabSync();
    const run = run004();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository, { tabSync });
    const changed = structuredClone(run);
    changed.notes = 'Cambiado en otra pestaña';
    await repository.put(changed);

    tabSync.listener();
    await vi.waitFor(() => {
      expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).value).toBe(
        'Cambiado en otra pestaña',
      );
    });
  });
});
