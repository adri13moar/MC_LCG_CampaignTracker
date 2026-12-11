import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import { InMemoryRunRepository } from './features/run-lifecycle/data/run-repository';
import { InMemoryRunIdCounterStore } from './features/run-lifecycle/data/run-id-counter';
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
    counters: new InMemoryRunIdCounterStore(),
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

function setControlValue(control: HTMLElement, value: string): void {
  if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
    control.value = value;
  }
  control.dispatchEvent(
    new Event(control instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
  );
}

describe('App run creation navigation', () => {
  it('opens the creation screen from Nueva partida and lands on the new run detail', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-toolbar"]')).not.toBeNull());

    required(app, '[data-action="new-run"]').click();

    expect(app.dataset.view).toBe('run-creation');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull(),
    );
    expect(app.textContent).toContain('Capitán América');
  });

  it('creates a campaign 002 run and opens its detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        {
          campaignId: '002',
          campaignSpanishName: 'Los Más Buscados de la Galaxia',
          coverUrl: '/campaigns/002/cover.webp',
        },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());

    const newRun = required(app, '[data-action="new-run"]') as HTMLButtonElement;
    expect(newRun.disabled).toBe(false);
    newRun.click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-002-section"]')).not.toBeNull(),
    );

    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '002');
    expect(created?.runId).toBe('002-CAAM-JUSTICE-001');
    expect(Object.keys(created?.scenarios ?? {})).toHaveLength(5);
  });

  it('creates a campaign 010 run with its villain mode and opens the non-linear detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        {
          campaignId: '010',
          campaignSpanishName: 'No temeré ningún mal',
          coverUrl: '/campaigns/010/cover.webp',
        },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());

    required(app, '[data-action="new-run"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    setControlValue(required(app, '[data-field="villain-mode"]'), 'RANDOM');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-010-section"]')).not.toBeNull(),
    );
    expect(app.querySelector('[data-role="scenario-list"]')).toBeNull();

    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '010');
    expect(created?.runId).toBe('010-CAAM-JUSTICE-001');
    expect(created?.villainMode).toBe('RANDOM');
    expect(Object.keys(created?.scenarios ?? {})).toEqual([
      'scenario205',
      'scenario206',
      'scenario207',
      'scenario208',
      'scenario209',
    ]);
  });

  it('creates a campaign 003 run and opens its detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        {
          campaignId: '003',
          campaignSpanishName: 'La Sombra del Titán Loco',
          coverUrl: '/campaigns/003/cover.webp',
        },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());

    const newRun = required(app, '[data-action="new-run"]') as HTMLButtonElement;
    expect(newRun.disabled).toBe(false);
    newRun.click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-003-flags"]')).not.toBeNull(),
    );

    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '003');
    expect(created?.runId).toBe('003-CAAM-JUSTICE-001');
    expect(Object.keys(created?.scenarios ?? {})).toHaveLength(5);
  });

  it('creates a campaign 005 run and opens its detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        {
          campaignId: '005',
          campaignSpanishName: 'Génesis Mutante',
          coverUrl: '/campaigns/005/cover.webp',
        },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());

    const newRun = required(app, '[data-action="new-run"]') as HTMLButtonElement;
    expect(newRun.disabled).toBe(false);
    newRun.click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-005-role"]')).not.toBeNull(),
    );

    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '005');
    expect(created?.runId).toBe('005-CAAM-JUSTICE-001');
    expect(Object.keys(created?.scenarios ?? {})).toHaveLength(5);
  });

  it('creates a campaign 006 run and opens its detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        {
          campaignId: '006',
          campaignSpanishName: 'Próxima Evolución',
          coverUrl: '/campaigns/006/cover.webp',
        },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());

    const newRun = required(app, '[data-action="new-run"]') as HTMLButtonElement;
    expect(newRun.disabled).toBe(false);
    newRun.click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-006-section"]')).not.toBeNull(),
    );

    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '006');
    expect(created?.runId).toBe('006-CAAM-JUSTICE-001');
    expect(Object.keys(created?.scenarios ?? {})).toHaveLength(5);
  });

  it('creates a campaign 008 run and opens its detail', async () => {
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        { campaignId: '008', campaignSpanishName: 'Agentes de S.H.I.E.L.D.', coverUrl: '/campaigns/008/cover.webp' },
      ]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    const newRun = required(app, '[data-action="new-run"]') as HTMLButtonElement;
    expect(newRun.disabled).toBe(false);
    newRun.click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull());

    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    setControlValue(required(app, '[data-field="hero"]'), 'CAAM');
    setControlValue(required(app, '[data-field="aspect"]'), 'JUSTICE');
    required(app, '[data-action="create-run"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-detail'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-008-section"]')).not.toBeNull());
    const created = (await deps.repository.getAll()).find((run) => run.campaignId === '008');
    expect(created?.runId).toBe('008-CAAM-JUSTICE-001');
    expect(created?.moleTruth).toBeDefined();
  });

  it('returns to the run list when the creation is cancelled', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    required(app, '[data-action="new-run"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    required(app, '[data-action="cancel"]').click();

    expect(app.dataset.view).toBe('run-selection');
  });
});
