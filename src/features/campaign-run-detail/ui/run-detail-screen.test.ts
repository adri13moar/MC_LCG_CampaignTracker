import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps } from './run-detail-screen';
import {
  cancelSuccessDialog,
  clickSucceedAndConfirm,
  openSuccessDialog,
  removeSuccessDialog,
} from './scenario-success-test-helpers';

const TODAY = '2026-11-23';
const RUN_ID = '001-SMPP-LEADERSHIP-001';
let mounted: HTMLElement | null = null;

function normalRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function expertRun(): CampaignRun {
  return makeValidRun({
    runId: RUN_ID,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [{ playerNumber: 1, ...makeValidExpertPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function finalExpertRun(): CampaignRun {
  const run = expertRun();
  return {
    ...run,
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', endingHp: { 1: 10 } },
      scenario2: { status: 'SUCCESSFUL', endingHp: { 1: 9 } },
      scenario3: { status: 'SUCCESSFUL', endingHp: { 1: 8 } },
      scenario4: { status: 'SUCCESSFUL', endingHp: { 1: 7 } },
      scenario5: { status: 'CURRENT' },
    },
  };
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
  overrides: Partial<Omit<RunDetailDeps, 'runId' | 'repository'>> = {},
  repository?: RunRepository,
): RunDetailDeps {
  return {
    runId: RUN_ID,
    repository: repository ?? new InMemoryRunRepository(run === undefined ? [] : [run]),
    today: TODAY,
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    campaignName: 'La Tiranía de Cráneo Rojo',
    coverUrl: undefined,
    tabSync: createTabSync(),
    ...overrides,
  };
}

function mount(screen: { element: HTMLElement }): HTMLElement {
  document.body.append(screen.element);
  mounted = screen.element;
  return screen.element;
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  removeSuccessDialog();
});

describe('run detail screen', () => {
  it('loads a run, renders the themed header and five ordered scenarios', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('ready');
    expect(element.dataset.campaign).toBe('001');
    expect(required(element, '[data-field="campaign-name"]').textContent).toBe('La Tiranía de Cráneo Rojo');
    expect(required(element, '[data-field="status"]').textContent).toBe('En curso');
    expect(
      required(element, '[data-role="run-summary"] [data-field="scenarios-completed"]').textContent,
    ).toBe('0/5');
    expect(
      Array.from(element.querySelectorAll('[data-role="scenario-row"]')).map((row) =>
        row.querySelector('[data-field="scenario-name"]')?.textContent,
      ),
    ).toEqual(['Calavera', 'Hombre Absorbente', 'Supervisor', 'Arnim Zola', 'Cráneo Rojo']);
  });

  it('shows 3/5 in the summary when three of the five stored scenarios are successful', async () => {
    const run = normalRun();
    run.scenarios = {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    };
    const screen = createRunDetailScreen(createDeps(run));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('ready');
    expect(
      required(element, '[data-role="run-summary"] [data-field="scenarios-completed"]').textContent,
    ).toBe('3/5');
  });

  it('replaces a failed campaign header cover with a non-blocking placeholder', async () => {
    const campaignName = 'La Tiranía de Cráneo Rojo';
    const coverUrl = '/campaigns/001/cover.webp';
    const screen = createRunDetailScreen(
      createDeps(normalRun(), { campaignName, coverUrl }),
    );
    const element = mount(screen);

    await screen.load();

    const header = required(element, '[data-role="campaign-header"]');
    const cover = required(header, '[data-role="campaign-header-cover"]');

    cover.dispatchEvent(new Event('error'));

    expect(header.querySelector('[data-role="campaign-header-cover"]')).toBeNull();
    const placeholder = required(
      header,
      '[data-role="campaign-header-cover-placeholder"][data-field="cover-placeholder"]',
    );
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    expect(placeholder.textContent).toBe(campaignName);
    expect(required(header, '[data-role="campaign-header-name"]').textContent).toBe(campaignName);
  });

  it('renders no return control and keeps only the status action in the action row', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="back"]')).toBeNull();
    const actions = required(element, '[data-role="detail-actions"]');
    expect(
      Array.from(actions.querySelectorAll('[data-action]')).map((action) =>
        action.getAttribute('data-action'),
      ),
    ).toEqual(['abandon']);
    expect(actions.querySelector('[data-action="back"]')).toBeNull();
    expect(actions.textContent).not.toContain('Volver');
  });

  it('keeps only the reopen action in the action row of a terminal run', async () => {
    const completed = normalRun();
    completed.status = 'COMPLETED';
    completed.endDate = TODAY;
    const screen = createRunDetailScreen(createDeps(completed));
    const element = mount(screen);
    await screen.load();

    const actions = required(element, '[data-role="detail-actions"]');
    expect(actions.querySelector('[data-action="reopen"]')).not.toBeNull();
    expect(actions.querySelector('[data-action="back"]')).toBeNull();
    expect(element.querySelector('[data-action="back"]')).toBeNull();
  });

  it('renders a not-found state when the run was deleted', async () => {
    const screen = createRunDetailScreen(createDeps(undefined));
    const element = mount(screen);

    await screen.load();

    expect(element.dataset.state).toBe('not-found');
    expect(element.querySelector('[data-action="back"]')).toBeNull();
  });

  it('retries a failed load', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    get.mockRejectedValueOnce(new Error('load failed'));
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);

    await screen.load();
    expect(element.dataset.state).toBe('error');
    expect(element.dataset.errorKind).toBe('load');
    expect(element.querySelector('[data-action="back"]')).toBeNull();

    required(element, '[data-action="retry"]').click();
    await vi.waitFor(() => expect(element.dataset.state).toBe('ready'));
  });

  it('records success and persists the advanced run', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(() => expect(put).toHaveBeenCalledOnce());

    const stored = await repository.get(RUN_ID);
    expect(stored?.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(stored?.scenarios.scenario2.status).toBe('CURRENT');
  });

  it('opens the success dialog on the row button and discards edits on Cancelar and Escape', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const put = vi.spyOn(repository, 'put');
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    const dialog = openSuccessDialog(element, 'scenario1');
    expect(dialog.open).toBe(true);
    expect(put).not.toHaveBeenCalled();

    cancelSuccessDialog();
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();

    const second = openSuccessDialog(element, 'scenario1');
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
  });

  it('does not offer a success action for a pending scenario', async () => {
    const screen = createRunDetailScreen(createDeps(normalRun()));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="succeed"][data-scenario="scenario2"]')).toBeNull();
  });

  it('sets LOST when the final Expert scenario fails', async () => {
    const repository = new InMemoryRunRepository([finalExpertRun()]);
    const screen = createRunDetailScreen(createDeps(finalExpertRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    required(element, '[data-action="fail"][data-scenario="scenario5"]').click();
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.status).toBe('LOST');
    });
  });

  it('shows a save error and keeps the stored run when persistence fails', async () => {
    class FailingPutRepository extends InMemoryRunRepository {
      override put(): Promise<void> {
        return Promise.reject(new Error('storage full'));
      }
    }
    const repository = new FailingPutRepository([normalRun()]);
    const deps = createDeps(normalRun(), {}, repository);
    const screen = createRunDetailScreen(deps);
    const element = mount(screen);
    await screen.load();

    clickSucceedAndConfirm(element, 'scenario1');
    await vi.waitFor(() => expect(element.dataset.state).toBe('error'));
    expect(element.dataset.errorKind).toBe('save');
    expect(deps.notify).toHaveBeenCalled();
    expect((await repository.get(RUN_ID))?.scenarios.scenario1.status).toBe('CURRENT');
    expect(document.querySelector('[data-role="scenario-success-dialog"]')).toBeNull();
  });

  it('shows current HP only in Expert and uses the hero catalog for base HP', async () => {
    const expert = createRunDetailScreen(createDeps(expertRun()));
    const expertElement = mount(expert);
    await expert.load();

    expect(required(expertElement, '[data-role="current-hp"]')).toBeTruthy();
    expect(required(expertElement, '[data-field="base-hp"]').textContent).toContain('10');

    expertElement.remove();
    mounted = null;

    const normal = createRunDetailScreen(createDeps(normalRun()));
    const normalElement = mount(normal);
    await normal.load();

    expect(normalElement.querySelector('[data-role="current-hp"]')).toBeNull();
  });

  it('edits aspect and notes with immediate persistence', async () => {
    const repository = new InMemoryRunRepository([normalRun()]);
    const screen = createRunDetailScreen(createDeps(normalRun(), {}, repository));
    const element = mount(screen);
    await screen.load();

    const aspect = required(element, '[data-role="aspect"]') as HTMLSelectElement;
    aspect.value = 'JUSTICE';
    aspect.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.players[0].aspect).toBe('JUSTICE');
    });

    const notes = required(element, '[data-role="notes"]') as HTMLTextAreaElement;
    notes.value = 'Notas de campaña';
    notes.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(async () => {
      expect((await repository.get(RUN_ID))?.notes).toBe('Notas de campaña');
    });
  });

  it('renders terminal runs read-only with a reopen action', async () => {
    const completed = normalRun();
    completed.status = 'COMPLETED';
    completed.endDate = TODAY;
    const screen = createRunDetailScreen(createDeps(completed));
    const element = mount(screen);
    await screen.load();

    expect(element.querySelector('[data-action="succeed"]')).toBeNull();
    expect((required(element, '[data-role="notes"]') as HTMLTextAreaElement).disabled).toBe(true);
    expect(required(element, '[data-action="reopen"]')).toBeTruthy();
  });

  it('reloads when another tab publishes a change', async () => {
    const tabSync = createTabSync();
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    const screen = createRunDetailScreen(createDeps(normalRun(), { tabSync }, repository));
    mount(screen);
    await screen.load();

    tabSync.listener();

    await vi.waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(1));
  });

  it('stops reloading after dispose', async () => {
    const tabSync = createTabSync();
    const repository = new InMemoryRunRepository([normalRun()]);
    const get = vi.spyOn(repository, 'get');
    const screen = createRunDetailScreen(createDeps(normalRun(), { tabSync }, repository));
    mount(screen);
    await screen.load();

    screen.dispose();
    tabSync.listener();
    await Promise.resolve();

    expect(get).toHaveBeenCalledTimes(1);
  });

  it('ignores a run load that resolves after dispose', async () => {
    let resolveGet: ((run: CampaignRun | undefined) => void) | undefined;
    class DeferredGetRepository extends InMemoryRunRepository {
      override get(): Promise<CampaignRun | undefined> {
        return new Promise((resolve) => {
          resolveGet = resolve;
        });
      }
    }
    const run = normalRun();
    const repository = new DeferredGetRepository([run]);
    const screen = createRunDetailScreen(createDeps(run, {}, repository));
    const element = mount(screen);

    const loading = screen.load();
    screen.dispose();
    resolveGet?.(run);
    await loading;
    await Promise.resolve();
    await Promise.resolve();

    expect(element.dataset.state).toBe('loading');
    expect(element.querySelector('[data-role="run-summary"]')).toBeNull();
  });
});
