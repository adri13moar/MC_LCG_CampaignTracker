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
const RUN_ID = '002-DEV-TEST';
const NAMES = ['Hermandad de los Badoon', 'Infiltrados en el museo', 'Huida del museo', 'Nébula', 'Ronan el Acusador'];

const INLINE_SCENARIO_OPTION_SELECTOR =
  '[data-role="earned-units"], [data-role="headhunter-defeated"], [data-role="evasion-counters"], [data-role="eliminated-players"], [data-role="eliminated-player"]';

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

function run002(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignId: '002',
    players: players(2),
    scenarios: {
      scenario1: { status: 'CURRENT', earnedUnits: 0 },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function withEarnedUnits(): CampaignRun {
  return run002({
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
      scenario2: { status: 'CURRENT', earnedUnits: 0 },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function final002(difficulty: Difficulty): CampaignRun {
  return run002({
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: players(1, difficulty),
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 1 },
      scenario2: { status: 'SUCCESSFUL', earnedUnits: 1 },
      scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
      scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 2 },
      scenario5: { status: 'CURRENT' },
    },
  });
}

function beforeFinal002(): CampaignRun {
  return run002({
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT', evasionCounters: null },
      scenario5: { status: 'PENDING' },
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
    campaignName: 'Los Más Buscados de la Galaxia',
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setCheckbox(input: HTMLInputElement, checked: boolean): void {
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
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
  vi.restoreAllMocks();
});

describe('campaign 002 run detail', () => {
  it('renders the 002 section, player economy and source scenario labels without mutating the run', async () => {
    const run = run002();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(element.querySelector('[data-role="campaign-002-section"]')).not.toBeNull();
    expect(element.querySelector('[data-role="player-units"][data-player="1"]')).not.toBeNull();
    expect(element.querySelector('[data-role="market-cards"][data-player="2"]')).not.toBeNull();
    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('shows the unsupported state for a campaign without scenario definitions', async () => {
    const { element } = await mountRun(run002({ campaignId: '009' }));

    expect(element.dataset.state).toBe('unsupported');
    expect(element.querySelector('[data-role="campaign-002-section"]')).toBeNull();
  });

  it('persists a market card purchase and recomputes the available units', async () => {
    const run = withEarnedUnits();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expectedAvailable(element, '1', 3);
    required(
      element,
      '[data-role="market-cards"][data-player="1"] [data-action="add-market-card"]',
    ).click();
    const select = required(
      element,
      '[data-role="market-cards"][data-player="1"] [data-role="market-card-select"]',
    ) as HTMLSelectElement;
    select.value = '1';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].purchasedMarketCards).toEqual([
        { cardId: '1' },
      ]);
    });
    await vi.waitFor(() => expectedAvailable(element, '1', 2));
  });

  it('keeps the previous state and reports a failed save', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = withEarnedUnits();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    const input = required<HTMLInputElement>(dialog, '[data-role="earned-units"]');
    setInputValue(input, '4');
    expect((await repository.get(RUN_ID))?.scenarios.scenario2.earnedUnits).toBe(0);

    confirmSuccessDialog();

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    expect((await repository.get(RUN_ID))?.scenarios.scenario2.status).toBe('CURRENT');
    expect((await repository.get(RUN_ID))?.scenarios.scenario2.earnedUnits).toBe(0);
    expect(required(element, '[data-action="retry"]')).toBeTruthy();
    await vi.waitFor(() =>
      expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull(),
    );
  });

  it('keeps Scenario 1 option edits in the modal draft until confirm and then renders a read-only summary', async () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'CURRENT', earnedUnits: 0 },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    expect(element.querySelector(INLINE_SCENARIO_OPTION_SELECTOR)).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario1');
    setInputValue(required<HTMLInputElement>(dialog, '[data-role="earned-units"]'), '3');
    setCheckbox(required<HTMLInputElement>(dialog, '[data-role="headhunter-defeated"]'), true);
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.earnedUnits).toBe(0);
    expect(
      required(element, '[data-role="scenario-row"][data-scenario="scenario1"]').querySelector(
        '[data-role="scenario-options-summary"]',
      ),
    ).toBeNull();

    const reopened = openSuccessDialog(element, 'scenario1');
    const reopenedEarned = required<HTMLInputElement>(reopened, '[data-role="earned-units"]');
    expect(reopenedEarned.value).toBe('0');
    expect(
      required<HTMLInputElement>(reopened, '[data-role="headhunter-defeated"]').checked,
    ).toBe(false);

    setInputValue(reopenedEarned, '3');
    setCheckbox(required<HTMLInputElement>(reopened, '[data-role="headhunter-defeated"]'), true);

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.earnedUnits).toBe(3);
      expect(stored?.scenarios.scenario1.headhunterDefeated).toBe(true);
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    });
    expect(put).toHaveBeenCalledOnce();

    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
      const summary = required(row, '[data-role="scenario-options-summary"]');
      expect(summary.textContent).toContain('Unidades conseguidas: 3');
      expect(summary.textContent).toContain('Cazador de cabezas derrotado: Sí');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    });
    expect(element.querySelector(INLINE_SCENARIO_OPTION_SELECTOR)).toBeNull();
  });

  it('keeps Scenario 4 success blocked inside the modal until evasion counters are recorded', async () => {
    const run = beforeFinal002();
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const succeed = required<HTMLButtonElement>(
      element,
      '[data-action="succeed"][data-scenario="scenario4"]',
    );
    expect(succeed.disabled).toBe(false);
    const dialog = openSuccessDialog(element, 'scenario4');

    confirmSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBe(dialog);
    const blocked = required(
      dialog,
      '[data-role="scenario-success-message"] [data-role="success-blocked"]',
    );
    expect(blocked.textContent).toBe(
      'Registra los Contadores de Evasión antes de superar el escenario.',
    );
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario4.status).toBe('CURRENT');
    expect((await repository.get(RUN_ID))?.scenarios.scenario4.evasionCounters).toBeNull();

    const evasion = required<HTMLInputElement>(dialog, '[data-role="evasion-counters"]');
    setInputValue(evasion, '2');
    const earned = required<HTMLInputElement>(dialog, '[data-role="earned-units"]');
    setInputValue(earned, '1');
    const headhunter = required<HTMLInputElement>(dialog, '[data-role="headhunter-defeated"]');
    setCheckbox(headhunter, true);
    expect(put).not.toHaveBeenCalled();

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario4.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario4.evasionCounters).toBe(2);
      expect(stored?.scenarios.scenario4.earnedUnits).toBe(1);
      expect(stored?.scenarios.scenario4.headhunterDefeated).toBe(true);
      expect(stored?.scenarios.scenario5.status).toBe('CURRENT');
    });
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('captures Expert ending HP and eliminated players from the modal and summarizes them', async () => {
    const run = run002({
      playerCount: 2,
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        {
          playerNumber: 1,
          ...makeValidExpertPlayer({
            playerName: 'Jugador 1',
            heroeName: 'Spider-Man',
            currentHp: 10,
            aspects: ['LEADERSHIP'],
          }),
        },
        {
          playerNumber: 2,
          ...makeValidExpertPlayer({
            playerName: 'Jugador 2',
            heroeName: 'Iron Man',
            currentHp: 9,
            aspects: ['JUSTICE'],
          }),
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT', earnedUnits: 0 },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario1');
    const fieldset = required<HTMLFieldSetElement>(dialog, '[data-role="eliminated-players"]');
    expect(fieldset.querySelector('legend')?.textContent).toBe('Jugadores eliminados');
    const eliminated = fieldset.querySelectorAll<HTMLInputElement>(
      '[data-role="eliminated-player"]',
    );
    expect(eliminated).toHaveLength(2);
    expect(eliminated[0].closest('label')?.textContent).toContain('Spider-Man');
    expect(eliminated[1].closest('label')?.textContent).toContain('Iron Man');
    setCheckbox(eliminated[1], true);

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario1.endingHp).toEqual({ 1: 10, 2: 9 });
      expect(stored?.scenarios.scenario1.eliminatedPlayers).toEqual([2]);
      expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
    });

    await vi.waitFor(() => {
      const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
      const summary = required(row, '[data-role="scenario-options-summary"]');
      expect(summary.textContent).toContain('Unidades conseguidas: 0');
      expect(summary.textContent).toContain('Cazador de cabezas derrotado: No');
      expect(summary.textContent).toContain('Jugadores eliminados: Iron Man');
      expect(summary.querySelector('input, select, textarea, button')).toBeNull();
      const endingHp = required(row, '[data-role="ending-hp"]');
      expect(endingHp.dataset.field).toBe('ending-hp');
      expect(endingHp.getAttribute('aria-label')).toBe('HP al final');
      expect(row.textContent).not.toContain('HP al final:');
      const chips = Array.from(
        endingHp.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
      );
      expect(chips.map((chip) => chip.dataset.player)).toEqual(['1', '2']);
      expect(chips.map((chip) => chip.textContent)).toEqual([
        'Spider-Man: 10',
        'Iron Man: 9',
      ]);
      expect(chips[0].dataset.value).toBe('LEADERSHIP');
      expect(chips[1].dataset.value).toBe('JUSTICE');
    });
  });

  it('opens an empty Scenario 5 modal, keeps the pincer threat informational and confirms', async () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', evasionCounters: 2 },
        scenario5: { status: 'CURRENT' },
      },
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario5"]');
    expect(required(row, '[data-role="pincer-threat"]').textContent).toContain(
      'Amenaza en Pincer Maneuver: 1',
    );
    expect(row.querySelector(INLINE_SCENARIO_OPTION_SELECTOR)).toBeNull();

    const dialog = openSuccessDialog(element, 'scenario5');
    expect(required(dialog, '[data-role="scenario-success-options"]').childNodes).toHaveLength(0);
    expect(dialog.querySelector(INLINE_SCENARIO_OPTION_SELECTOR)).toBeNull();
    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();

    clickSucceedAndConfirm(element, 'scenario5');
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario5.status).toBe('SUCCESSFUL');
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.endDate).toBe(TODAY);
    });
  });

  it('records the Expert final defeat as LOST', async () => {
    const run = final002('EXPERT');
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario5.status).toBe('FAILED');
      expect(stored?.status).toBe('LOST');
      expect(stored?.endDate).toBe(TODAY);
    });
  });

  it('keeps the Normal final defeat retryable and reopens it', async () => {
    const run = final002('NORMAL');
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
  });

  it('reverts a scenario with the campaign 002 resets after confirmation', async () => {
    const run = withEarnedUnits();
    run.scenarios.scenario1.headhunterDefeated = true;
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const row = required(element, '[data-role="scenario-row"][data-scenario="scenario1"]');
    const revert = required(row, '[data-action="revert-scenario"]');
    revert.click();

    expect(deps.confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario1.earnedUnits).toBe(0);
      expect(stored?.scenarios.scenario1.headhunterDefeated).toBe(false);
      expect(stored?.scenarios.scenario2.status).toBe('PENDING');
    });
  });

  it('reloads the derived units after tab synchronization', async () => {
    const tabSync = createTabSync();
    const run = withEarnedUnits();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository, { tabSync });

    expectedAvailable(element, '1', 3);
    const changed = structuredClone(run);
    changed.scenarios.scenario1.earnedUnits = 5;
    await repository.put(changed);

    tabSync.listener();
    await vi.waitFor(() => expectedAvailable(element, '1', 5));
  });

  it('renders a terminal 002 run read-only with scenario summaries and no interactive option controls', async () => {
    const run = final002('EXPERT');
    run.status = 'LOST';
    run.endDate = TODAY;
    const { element } = await mountRun(run);

    expect(element.querySelector(INLINE_SCENARIO_OPTION_SELECTOR)).toBeNull();

    const scenario4Row = required(element, '[data-role="scenario-row"][data-scenario="scenario4"]');
    const summary = required(scenario4Row, '[data-role="scenario-options-summary"]');
    expect(summary.textContent).toContain('Unidades conseguidas: 1');
    expect(summary.textContent).toContain('Cazador de cabezas derrotado: No');
    expect(summary.textContent).toContain('Contadores de Evasión: 2');
    expect(summary.textContent).toContain('Jugadores eliminados: Ninguno');
    expect(summary.querySelector('input, select, textarea, button')).toBeNull();
    expect(scenario4Row.querySelector('[data-action="revert-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(
      required(
        element,
        '[data-role="scenario-row"][data-scenario="scenario5"] [data-role="pincer-threat"]',
      ).textContent,
    ).toContain('Amenaza en Pincer Maneuver: 1');
    expect(
      (required(element, '[data-action="add-market-card"]') as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (required(element, '[data-role="power-gem-select"]') as HTMLSelectElement).disabled,
    ).toBe(true);
  });

  it('persists the normalized Power Gem value with the next mutation', async () => {
    const run = withEarnedUnits();
    run.hasPowerGemControl = 'Nadie';
    const repository = new InMemoryRunRepository([run]);
    const put = vi.spyOn(repository, 'put');
    const { element } = await mountRun(run, repository);

    const dialog = openSuccessDialog(element, 'scenario2');
    const input = required<HTMLInputElement>(dialog, '[data-role="earned-units"]');
    setInputValue(input, '4');
    expect(put).not.toHaveBeenCalled();

    confirmSuccessDialog();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario2.status).toBe('SUCCESSFUL');
      expect(stored?.scenarios.scenario2.earnedUnits).toBe(4);
      expect(stored?.hasPowerGemControl).toBeNull();
    });
    expect(put).toHaveBeenCalledOnce();
  });
});

function expectedAvailable(element: HTMLElement, player: string, value: number): void {
  const units = required(element, `[data-role="player-units"][data-player="${player}"]`);
  expect(units.textContent).toContain(`Unidades disponibles: ${value}`);
}
