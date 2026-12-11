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
const RUN_ID = '003-DEV-TEST';
const NAMES = ['Fauces Negras', 'Defender la Torre', 'Thanos', 'Hela', 'Loki'];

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
    onBack: vi.fn(),
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'La Sombra del Titán Loco',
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

describe('campaign 003 run detail', () => {
  it('renders the checkbox groups and source labels without mutating the run', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    expect(
      Array.from(element.querySelectorAll('[data-field="scenario-name"]')).map(
        (field) => field.textContent,
      ),
    ).toEqual(NAMES);
    expect(element.querySelector('[data-role="campaign-003-flags"]')).not.toBeNull();
    expect(element.textContent).toContain('Cosmo añadido a la reserva');
    expect(
      element.querySelectorAll('[data-role="campaign-003-flag"]'),
    ).toHaveLength(9);
    expect(await repository.get(RUN_ID)).toEqual(run);
  });

  it('shows the unsupported state for a campaign without definitions', async () => {
    const { element } = await mountRun(run003({ campaignId: '009' }));

    expect(element.dataset.state).toBe('unsupported');
    expect(element.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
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
      expect(required(element, '[data-action="back"]')).toBeTruthy();
      expect(element.querySelector('[data-role="notes"]')).toBeNull();
      expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    }
  });

  it('persists a checkbox toggle', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const checkbox = required(
      element,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    ) as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));

    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    });
  });

  it('keeps the previous state and reports a failed checkbox save', async () => {
    class FailingRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const run = run003();
    const repository = new FailingRepository([run]);
    const { deps, element } = await mountRun(run, repository);

    const checkbox = required(
      element,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    ) as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(element.dataset.errorKind).toBe('save'));
    expect(deps.notify).toHaveBeenCalledWith('No se pudo guardar el cambio. Inténtalo de nuevo.');
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.hasCosmoBeenAdded).toBeUndefined();
  });

  it('reloads an external checkbox change after tab synchronization', async () => {
    const tabSync = createTabSync();
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository, { tabSync });

    const changed = structuredClone(run);
    changed.scenarios.scenario1.hasCosmoBeenAdded = true;
    await repository.put(changed);
    tabSync.listener();

    await vi.waitFor(() => {
      const checkbox = required(
        element,
        '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
      ) as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
    });
  });

  it('advances and completes the campaign', async () => {
    const run = run003();
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    required(element, '[data-action="succeed"][data-scenario="scenario1"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.scenarios.scenario2.status).toBe('CURRENT');
    });

    const final = final003('NORMAL');
    const finalRepository = new InMemoryRunRepository([final]);
    const finalMount = await mountRun(final, finalRepository);
    required(finalMount.element, '[data-action="succeed"][data-scenario="scenario5"]').click();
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

  it('reverts a scenario with its flags reset after confirmation', async () => {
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
    required(row, '[data-action="revert-scenario"]').click();

    expect(deps.confirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.scenarios.scenario1.status).toBe('CURRENT');
      expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
      expect(stored?.scenarios.scenario2.status).toBe('PENDING');
      expect(stored?.scenarios.scenario2.hasShawarmaBeenAdded).toBe(false);
    });
  });

  it('keeps flags and notes editable in a completed run', async () => {
    const run = final003('NORMAL');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    run.scenarios.scenario1.hasCosmoBeenAdded = true;
    const repository = new InMemoryRunRepository([run]);
    const { element } = await mountRun(run, repository);

    const checkbox = required(
      element,
      '[data-role="campaign-003-flag"][data-field="hasCosmoBeenAdded"]',
    ) as HTMLInputElement;
    expect(checkbox.disabled).toBe(false);
    expect(checkbox.checked).toBe(true);

    const notes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    expect(notes.disabled).toBe(false);

    expect(element.querySelector('[data-action="revert-scenario"]')).toBeNull();
    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect(required(element, '[data-action="reopen"]')).toBeTruthy();

    const aspect = required(element, '[data-role="aspect"]') as HTMLSelectElement;
    expect(aspect.disabled).toBe(true);
    expect(element.querySelector('[data-action="complete-campaign"]')).toBeNull();
    expect(element.querySelector('[data-action="lose-campaign"]')).toBeNull();

    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      const stored = await repository.get(RUN_ID);
      expect(stored?.status).toBe('COMPLETED');
      expect(stored?.endDate).toBe(TODAY);
      expect(stored?.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
    });

    notes.value = 'Nota final de la campaña';
    notes.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.notes).toBe('Nota final de la campaña');
    });
  });

  it('disables HP editing in a completed Expert run', async () => {
    const run = final003('EXPERT');
    run.status = 'COMPLETED';
    run.endDate = TODAY;
    const { element } = await mountRun(run);

    const hp = required(element, '[data-role="current-hp"]') as HTMLInputElement;
    expect(hp.disabled).toBe(true);
    expect(element.querySelector('[data-action="complete-campaign"]')).toBeNull();
    expect(element.querySelector('[data-action="lose-campaign"]')).toBeNull();
  });
});
