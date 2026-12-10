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

const TODAY = '2026-12-09';
const RUN_ID = '002-DEV-TEST';
const NAMES = ['Hermandad de los Badoon', 'Infiltrados en el museo', 'Huida del museo', 'Nébula', 'Ronan el Acusador'];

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
    onBack: vi.fn(),
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Los Más Buscados de la Galaxia',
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
    const { element } = await mountRun(run002({ campaignId: '005' }));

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

    const input = required(element, '[data-role="earned-units"]') as HTMLInputElement;
    input.value = '4';
    input.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.earnedUnits).toBe(3);
    expect(required(element, '[data-action="retry"]')).toBeTruthy();
  });

  it('blocks scenario 4 success until the evasion counters are recorded', async () => {
    const run = beforeFinal002();
    const repository = new InMemoryRunRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    required(element, '[data-action="succeed"][data-scenario="scenario4"]').click();

    expect(deps.notify).toHaveBeenCalledWith(
      'Registra los Contadores de Evasión antes de superar el escenario.',
    );
    expect((await repository.get(RUN_ID))?.scenarios.scenario4.status).toBe('CURRENT');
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

  it('renders a terminal 002 run read-only with its stored scenario data visible', async () => {
    const run = final002('EXPERT');
    run.status = 'LOST';
    run.endDate = TODAY;
    const { element } = await mountRun(run);

    const earned = required(element, '[data-role="earned-units"]') as HTMLInputElement;
    expect(earned.disabled).toBe(true);
    const headhunter = required(element, '[data-role="headhunter-defeated"]') as HTMLInputElement;
    expect(headhunter.disabled).toBe(true);
    const evasion = required(element, '[data-role="evasion-counters"]') as HTMLInputElement;
    expect(evasion.disabled).toBe(true);
    expect(evasion.value).toBe('2');
    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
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
    const { element } = await mountRun(run, repository);

    const input = required(element, '[data-role="earned-units"]') as HTMLInputElement;
    input.value = '4';
    input.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.earnedUnits).toBe(4);
      expect(stored?.hasPowerGemControl).toBeNull();
    });
  });
});

function expectedAvailable(element: HTMLElement, player: string, value: number): void {
  const units = required(element, `[data-role="player-units"][data-player="${player}"]`);
  expect(units.textContent).toContain(`Unidades disponibles: ${value}`);
}
