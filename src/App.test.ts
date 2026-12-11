import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import type { RunRepository } from './features/run-lifecycle/data/run-repository';
import type { CampaignRun } from './features/run-lifecycle/domain/campaign-run';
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

function navigationShell(app: HTMLElement): HTMLElement | null {
  return app.querySelector<HTMLElement>('[data-role="navigation-shell"]');
}

function shellBackControl(app: HTMLElement): HTMLElement | null {
  return navigationShell(app)?.querySelector<HTMLElement>('[data-action="back"]') ?? null;
}

function trailLabels(app: HTMLElement): string[] {
  return Array.from(
    app.querySelectorAll<HTMLElement>('[data-role="breadcrumb"] [data-role="trail-level"]'),
  ).map((level) => (level.textContent ?? '').trim());
}

describe('App navigation shell return paths', () => {
  it('renders campaign selection as the root view without a back control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    expect(app.dataset.view).toBe('campaign-selection');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull(),
    );

    expect(navigationShell(app)).not.toBeNull();
    expect(trailLabels(app)).toEqual(['Campañas']);
    expect(shellBackControl(app)).toBeNull();
  });

  it('returns from the run list to the campaign root through the shell back control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    expect(trailLabels(app)).toContain('La Tiranía de Cráneo Rojo');

    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() =>
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1),
    );
  });

  it('returns from the run detail to the same run list through the shell back control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();

    expect(app.dataset.view).toBe('run-detail');
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    const labels = trailLabels(app);
    expect(labels[labels.length - 1]).toBe('Partida');

    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(trailLabels(app)).toContain('La Tiranía de Cráneo Rojo');
  });

  it('keeps run creation on a shell trail without back and cancels to the run list', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    required(app, '[data-action="new-run"]').click();

    expect(app.dataset.view).toBe('run-creation');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    expect(navigationShell(app)).not.toBeNull();
    expect(shellBackControl(app)).toBeNull();
    const labels = trailLabels(app);
    expect(labels[labels.length - 1]).toBe('Nueva partida');
    expect(app.querySelector('[data-action="cancel"]')).not.toBeNull();

    required(app, '[data-action="cancel"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
  });

  it('keeps one campaign card and one shell when back is activated twice in the same tick', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();
    back?.click();

    await vi.waitFor(() => {
      expect(app.dataset.view).toBe('campaign-selection');
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1);
    });
    expect(app.querySelectorAll('[data-role="navigation-shell"]')).toHaveLength(1);
  });
});

