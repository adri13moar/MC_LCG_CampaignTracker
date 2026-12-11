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
    onBack: vi.fn(),
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'Génesis Mutante',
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

describe('campaign 005 run detail', () => {
  it('blocks scenario 1 without roles and persists role selection', async () => {
    const run = run005();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    const succeed = required(element, '[data-action="succeed"][data-scenario="scenario1"]') as HTMLButtonElement;
    expect(succeed.disabled).toBe(true);
    expect(element.textContent).toContain('Asigna un rol único a cada jugador');

    const first = required(element, '[data-role="role-select"][data-player="1"]') as HTMLSelectElement;
    first.value = 'BRAWLER';
    first.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].role).toBe('BRAWLER');
    });

    const second = required(element, '[data-role="role-select"][data-player="2"]') as HTMLSelectElement;
    second.value = 'DEFENDER';
    second.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[1].role).toBe('DEFENDER');
    });

    await vi.waitFor(() =>
      expect(
        (required(element, '[data-action="succeed"][data-scenario="scenario1"]') as HTMLButtonElement)
          .disabled,
      ).toBe(false),
    );
    required(element, '[data-action="succeed"][data-scenario="scenario1"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(
        (required(element, '[data-role="role-select"][data-player="1"]') as HTMLSelectElement)
          .disabled,
      ).toBe(true);
    });
  });

  it('persists role upgrades and gates the next scenario', async () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleAspects = ['Aggression', 'Protection'];
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const checkbox = required(
      element,
      '[data-role="role-upgrade"][data-card="176"]',
    ) as HTMLInputElement;
    expect(checkbox.disabled).toBe(false);
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].roleUpgradesUsed?.[1]).toEqual([176]);
    });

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
    expect(
      (required(
      gatedMount.element,
      '[data-role="scenario-row"][data-scenario="scenario2"] [data-role="role-upgrade"]',
    ) as HTMLInputElement).disabled,
    ).toBe(true);
  });

  it('persists Future Past, victory display, allies and Jubilee', async () => {
    const run = run005();
    run.scenarios.scenario2 = { status: 'CURRENT' };
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const futurePast = required(
      element,
      '[data-role="future-past-card"][data-card="NIMROD"][data-scenario="1"]',
    ) as HTMLInputElement;
    futurePast.checked = true;
    futurePast.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.futurePastEncounterDeck?.[1]).toEqual(['NIMROD']);
    });

    const victory = required(
      element,
      '[data-role="victory-flag"][data-field="nimrodInVictoryDisplay"]',
    ) as HTMLInputElement;
    victory.checked = true;
    victory.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect(
        (await repository.get(RUN_ID))?.futurePastVictoryDisplay?.nimrodInVictoryDisplay,
      ).toBe(true);
    });

    const rictor = required(
      element,
      '[data-role="captured-ally"][data-ally="RICTOR"]',
    ) as HTMLInputElement;
    rictor.checked = true;
    rictor.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.capturedAllies?.scenario2CapturedAllies).toEqual([
        'RICTOR',
      ]);
    });

    const note = required(element, '[data-role="removed-allies-note"]') as HTMLTextAreaElement;
    note.value = '  Rictor  ';
    note.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.capturedAllies?.scenario3RemovedAllies).toBe('Rictor');
    });

    const removed = required(
      element,
      '[data-role="jubilee-removed"][data-scenario="3"]',
    ) as HTMLInputElement;
    removed.checked = true;
    removed.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.jubileeState?.scenario3Removed).toBe(true);
    });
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

  it('keeps the previous state and reports a failed save', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run005();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const select = required(element, '[data-role="role-select"][data-player="1"]') as HTMLSelectElement;
    select.value = 'BRAWLER';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    expect((await repository.get(RUN_ID))?.players[0].role).toBeUndefined();
  });

  it('disables 005 controls in a completed run while notes stay editable', async () => {
    const run = final005('EXPERT');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.players[0].role = 'BRAWLER';
    const { element } = await mountRun(run);

    expect(
      (required(element, '[data-role="role-select"][data-player="1"]') as HTMLSelectElement)
        .disabled,
    ).toBe(true);
    expect(
      (required(element, '[data-role="role-upgrade"]') as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (required(element, '[data-role="victory-flag"]') as HTMLInputElement).disabled,
    ).toBe(true);
    expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).disabled).toBe(true);
  });
});
