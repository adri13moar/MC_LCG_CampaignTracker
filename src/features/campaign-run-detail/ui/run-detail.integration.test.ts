import { afterEach, describe, expect, it, vi } from 'vitest';

import { notifyingRunRepository } from '../../run-lifecycle/data/notifying-run-repository';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import type { TabSync } from '../../run-lifecycle/data/tab-sync';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createRunDetailScreen } from './run-detail-screen';
import type { RunDetailDeps, RunDetailScreen } from './run-detail-screen';

const RUN_ID = '001-SMPP-LEADERSHIP-001';
const TODAY = '2026-11-23';
const mounted: HTMLElement[] = [];

class SharedTabSync implements TabSync {
  private readonly listeners = new Set<() => void>();

  publish(): void {
    for (const listener of this.listeners) listener();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  close(): void {
    this.listeners.clear();
  }
}

function seedRun() {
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

function mountScreen(deps: RunDetailDeps): RunDetailScreen {
  const screen = createRunDetailScreen(deps);
  document.body.append(screen.element);
  mounted.push(screen.element);
  return screen;
}

function depsFor(repository: RunDetailDeps['repository'], tabSync: TabSync): RunDetailDeps {
  return {
    runId: RUN_ID,
    repository,
    today: TODAY,
    onBack: vi.fn(),
    notify: vi.fn(),
    confirm: vi.fn(() => true),
    tabSync,
  };
}

function scenarioStatus(element: HTMLElement, key: string): string | undefined {
  const row = element.querySelector(`[data-role="scenario-row"][data-scenario="${key}"]`);
  return row?.getAttribute('data-status') ?? undefined;
}

afterEach(() => {
  for (const element of mounted) element.remove();
  mounted.length = 0;
});

describe('run detail persistence integration', () => {
  it('shares a persisted scenario result with a second open screen', async () => {
    const tabSync = new SharedTabSync();
    const inner = new InMemoryRunRepository([seedRun()]);
    const repository = notifyingRunRepository(inner, tabSync);
    const writer = mountScreen(depsFor(repository, tabSync));
    const reader = mountScreen(depsFor(repository, tabSync));
    await writer.load();
    await reader.load();

    const succeed = writer.element.querySelector<HTMLButtonElement>(
      '[data-action="succeed"][data-scenario="scenario1"]',
    );
    if (succeed === null) throw new Error('Missing success action');
    succeed.click();

    await vi.waitFor(() => {
      expect(scenarioStatus(reader.element, 'scenario1')).toBe('SUCCESSFUL');
      expect(scenarioStatus(reader.element, 'scenario2')).toBe('CURRENT');
    });
    expect((await inner.get(RUN_ID))?.scenarios.scenario1.status).toBe('SUCCESSFUL');
  });

  it('reloads notes written by another tab', async () => {
    const tabSync = new SharedTabSync();
    const inner = new InMemoryRunRepository([seedRun()]);
    const repository = notifyingRunRepository(inner, tabSync);
    const screen = mountScreen(depsFor(repository, tabSync));
    await screen.load();

    const external = seedRun();
    external.notes = 'Notas desde otra pestaña';
    await inner.put(external);
    tabSync.publish();

    await vi.waitFor(() => {
      const notes = screen.element.querySelector<HTMLTextAreaElement>('[data-role="notes"]');
      expect(notes?.value).toBe('Notas desde otra pestaña');
    });
  });
});
