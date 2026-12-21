import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import { InMemoryLocalMetadataRepository } from './features/run-lifecycle/data/local-metadata';
import type { StorageProtection } from './features/run-lifecycle/data/storage-protection';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import type { RunRepository } from './features/run-lifecycle/data/run-repository';
import type { CampaignRun } from './features/run-lifecycle/domain/campaign-run';
import { InMemoryRunRepository } from './features/run-lifecycle/data/run-repository';
import { InMemoryRunIdCounterStore } from './features/run-lifecycle/data/run-id-counter';
import { encodeBackup } from './features/run-lifecycle/domain/backup-codec';
import { makeValidRun } from './features/run-lifecycle/domain/test-fixtures';
import { App } from './App';
import type { AppDeps } from './App';
import {
  cancelSuccessDialog,
  openSuccessDialog,
  removeSuccessDialog,
} from './features/campaign-run-detail/ui/scenario-success-test-helpers';

let mounted: HTMLElement | null = null;

const PROTECTION_GRANTED =
  'El navegador ha aceptado proteger los datos frente al borrado automático.';
const PROTECTION_NOT_GRANTED =
  'El navegador puede borrar los datos si falta espacio en el dispositivo.';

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

function createStorageProtection(
  options: {
    available?: boolean;
    persisted?: () => Promise<boolean>;
    persist?: () => Promise<boolean>;
  } = {},
) {
  const isPersisted = vi.fn<() => Promise<boolean>>(options.persisted ?? (async () => false));
  const requestPersist = vi.fn<() => Promise<boolean>>(options.persist ?? (async () => true));
  const storageProtection: StorageProtection = {
    available: options.available ?? true,
    isPersisted,
    requestPersist,
  };
  return { storageProtection, isPersisted, requestPersist };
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
    metadata: new InMemoryLocalMetadataRepository(),
    storageProtection: createStorageProtection({ available: false }).storageProtection,
    ...overrides,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function textOf(element: Element): string {
  return (element.textContent ?? '').trim();
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
  removeSuccessDialog();
});

