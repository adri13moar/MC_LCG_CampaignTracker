import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from '../../campaign-010/domain/catalogs';
import { initializeCampaign010Run } from '../../campaign-010/domain/creation';
import { freeVillains } from '../../campaign-010/domain/run-fields';
import { assignVillain, setCompleted } from '../../campaign-010/domain/state';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';

const TODAY = '2026-12-10';
const RUN_ID = '010-DEV-TEST';
const NAMES = [
  'Robo al Museo de Arte',
  'La huida',
  'Red de extorsión',
  'Fuga de La Balsa',
  '¡Paren las rotativas!',
];

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & { scenarios?: CampaignRun['scenarios'] };

function players(count: number): PlayerData[] {
  return Array.from({ length: count }, (_, index) => ({
    playerNumber: index + 1,
    ...makeValidNormalPlayer({ playerName: `Jugador ${index + 1}` }),
  }));
}

function run010(overrides: RunOverrides = {}): CampaignRun {
  const run = makeValidRun({
    runId: RUN_ID,
    campaignId: '010',
    players: players(1),
    scenarios: Object.fromEntries(
      CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }]),
    ),
    ...overrides,
  });
  return initializeCampaign010Run(run, 'ORDER');
}

function withAllCompleted(run: CampaignRun): CampaignRun {
  let current = run;
  for (const scenario of CAMPAIGN_010_SCENARIOS) {
    const assigned = assignVillain(current, scenario.key, freeVillains(current)[0]);
    if (!assigned.ok) throw new Error(assigned.error);
    const completed = setCompleted(assigned.run, scenario.key, true);
    if (!completed.ok) throw new Error(completed.error);
    current = completed.run;
  }
  return current;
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
    campaignName: 'Fear No Evil',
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
});

describe('campaign 010 run detail', () => {
  it('renders the non-linear section without the sequential scenario list and does not mutate the run', async () => {
    const run = run010();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map((field) => field.textContent)).toEqual(NAMES);
    expect(element.querySelector('[data-role="campaign-010-section"]')).not.toBeNull();
    expect(element.querySelector('[data-role="scenario-list"]')).toBeNull();
    expect(element.querySelectorAll('[data-role="campaign-010-scenario"]')).toHaveLength(5);
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('keeps the scenario grid and scenario-completed checkbox without the shared success modal', async () => {
    const run = withAllCompleted(run010());
    const { element } = await mountRun(run);

    expect(element.querySelector('[data-role="scenario-list"]')).toBeNull();
    expect(
      required(element, '[data-role="scenario-completed"][data-scenario="scenario205"]'),
    ).toBeTruthy();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
  });

  it('persists a villain assignment from the section', async () => {
    const run = run010();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const select = required(
      element,
      '[data-role="campaign-010-scenario"][data-scenario="scenario205"] [data-role="villain-select"]',
    ) as HTMLSelectElement;
    select.value = 'BULLSEYE';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario205?.assignedVillain).toBe('BULLSEYE');
    });
  });

  it('advances two scenarios with the scenario randomizer', async () => {
    let run = run010();
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      const assigned = assignVillain(run, scenario.key, freeVillains(run)[0]);
      if (!assigned.ok) throw new Error(assigned.error);
      run = assigned.run;
    }
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="scenario-randomizer"]').click();

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      const advanced = CAMPAIGN_010_SCENARIOS.filter(
        (scenario) => stored?.scenarios[scenario.key]?.attemptState === 'ATTEMPT_1',
      );
      expect(advanced).toHaveLength(2);
    });
  });

  it('completes the campaign through Kingpin and re-locks on a reverted completion', async () => {
    const run = withAllCompleted(run010());
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const kingpin = required(element, '[data-role="kingpin-defeated"]') as HTMLInputElement;
    expect(kingpin.disabled).toBe(false);
    kingpin.checked = true;
    kingpin.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.endDate).toBe(TODAY);
      expect(stored?.kingpin).toEqual({ isDefeated: true });
    });

    required(element, '[data-action="reopen"]').click();
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('IN_PROGRESS');
      expect(stored?.kingpin).toEqual({ isDefeated: false });
    });
    await vi.waitFor(() => {
      expect(element.querySelector('[data-action="abandon"]')).not.toBeNull();
    });

    const completed = required(
      element,
      '[data-role="scenario-completed"][data-scenario="scenario205"]',
    ) as HTMLInputElement;
    completed.checked = false;
    completed.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario205?.isCompleted).toBe(false);
      expect(stored?.kingpin).toEqual({ isDefeated: false });
      expect(stored?.status).toBe('IN_PROGRESS');
    });
  });

  it('records an Expert failure and shows the Spanish progress message', async () => {
    let run = run010({ campaignDifficulty: 'EXPERT', scenarioDifficulty: 'EXPERT', players: players(1) });
    const assigned = assignVillain(run, 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) throw new Error(assigned.error);
    run = assigned.run;
    const repository = new InMemoryRunRepository([run]);
    const notify = vi.fn();
    const { element } = await mountRun(run, repository, { notify });

    required(
      element,
      '[data-role="campaign-010-scenario"][data-scenario="scenario205"] [data-attempt="FAILED"]',
    ).click();

    await vi.waitFor(() =>
      expect(notify).toHaveBeenCalledWith(
        'Registra el progreso de Robo al Museo de Arte en el registro de campaña.',
      ),
    );
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario205?.attemptState).toBe('FAILED');
    });
  });

  it('keeps the editable Expert HP input and persists the carried HP', async () => {
    const run = run010({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: players(1).map((player) => ({ ...player, currentHp: 9 })),
    });
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const hp = required(element, '[data-role="current-hp"]');
    expect(hp).toBeInstanceOf(HTMLInputElement);
    expect(element.querySelector('[data-role="ending-hp"]')).toBeNull();
    expect(element.querySelector('[data-role="ending-hp-chip"]')).toBeNull();
    const input = hp as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('9');

    input.value = '8';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].currentHp).toBe(8);
    });
  });

  it('persists removed campaign cards', async () => {
    const run = run010();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const name = required(element, '[data-role="removed-card-name"]') as HTMLInputElement;
    name.value = 'Rictor';
    required(element, '[data-action="add-card"]').click();

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.removedCards).toEqual([
        { type: 'ALLY', name: 'Rictor' },
      ]);
    });
  });

  it('disables the section controls in a terminal run', async () => {
    const run = withAllCompleted(run010());
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    const { element } = await mountRun(run);

    for (const control of element.querySelectorAll<HTMLButtonElement>(
      '[data-role="campaign-010-section"] button',
    )) {
      expect(control.disabled).toBe(true);
    }
    for (const control of element.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '[data-role="campaign-010-section"] input, [data-role="campaign-010-section"] select',
    )) {
      expect(control.disabled).toBe(true);
    }
  });
});
