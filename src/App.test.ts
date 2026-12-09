import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import { InMemoryRunRepository } from './features/run-lifecycle/data/run-repository';
import { makeValidRun } from './features/run-lifecycle/domain/test-fixtures';
import { App } from './App';
import type { AppDeps } from './App';

let mounted: HTMLElement | null = null;

const CATALOG: readonly CampaignCatalogEntry[] = [
  {
    campaignId: '001',
    campaignSpanishName: 'La Tiranía de Cráneo Rojo',
    coverUrl: '/campaigns/001/cover.webp',
  },
];

function createTabSync(): TabSync {
  return {
    publish: vi.fn(),
    subscribe: vi.fn(() => () => undefined),
    close: vi.fn(),
  };
}

function createDeps(overrides: Partial<AppDeps> = {}): AppDeps {
  return {
    loadCatalog: vi.fn(async () => [...CATALOG]),
    repository: new InMemoryRunRepository([
      makeValidRun({
        scenarios: {
          scenario1: { status: 'CURRENT' },
          scenario2: { status: 'PENDING' },
          scenario3: { status: 'PENDING' },
          scenario4: { status: 'PENDING' },
          scenario5: { status: 'PENDING' },
        },
      }),
    ]),
    today: '2026-11-23',
    newRunId: 'new-run',
    confirm: vi.fn(() => true),
    notify: vi.fn(),
    tabSync: createTabSync(),
    ...overrides,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
});

describe('App navigation shell', () => {
  it('starts on campaign selection and opens run selection for a chosen campaign', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    expect(app.dataset.view).toBe('campaign-selection');
    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());

    required(app, '[data-action="select-campaign"]').click();

    expect(app.dataset.view).toBe('run-selection');
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('opens the run detail from Entrar and returns with Volver', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();

    expect(app.dataset.view).toBe('run-detail');
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    required(app, '[data-action="back"]').click();

    expect(app.dataset.view).toBe('run-selection');
  });

  it('does not create URL history entries during navigation', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());
    required(app, '[data-action="back"]').click();

    expect(pushState).not.toHaveBeenCalled();
    pushState.mockRestore();
  });
});