describe('App navigation shell', () => {
  it('opens run selection for a chosen campaign from the main menu', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);

    required(app, '[data-action="select-campaign"]').click();

    expect(app.dataset.view).toBe('run-selection');
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('opens the run detail from Entrar and returns through the campaign trail level', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();

    expect(app.dataset.view).toBe('run-detail');
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    activateTrail(app, 'La Tiranía de Cráneo Rojo');

    expect(app.dataset.view).toBe('run-selection');
  });

  it('does not create URL history entries during navigation', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());
    activateTrail(app, 'La Tiranía de Cráneo Rojo');

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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
      expect(app.querySelector('[data-role="scenario-row"][data-scenario="scenario1"]')).not.toBeNull(),
    );
    expect(app.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    const dialog = openSuccessDialog(app, 'scenario1');
    expect(dialog.querySelector('[data-role="campaign-003-flags"]')).not.toBeNull();
    cancelSuccessDialog();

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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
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

function trailControl(app: HTMLElement, label: string): HTMLButtonElement | null {
  const level = Array.from(
    app.querySelectorAll<HTMLElement>('[data-role="breadcrumb"] [data-role="trail-level"]'),
  ).find((candidate) => (candidate.textContent ?? '').trim() === label);
  return level?.querySelector<HTMLButtonElement>('button') ?? null;
}

function activateTrail(app: HTMLElement, label: string): void {
  const control = trailControl(app, label);
  if (control === null) {
    throw new Error(`Expected an activatable trail level labelled ${label}`);
  }
  control.click();
}

function trailLabels(app: HTMLElement): string[] {
  return Array.from(
    app.querySelectorAll<HTMLElement>('[data-role="breadcrumb"] [data-role="trail-level"]'),
  ).map((level) => (level.textContent ?? '').trim());
}

// The main menu is the root, so every campaign flow starts by opening Campañas.
async function openCampaignSelection(app: HTMLElement): Promise<void> {
  await vi.waitFor(() =>
    expect(app.querySelector('[data-action="open-campaigns"]')).not.toBeNull(),
  );
  required(app, '[data-action="open-campaigns"]').click();
  await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
  await vi.waitFor(() =>
    expect(app.querySelector('[data-action="select-campaign"]')).not.toBeNull(),
  );
}

// The cross-campaign list loads asynchronously: wait for a card or for a state panel.
async function openMyRuns(app: HTMLElement): Promise<void> {
  await vi.waitFor(() =>
    expect(app.querySelector('[data-action="open-runs"]')).not.toBeNull(),
  );
  required(app, '[data-action="open-runs"]').click();
  await vi.waitFor(() => expect(app.dataset.view).toBe('my-runs'));
  await vi.waitFor(() =>
    expect(
      app.querySelector(
        '[data-role="run-card"], [data-role="empty-state"], [data-role="no-results"], [data-role="load-error"]',
      ),
    ).not.toBeNull(),
  );
}

// The dashboard loads asynchronously: wait until it leaves the loading state.
async function openStatistics(app: HTMLElement): Promise<void> {
  await vi.waitFor(() =>
    expect(app.querySelector('[data-action="open-statistics"]')).not.toBeNull(),
  );
  required(app, '[data-action="open-statistics"]').click();
  await vi.waitFor(() => expect(app.dataset.view).toBe('statistics'));
  await vi.waitFor(() => {
    const statistics = app.querySelector<HTMLElement>('[data-role="statistics"]');
    expect(statistics).not.toBeNull();
    expect(statistics?.dataset.state).not.toBe('loading');
    expect(['ready', 'empty', 'error']).toContain(statistics?.dataset.state);
  });
}

async function openBackup(app: HTMLElement): Promise<void> {
  await vi.waitFor(() =>
    expect(app.querySelector('[data-action="open-backup"]')).not.toBeNull(),
  );
  required(app, '[data-action="open-backup"]').click();
  await vi.waitFor(() => expect(app.dataset.view).toBe('backup'));
  await vi.waitFor(() => expect(app.querySelector('[data-role="backup"]')).not.toBeNull());
}

describe('App main menu navigation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the campaign selection from Campañas with its trail and Inicio trail control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);

    expect(app.dataset.view).toBe('campaign-selection');
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas']);
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    expect(trailControl(app, 'Campañas')).toBeNull();
  });

  it('returns to the main menu from the campaign selection with focus and scroll reset', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    scrollTo.mockClear();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="breadcrumb"] button')).toHaveLength(0);

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('announces Inicio on the shell live region before and after visiting Campañas', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    const announcement = (): string =>
      (required(app, '[data-role="shell-announcement"]').textContent ?? '').trim();

    expect(announcement()).toBe('Inicio');

    await openCampaignSelection(app);
    expect(announcement()).toBe('Inicio, Campañas');

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(announcement()).toBe('Inicio');
  });

  it('mounts a single campaign selection when Campañas is activated twice', async () => {
    const loadCatalog = vi.fn(async () => [...CATALOG]);
    const app = App(createDeps({ loadCatalog }));
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="open-campaigns"]')).not.toBeNull(),
    );
    const campaigns = required(app, '[data-action="open-campaigns"]');
    campaigns.click();
    campaigns.click();

    await vi.waitFor(() =>
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1),
    );

    expect(loadCatalog).toHaveBeenCalledTimes(1);
    expect(app.querySelectorAll('[data-role="view-content"] > *')).toHaveLength(1);
  });

  it('does not create history entries while navigating from the menu to campaigns and back to Inicio', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(pushState).not.toHaveBeenCalled();
  });
});