function seededCampaignRun() {
  return makeValidRun({
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('App navigation shell orientation and reset', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('moves focus to the content region when the run selection opens', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('moves focus to the content region when the run detail opens', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('moves focus back to the content region when the player returns to the run selection', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('scrolls to the top when the player returns to a previously visited view', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
    scrollTo.mockClear();

    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    const callsBeforeBack = scrollTo.mock.calls.length;

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() => expect(scrollTo.mock.calls.length).toBeGreaterThan(callsBeforeBack));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });

    scrollTo.mockRestore();
  });

  it('resets the run list to the default sort when the player returns from a run detail', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="sort-field"]')).not.toBeNull());

    setControlValue(required(app, '[data-role="sort-field"]'), 'hero');
    expect((required(app, '[data-role="sort-field"]') as HTMLSelectElement).value).toBe('hero');

    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    await vi.waitFor(() =>
      expect((required(app, '[data-role="sort-field"]') as HTMLSelectElement).value).toBe('startDate'),
    );
  });

  it('omits the campaign level from the trail when a later catalog load fails', async () => {
    let calls = 0;
    const loadCatalog = vi.fn(async (): Promise<CampaignCatalogEntry[]> => {
      calls += 1;
      if (calls === 1) return [...CATALOG];
      throw new Error('catalog unavailable');
    });
    const app = App(createDeps({ loadCatalog }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    expect(trailLabels(app)).toEqual(['Campañas']);

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
  });

  it('keeps the shell return control available on a run detail load error', async () => {
    const repository: RunRepository = {
      get: async () => {
        throw new Error('storage unavailable');
      },
      getAll: async () => [seededCampaignRun()],
      put: async () => undefined,
      delete: async () => undefined,
    };
    const app = App(createDeps({ repository }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="error-state"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    expect(app.dataset.view).toBe('run-selection');
  });

  it('keeps the shell return control available when the run detail is not found', async () => {
    const repository: RunRepository = {
      get: async () => undefined,
      getAll: async () => [seededCampaignRun()],
      put: async () => undefined,
      delete: async () => undefined,
    };
    const app = App(createDeps({ repository }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="not-found-state"]')).not.toBeNull(),
    );

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });
});

describe('App navigation shell state coverage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores a repeated back activation while the run list is still loading', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    let catalogCalls = 0;
    let releaseThirdCatalog: () => void = () => undefined;
    const thirdCatalogCall = new Promise<CampaignCatalogEntry[]>((resolve) => {
      releaseThirdCatalog = () => resolve([...CATALOG]);
    });
    const loadCatalog = vi.fn(() => {
      catalogCalls += 1;
      if (catalogCalls <= 2) return Promise.resolve([...CATALOG]);
      return thirdCatalogCall;
    });

    const app = App(createDeps({ loadCatalog }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const back = shellBackControl(app);
    expect(back).not.toBeNull();
    back?.click();
    back?.click();

    expect(app.dataset.view).toBe('run-selection');

    releaseThirdCatalog();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(app.querySelectorAll('[data-role="run-card"]')).toHaveLength(1);
    expect(app.querySelectorAll('[data-role="navigation-shell"]')).toHaveLength(1);
  });

  it('keeps the shell back control on an unsupported run detail', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        ...CATALOG,
        {
          campaignId: '007',
          campaignSpanishName: 'La Era de Apocalipsis',
          coverUrl: '/campaigns/007/cover.webp',
        },
      ]),
      repository: new InMemoryRunRepository([makeValidRun({ campaignId: '007' })]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="select-campaign"][data-campaign-id="007"]')).not.toBeNull(),
    );
    required(app, '[data-action="select-campaign"][data-campaign-id="007"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="unsupported-state"]')).not.toBeNull(),
    );

    const back = required(app, '[data-role="navigation-shell"] [data-action="back"]');
    back.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('keeps the shell back control on an inconsistent run detail', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const inconsistentRun = makeValidRun({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
      },
    });
    const app = App(createDeps({ repository: new InMemoryRunRepository([inconsistentRun]) }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="inconsistent-state"]')).not.toBeNull(),
    );

    const back = required(app, '[data-role="navigation-shell"] [data-action="back"]');
    back.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('keeps the shell back control on an empty run list', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps({ repository: new InMemoryRunRepository([]) }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="empty-state"]')).not.toBeNull());

    const back = required(app, '[data-role="navigation-shell"] [data-action="back"]');
    back.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
  });

  it('keeps the shell back control while the run list is still loading', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    let resolveAllRuns: (runs: CampaignRun[]) => void = () => undefined;
    const pendingAllRuns = new Promise<CampaignRun[]>((resolve) => {
      resolveAllRuns = resolve;
    });
    const repository: RunRepository = {
      get: async () => undefined,
      getAll: vi.fn(() => pendingAllRuns),
      put: async () => undefined,
      delete: async () => undefined,
    };
    const app = App(createDeps({ repository }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() => expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull());
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-skeleton"]')).not.toBeNull());

    expect(app.dataset.view).toBe('run-selection');
    const back = required(app, '[data-role="navigation-shell"] [data-action="back"]');
    back.click();

    expect(app.dataset.view).toBe('campaign-selection');
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
    expect(app.querySelector('[data-role="run-card"]')).toBeNull();

    resolveAllRuns([]);
  });
});
