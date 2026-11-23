import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import type { TabSync } from '../features/run-lifecycle/data/tab-sync';
import { DEFAULT_SEED_RUN_ID, SEED_RUN_IDS, buildSeedRun } from './seed-run';
import { mountRunPage } from './run-page';
import type { RunPageDeps, RunPageHandle } from './run-page';

const TODAY = '2026-11-23';
const mountedRoots: HTMLElement[] = [];

function tabSyncStub(): { tabSync: TabSync; unsubscribe: ReturnType<typeof vi.fn> } {
  const unsubscribe = vi.fn(() => undefined);
  return {
    tabSync: {
      publish: vi.fn(),
      subscribe: vi.fn(() => unsubscribe),
      close: vi.fn(),
    },
    unsubscribe,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

async function mountPage(
  repository: InMemoryRunRepository,
  runId: string = DEFAULT_SEED_RUN_ID,
): Promise<{ handle: RunPageHandle; root: HTMLElement; tabSync: TabSync; unsubscribe: ReturnType<typeof vi.fn> }> {
  const root = document.createElement('div');
  document.body.append(root);
  mountedRoots.push(root);
  const { tabSync, unsubscribe } = tabSyncStub();
  const deps: RunPageDeps = {
    root,
    repository,
    tabSync,
    runId,
    today: TODAY,
    onBack: vi.fn(),
    campaignName: 'La Tiranía de Cráneo Rojo',
  };
  const handle = mountRunPage(deps);
  await handle.load();
  return { handle, root, tabSync, unsubscribe };
}

afterEach(() => {
  for (const root of mountedRoots.splice(0)) root.remove();
});

describe('campaign 001 run development page', () => {
  it('seeds the default one-player demo and mounts the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { root } = await mountPage(repository);

    expect(root.querySelectorAll('[data-role="dev-seed-link"]')).toHaveLength(2);
    expect(required(root, '[data-field="campaign-name"]').textContent).toBe('La Tiranía de Cráneo Rojo');
    expect(required(root, '[data-role="dev-run-detail"] [data-role="run-detail"]').dataset.state).toBe('ready');
    expect(required(root, '[data-role="player-panel"]').dataset.player).toBe('1');
    expect((required(root, '[data-role="aspect"][data-player="1"]') as HTMLSelectElement).value).toBe('PROTECTION');
    expect(required(root, '[data-role="scenario-row"][data-scenario="scenario1"]').dataset.status).toBe('CURRENT');
    expect(required(root, '[data-role="scenario-row"][data-scenario="scenario2"]').dataset.status).toBe('PENDING');
    expect((await repository.get(DEFAULT_SEED_RUN_ID))?.campaignDifficulty).toBe('EXPERT');
  });

  it('loads the requested demo and preserves an already stored run', async () => {
    const stored = buildSeedRun(SEED_RUN_IDS.FOUR_PLAYERS, TODAY);
    stored.notes = 'Local edit';
    const repository = new InMemoryRunRepository([stored]);
    const { root } = await mountPage(repository, SEED_RUN_IDS.FOUR_PLAYERS);

    expect((await repository.get(SEED_RUN_IDS.FOUR_PLAYERS))?.notes).toBe('Local edit');
    expect(required(root, '[data-role="player-panel"]').dataset.player).toBe('4');
    expect((required(root, '[data-role="aspect"][data-player="3"]') as HTMLSelectElement).value).toBe('JUSTICE');
    expect(root.textContent).toContain("Pantera Negra (T'chala)");
  });

  it('reports save failures in the aria-live status region', async () => {
    const repository = new InMemoryRunRepository([buildSeedRun(DEFAULT_SEED_RUN_ID, TODAY)]);
    const put = vi.spyOn(repository, 'put').mockRejectedValueOnce(new Error('Save failed'));
    const { root } = await mountPage(repository);

    required(root, '[data-action="succeed"][data-scenario="scenario1"]').click();
    await vi.waitFor(() => {
      expect(required(root, '[data-role="dev-status"]').textContent).toBe(
        'No se pudo guardar el cambio. Inténtalo de nuevo.',
      );
    });
    expect(put).toHaveBeenCalled();
  });

  it('switches demos, advances the campaign flow and disposes the detail subscription', async () => {
    const repository = new InMemoryRunRepository();
    const { handle, root, unsubscribe } = await mountPage(repository);

    required(root, `[data-role="dev-seed-link"][data-run-id="${SEED_RUN_IDS.FOUR_PLAYERS}"]`).click();
    await vi.waitFor(() => {
      expect(required(root, '[data-role="player-panel"]').dataset.player).toBe('4');
    });

    required(root, '[data-action="succeed"][data-scenario="scenario1"]').click();
    await vi.waitFor(() => {
      expect(required(root, '[data-role="scenario-row"][data-scenario="scenario1"]').dataset.status).toBe('SUCCESSFUL');
      expect(required(root, '[data-role="scenario-row"][data-scenario="scenario2"]').dataset.status).toBe('CURRENT');
    });

    handle.dispose();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