describe('App backup navigation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the backup view with heading, trail, Inicio trail control and focus', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openBackup(app);

    expect(app.dataset.view).toBe('backup');
    await vi.waitFor(() =>
      expect(trailLabels(app)).toEqual(['Inicio', 'Copia de seguridad']),
    );
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const backup = required(app, '[data-role="backup"]');
    const headings = Array.from(backup.querySelectorAll('h1'));
    expect(headings).toHaveLength(1);
    expect((headings[0]?.textContent ?? '').trim()).toBe('Copia de seguridad');

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('returns to the main menu from the backup view with the Inicio trail control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openBackup(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
  });

  it('mounts a single backup view when Copia de seguridad is activated twice in the same tick', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="open-backup"]')).not.toBeNull(),
    );
    const entry = required(app, '[data-action="open-backup"]');
    entry.click();
    entry.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('backup'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="backup"]')).not.toBeNull());

    expect(app.querySelectorAll('[data-role="backup"]')).toHaveLength(1);
    expect(app.querySelectorAll('[data-role="view-content"] > *')).toHaveLength(1);
  });

  it('discards a pending import preview when navigating to the main menu through Inicio without writing', async () => {
    const initialRun = seededCampaignRun();
    const repository = new InMemoryRunRepository([initialRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const app = App(createDeps({ repository }));
    mounted = app;
    document.body.append(app);

    await openBackup(app);

    const newRun = makeValidRun({ runId: '001-CAPP-JUSTICE-001' });
    const backupText = encodeBackup([newRun], '2026-11-20T12:00:00.000Z');
    const file = new File([backupText], 'backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => backupText });
    const input = required(app, '[data-role="backup-file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="import-preview"]')).not.toBeNull(),
    );

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(app.querySelector('[data-role="import-preview"]')).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    const stored = await repository.getAll();
    expect(stored).toEqual([initialRun]);
    expect(stored.some((run) => run.runId === newRun.runId)).toBe(false);
  });
});

describe('App backup data protection', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the status block and triggers one persistence request on open with persisted runs', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-12-21',
      persistenceRequested: false,
    });
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => false,
      persist: async () => true,
    });
    const app = App(createDeps({ metadata, storageProtection }));
    mounted = app;
    document.body.append(app);

    await openBackup(app);

    const backup = required(app, '[data-role="backup"]');
    const status = required(backup, '[data-role="backup-status"]');
    expect(textOf(required(status, 'h2'))).toBe('Protección de los datos');
    await vi.waitFor(() =>
      expect(textOf(required(status, '[data-field="last-export"]'))).toBe(
        'Última copia de seguridad: 2026-12-21',
      ),
    );
    await vi.waitFor(() =>
      expect(textOf(required(status, '[data-field="storage-protection"]'))).toBe(
        PROTECTION_GRANTED,
      ),
    );
    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
  });

  it('opens the status block without requesting when there are zero runs', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => false,
      persist: async () => true,
    });
    const app = App(
      createDeps({
        repository: new InMemoryRunRepository([]),
        metadata,
        storageProtection,
      }),
    );
    mounted = app;
    document.body.append(app);

    await openBackup(app);

    const backup = required(app, '[data-role="backup"]');
    const status = required(backup, '[data-role="backup-status"]');
    await vi.waitFor(() =>
      expect(textOf(required(status, '[data-field="storage-protection"]'))).toBe(
        PROTECTION_NOT_GRANTED,
      ),
    );
    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('triggers the single persistence request after a successful import write', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => false,
      persist: async () => true,
    });
    const app = App(
      createDeps({
        repository: new InMemoryRunRepository([]),
        metadata,
        storageProtection,
      }),
    );
    mounted = app;
    document.body.append(app);

    await openBackup(app);
    const importedRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const backupText = encodeBackup([importedRun], '2026-11-20T12:00:00.000Z');
    const file = new File([backupText], 'backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => backupText });
    const input = required(app, '[data-role="backup-file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="import-preview"]')).not.toBeNull(),
    );
    required(app, '[data-action="confirm-import"]').click();

    await vi.waitFor(() =>
      expect(textOf(required(app, '[data-role="backup-feedback"]'))).toBe(
        'Importación completada: 1 importadas, 0 ignoradas y 0 descartadas.',
      ),
    );
    await vi.waitFor(() => expect(requestPersist).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(metadata.read()).resolves.toEqual({ persistenceRequested: true }));
  });
});

