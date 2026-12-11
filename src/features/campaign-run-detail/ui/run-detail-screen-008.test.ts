import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, Difficulty, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-09';
const RUN_ID = '008-DEV-TEST';
const NAMES = ['Viuda Negra', 'Batroc', 'M.O.D.O.K.', 'Thunderbolts', 'Barón Zemo'];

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
    onBack: vi.fn(),
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Agentes de S.H.I.E.L.D.',
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

async function mountRun(run: CampaignRun | undefined, repository?: RunRepository, overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {}) {
  const deps = createDeps(run, repository, overrides);
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  await screen.load();
  return { deps, element: screen.element, screen };
}

afterEach(() => {
  document.body.replaceChildren();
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
    const guessed = required(second.element, '[data-role="guessed-mole"]') as HTMLSelectElement;
    guessed.value = 'false';
    guessed.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await secondRepository.get(RUN_ID))?.moleRevealed).toBe(true);
    });
  });

  it('blocks scenarios 3, 4 and 5 until their required fields are set', async () => {
    const run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'CURRENT', adaptoidUpgrades: { flightUpgrade: false, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
      scenario4: { status: 'CURRENT' }, scenario5: { status: 'PENDING', guessedMole: null },
    } });
    const { element } = await mountRun(run);
    expect((required(element, '[data-action="succeed"][data-scenario="scenario3"]') as HTMLButtonElement).disabled).toBe(true);
    expect(element.textContent).toContain('Adaptoide');

    const fourth = required(element, '[data-role="scenario-row"][data-scenario="scenario4"]');
    expect(fourth.querySelector<HTMLButtonElement>('[data-action="succeed"]')?.disabled).toBe(true);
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