describe('App my runs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens my runs from the main menu with its trail, heading, card and focus', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);

    expect(app.dataset.view).toBe('my-runs');
    expect(trailLabels(app)).toEqual(['Inicio', 'Mis partidas']);
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');

    const headings = Array.from(app.querySelectorAll('h1'));
    expect(headings).toHaveLength(1);
    expect((headings[0]?.textContent ?? '').trim()).toBe('Mis partidas');

    const card = required(app, '[data-role="run-card"]');
    expect(
      (required(card, '[data-field="campaign-name"]').textContent ?? '').trim(),
    ).toBe('La Tiranía de Cráneo Rojo');

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('returns to the main menu from my runs with the Inicio trail control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
  });

  it('mounts a single my runs view when the entry is activated twice in the same tick', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="open-runs"]')).not.toBeNull(),
    );
    const runs = required(app, '[data-action="open-runs"]');
    runs.click();
    runs.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('my-runs'));
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="run-card"]')).not.toBeNull(),
    );

    expect(app.querySelectorAll('[data-role="my-runs"]')).toHaveLength(1);
    expect(app.querySelectorAll('[data-role="view-content"] > *')).toHaveLength(1);
  });

  it('resets both filters when the view is reopened from the main menu', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);
    const completedFilter = required(
      app,
      '[data-role="status-filter"] input[type="checkbox"][value="COMPLETED"]',
    ) as HTMLInputElement;
    completedFilter.checked = true;
    completedFilter.dispatchEvent(new Event('change', { bubbles: true }));

    await vi.waitFor(() =>
      expect(required(app, '[data-role="my-runs"]').dataset.state).toBe('no-results'),
    );
    expect((required(app, '[data-action="clear-filters"]').textContent ?? '').trim()).toBe(
      'Limpiar filtros',
    );

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();
    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));

    await openMyRuns(app);

    expect(
      required(app, '[data-role="run-filter-panel"]').querySelectorAll(
        'input[type="checkbox"]:checked',
      ),
    ).toHaveLength(0);
    expect(required(app, '[data-role="my-runs"]').dataset.state).toBe('ready');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="run-card"]')).not.toBeNull(),
    );
  });

  it('enters a run and returns to that campaign run list through the campaign trail level', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);
    required(app, '[data-action="enter"]').click();

    expect(app.dataset.view).toBe('run-detail');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull(),
    );
    expect(trailLabels(app)).toEqual([
      'Inicio',
      'Campañas',
      'La Tiranía de Cráneo Rojo',
      'Partida',
    ]);

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    expect(campaignLevel?.dataset.destination).toBe('run-selection');
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() =>
      expect(trailLabels(app)).toEqual(['Inicio', 'Campañas', 'La Tiranía de Cráneo Rojo']),
    );
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="run-card"]')).not.toBeNull(),
    );
  });

  it('opens the campaign selection from the empty state', async () => {
    const app = App(createDeps({ repository: new InMemoryRunRepository([]) }));
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="empty-state"]')).not.toBeNull(),
    );

    required(app, '[data-role="my-runs"] [data-action="open-campaigns"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas']);
  });

  it('resets the scroll and creates no history entries when reopening my runs', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const pushState = vi.spyOn(window.history, 'pushState');
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();
    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));

    await openMyRuns(app);

    await vi.waitFor(() =>
      expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' }),
    );
    expect(pushState).not.toHaveBeenCalled();
  });
});

describe('App statistics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the dashboard from the main menu with trail, heading, sections and focus', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openStatistics(app);

    expect(app.dataset.view).toBe('statistics');
    expect(trailLabels(app)).toEqual(['Inicio', 'Estadísticas']);
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    expect(trailControl(app, 'Estadísticas')).toBeNull();

    const headings = Array.from(app.querySelectorAll('h1'));
    expect(headings).toHaveLength(1);
    expect((headings[0]?.textContent ?? '').trim()).toBe('Estadísticas');

    const statistics = required(app, '[data-role="statistics"]');
    const sectionHeadings = Array.from(statistics.querySelectorAll('h2')).map((heading) =>
      (heading.textContent ?? '').trim(),
    );
    expect(sectionHeadings).toHaveLength(7);
    expect(sectionHeadings.every((label) => label !== '')).toBe(true);
    expect(new Set(sectionHeadings).size).toBe(7);

    expect(app.querySelectorAll('select')).toHaveLength(0);
    expect(app.querySelectorAll('input')).toHaveLength(0);
    expect(app.querySelector('[data-role="filter-bar"]')).toBeNull();

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('returns to the main menu from statistics with the Inicio trail control', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openStatistics(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
  });

  it('mounts a single statistics view when the entry is activated twice in the same tick', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="open-statistics"]')).not.toBeNull(),
    );
    const statisticsEntry = required(app, '[data-action="open-statistics"]');
    statisticsEntry.click();
    statisticsEntry.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('statistics'));
    await vi.waitFor(() =>
      expect(
        app.querySelector<HTMLElement>('[data-role="statistics"]')?.dataset.state,
      ).not.toBe('loading'),
    );

    expect(app.querySelectorAll('[data-role="statistics"]')).toHaveLength(1);
    expect(app.querySelectorAll('[data-role="view-content"] > *')).toHaveLength(1);
  });

  it('opens the campaign selection from the statistics empty state', async () => {
    const app = App(createDeps({ repository: new InMemoryRunRepository([]) }));
    mounted = app;
    document.body.append(app);

    await openStatistics(app);
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="empty-state"]')).not.toBeNull(),
    );

    required(app, '[data-role="statistics"] [data-action="open-campaigns"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas']);
  });

  it('resets the scroll and creates no history entries when reopening statistics', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const pushState = vi.spyOn(window.history, 'pushState');
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openStatistics(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();
    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));

    await openStatistics(app);

    await vi.waitFor(() =>
      expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' }),
    );
    expect(pushState).not.toHaveBeenCalled();
  });

  it('keeps the my runs return path intact after visiting statistics', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);
    const runsInicio = trailControl(app, 'Inicio');
    expect(runsInicio).not.toBeNull();
    expect((runsInicio?.textContent ?? '').trim()).toBe('Inicio');
    runsInicio?.click();
    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));

    await openStatistics(app);
    const statisticsInicio = trailControl(app, 'Inicio');
    expect(statisticsInicio).not.toBeNull();
    expect((statisticsInicio?.textContent ?? '').trim()).toBe('Inicio');
    statisticsInicio?.click();
    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));

    await openMyRuns(app);
    await vi.waitFor(() =>
      expect(app.querySelectorAll('[data-role="run-card"]')).toHaveLength(1),
    );

    expect(app.dataset.view).toBe('my-runs');
    expect(
      required(app, '[data-role="run-filter-panel"]').querySelectorAll(
        'input[type="checkbox"]:checked',
      ),
    ).toHaveLength(0);
  });
});

describe('App navigation shell return paths', () => {
  it('renders the main menu as the root view with no activatable trail level', () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    expect(app.dataset.view).toBe('main-menu');
    expect(navigationShell(app)).not.toBeNull();
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="breadcrumb"] button')).toHaveLength(0);
    expect(app.querySelectorAll('[data-role="breadcrumb"] [data-destination]')).toHaveLength(0);
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const headings = Array.from(app.querySelectorAll('h1'));
    expect(headings).toHaveLength(1);
    expect((headings[0]?.textContent ?? '').trim()).toBe(
      'Rastreador de Campañas de Marvel Champions',
    );

    const entries = Array.from(app.querySelectorAll<HTMLElement>('[data-action]'));
    expect(entries.map((entry) => entry.dataset.action)).toEqual([
      'open-runs',
      'open-statistics',
      'open-campaigns',
      'open-backup',
    ]);

    for (const action of ['open-runs', 'open-statistics', 'open-campaigns', 'open-backup']) {
      const entry = required(app, `[data-action="${action}"]`) as HTMLButtonElement;
      expect(['false', null]).toContain(entry.getAttribute('aria-disabled'));
      expect(entry.disabled).toBe(false);
      expect((entry.textContent ?? '').trim()).not.toContain('Próximamente');
    }
  });

  it('returns from the run list to the campaign root through the Campañas trail level', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    expect(trailLabels(app)).toContain('La Tiranía de Cráneo Rojo');

    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    expect(campanas?.dataset.destination).toBe('campaign-selection');
    campanas?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() =>
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1),
    );
  });

  it('returns from the run detail to the same run list through the campaign trail level', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();

    expect(app.dataset.view).toBe('run-detail');
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const labels = trailLabels(app);
    expect(labels[labels.length - 1]).toBe('Partida');
    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    expect(campaignLevel?.dataset.destination).toBe('run-selection');

    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(trailLabels(app)).toContain('La Tiranía de Cráneo Rojo');
  });

  it('keeps run creation on a shell trail with activatable ancestors and cancels to the run list', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    required(app, '[data-action="new-run"]').click();

    expect(app.dataset.view).toBe('run-creation');
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    expect(navigationShell(app)).not.toBeNull();
    const labels = trailLabels(app);
    expect(labels).toEqual([
      'Inicio',
      'Campañas',
      'La Tiranía de Cráneo Rojo',
      'Nueva partida',
    ]);
    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect(inicio?.dataset.destination).toBe('main-menu');
    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    expect(campanas?.dataset.destination).toBe('campaign-selection');
    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    expect(campaignLevel?.dataset.destination).toBe('run-selection');
    expect(trailControl(app, 'Nueva partida')).toBeNull();
    expect(app.querySelector('[data-action="back"]')).toBeNull();
    expect(app.querySelector('[data-action="cancel"]')).not.toBeNull();

    required(app, '[data-action="cancel"]').click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
  });

  it('keeps one campaign card and one shell when Campañas is activated twice in the same tick', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    campanas?.click();
    campanas?.click();

    await vi.waitFor(() => {
      expect(app.dataset.view).toBe('campaign-selection');
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1);
    });
    expect(app.querySelectorAll('[data-role="navigation-shell"]')).toHaveLength(1);
  });

  it('keeps a single menu transition when Inicio is activated twice in the same tick from the campaign selection', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    inicio?.click();
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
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

    await openCampaignSelection(app);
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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
  });

  it('moves focus to the content region when the player returns to the run selection', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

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

    await openCampaignSelection(app);
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
    scrollTo.mockClear();

    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    const callsBeforeNavigation = scrollTo.mock.calls.length;

    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    campanas?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() =>
      expect(scrollTo.mock.calls.length).toBeGreaterThan(callsBeforeNavigation),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });

    scrollTo.mockRestore();
  });

  it('resets the run list to the default sort when the player returns from a run detail', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="sort-field"]')).not.toBeNull());

    setControlValue(required(app, '[data-role="sort-field"]'), 'hero');
    expect((required(app, '[data-role="sort-field"]') as HTMLSelectElement).value).toBe('hero');

    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());

    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas']);

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect(inicio?.dataset.destination).toBe('main-menu');
    expect(trailControl(app, 'Campañas')).toBeNull();
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
  });

  it('keeps the trail navigation available on a run detail load error', async () => {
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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="error-state"]')).not.toBeNull());

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

    expect(app.dataset.view).toBe('run-selection');
  });

  it('keeps the trail navigation available when the run detail is not found', async () => {
    const repository: RunRepository = {
      get: async () => undefined,
      getAll: async () => [seededCampaignRun()],
      put: async () => undefined,
      delete: async () => undefined,
    };
    const app = App(createDeps({ repository }));
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="not-found-state"]')).not.toBeNull(),
    );

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });
});

describe('App navigation shell state coverage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores a repeated campaign trail activation while the run list is still loading', async () => {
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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();
    campaignLevel?.click();

    expect(app.dataset.view).toBe('run-selection');

    releaseThirdCatalog();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(app.querySelectorAll('[data-role="run-card"]')).toHaveLength(1);
    expect(app.querySelectorAll('[data-role="navigation-shell"]')).toHaveLength(1);
  });

  it('keeps trail navigation on an unsupported run detail', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const deps = createDeps({
      loadCatalog: vi.fn(async () => [
        ...CATALOG,
        {
          campaignId: '099',
          campaignSpanishName: 'Campaña desconocida',
          coverUrl: '/campaigns/099/cover.webp',
        },
      ]),
      repository: new InMemoryRunRepository([makeValidRun({ campaignId: '099' })]),
    });
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    await vi.waitFor(() =>
      expect(app.querySelector('[data-action="select-campaign"][data-campaign-id="099"]')).not.toBeNull(),
    );
    required(app, '[data-action="select-campaign"][data-campaign-id="099"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="unsupported-state"]')).not.toBeNull(),
    );
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const campaignLevel = trailControl(app, 'Campaña desconocida');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('keeps trail navigation on an inconsistent run detail', async () => {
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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="inconsistent-state"]')).not.toBeNull(),
    );
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
  });

  it('keeps the Campañas trail control on an empty run list', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps({ repository: new InMemoryRunRepository([]) }));
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="empty-state"]')).not.toBeNull());
    expect(app.querySelector('[data-action="back"]')).toBeNull();

    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    expect(campanas?.dataset.destination).toBe('campaign-selection');
    campanas?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
  });

  it('keeps the Campañas trail control while the run list is still loading', async () => {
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

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-skeleton"]')).not.toBeNull());

    expect(app.dataset.view).toBe('run-selection');
    expect(app.querySelector('[data-action="back"]')).toBeNull();
    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    expect(campanas?.dataset.destination).toBe('campaign-selection');
    campanas?.click();

    expect(app.dataset.view).toBe('campaign-selection');
    await vi.waitFor(() => expect(app.querySelector('[data-role="campaign-card"]')).not.toBeNull());
    expect(app.querySelector('[data-role="run-card"]')).toBeNull();

    resolveAllRuns([]);
  });
});

describe('App trail navigation destinations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function openSeededRunDetail(app: HTMLElement): Promise<void> {
    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="scenario-row"]')).not.toBeNull());
  }

  function announcementText(app: HTMLElement): string {
    return (required(app, '[data-role="shell-announcement"]').textContent ?? '').trim();
  }

  it('shows the same campaign run selection when the campaign level is activated from the run detail', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openSeededRunDetail(app);
    expect(app.dataset.view).toBe('run-detail');
    expect(app.querySelector('[data-action="back"]')).toBeNull();
    expect(trailLabels(app)).toEqual([
      'Inicio',
      'Campañas',
      'La Tiranía de Cráneo Rojo',
      'Partida',
    ]);
    scrollTo.mockClear();

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    expect((campaignLevel?.textContent ?? '').trim()).toBe('La Tiranía de Cráneo Rojo');
    expect(campaignLevel?.dataset.destination).toBe('run-selection');
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas', 'La Tiranía de Cráneo Rojo']);
    expect(app.querySelector('[data-action="back"]')).toBeNull();
    expect(announcementText(app)).toBe('Inicio, Campañas, La Tiranía de Cráneo Rojo');
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('shows the campaign selection when Campañas is activated from the run detail', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openSeededRunDetail(app);
    scrollTo.mockClear();

    const campanas = trailControl(app, 'Campañas');
    expect(campanas).not.toBeNull();
    expect((campanas?.textContent ?? '').trim()).toBe('Campañas');
    expect(campanas?.dataset.destination).toBe('campaign-selection');
    campanas?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('campaign-selection'));
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas']);
    await vi.waitFor(() =>
      expect(app.querySelectorAll('[data-role="campaign-card"]')).toHaveLength(1),
    );
    expect(announcementText(app)).toBe('Inicio, Campañas');
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('shows the main menu when Inicio is activated from the run detail', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openSeededRunDetail(app);
    scrollTo.mockClear();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="breadcrumb"] button')).toHaveLength(0);
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
    expect(announcementText(app)).toBe('Inicio');
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('discards the run creation form and shows the same campaign run selection when the campaign level is activated', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const deps = createDeps();
    const app = App(deps);
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    required(app, '[data-action="new-run"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );
    setControlValue(required(app, '[data-field="player-name"]'), 'Ana');
    scrollTo.mockClear();

    const campaignLevel = trailControl(app, 'La Tiranía de Cráneo Rojo');
    expect(campaignLevel).not.toBeNull();
    expect(campaignLevel?.dataset.destination).toBe('run-selection');
    campaignLevel?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('run-selection'));
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-card"]')).not.toBeNull());
    expect(app.querySelector('[data-role="creation-heading"]')).toBeNull();
    expect(trailLabels(app)).toEqual(['Inicio', 'Campañas', 'La Tiranía de Cráneo Rojo']);
    expect(announcementText(app)).toBe('Inicio, Campañas, La Tiranía de Cráneo Rojo');
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(await deps.repository.getAll()).toHaveLength(1);
  });

  it('shows the main menu when Inicio is activated from the campaign selection', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    scrollTo.mockClear();

    const inicio = trailControl(app, 'Inicio');
    expect(inicio).not.toBeNull();
    expect((inicio?.textContent ?? '').trim()).toBe('Inicio');
    expect(inicio?.dataset.destination).toBe('main-menu');
    inicio?.click();

    await vi.waitFor(() => expect(app.dataset.view).toBe('main-menu'));
    expect(trailLabels(app)).toEqual(['Inicio']);
    expect(trailControl(app, 'Inicio')).toBeNull();
    expect(app.querySelectorAll('[data-role="main-menu"]')).toHaveLength(1);
    expect(announcementText(app)).toBe('Inicio');
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(app.querySelector('[data-role="view-content"]')),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });
});

describe('campaign banner consistency', () => {
  const campaignName = 'La Tiranía de Cráneo Rojo';

  function expectCampaignBanner(app: HTMLElement): void {
    const header = required(app, '[data-role="campaign-header"]');
    const cover = required(header, 'img[data-role="campaign-header-cover"]');
    expect(cover.getAttribute('src')).toMatch(/\/campaigns\/001\/cover\.webp$/);
    expect(cover.getAttribute('alt')).toBe(campaignName);
    expect((required(header, '[data-role="campaign-header-name"]').textContent ?? '').trim()).toBe(
      campaignName,
    );
    expect(header.querySelector('[data-role="campaign-header-cover-placeholder"]')).toBeNull();
  }

  it('renders the same campaign banner in run detail from the campaign flow', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="enter"]')).not.toBeNull());
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-summary"]')).not.toBeNull());

    expectCampaignBanner(app);
  });

  it('renders the same campaign banner in run detail from Mis partidas', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openMyRuns(app);
    required(app, '[data-action="enter"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-role="run-summary"]')).not.toBeNull());

    expectCampaignBanner(app);
  });

  it('renders the same campaign banner in run creation', async () => {
    const app = App(createDeps());
    mounted = app;
    document.body.append(app);

    await openCampaignSelection(app);
    required(app, '[data-action="select-campaign"]').click();
    await vi.waitFor(() => expect(app.querySelector('[data-action="new-run"]')).not.toBeNull());
    required(app, '[data-action="new-run"]').click();
    await vi.waitFor(() =>
      expect(app.querySelector('[data-role="creation-heading"]')).not.toBeNull(),
    );

    expectCampaignBanner(app);
  });
});
