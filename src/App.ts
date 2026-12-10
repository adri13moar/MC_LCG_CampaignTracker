import { loadCatalog } from './features/campaign-selection/data/campaign-catalog-repository';
import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import { createCampaignSelectionScreen } from './features/campaign-selection/ui/campaign-selection-screen';
import { createRunDetailScreen } from './features/campaign-run-detail/ui/run-detail-screen';
import type { RunDetailScreen } from './features/campaign-run-detail/ui/run-detail-screen';
import { createRunSelectionScreen } from './features/campaign-run-selection/ui/run-selection-screen';
import { createRunCreationScreen } from './features/campaign-run-creation/ui/run-creation-screen';
import { HERO_CATALOG } from './features/campaign-run-detail/data/hero-catalog';
import { getCampaignScenarioDefinitions } from './features/campaign-run-detail/domain/scenario-definitions';
import { IndexedDbRunRepository } from './features/run-lifecycle/data/indexeddb-run-repository';
import { IndexedDbRunIdCounterStore } from './features/run-lifecycle/data/indexeddb-run-id-counter';
import type { RunIdCounterStore } from './features/run-lifecycle/data/run-id-counter';
import { notifyingRunRepository } from './features/run-lifecycle/data/notifying-run-repository';
import type { RunRepository } from './features/run-lifecycle/data/run-repository';
import { createTabSync } from './features/run-lifecycle/data/tab-sync';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import type { CampaignRun } from './features/run-lifecycle/domain/campaign-run';

export interface AppDeps {
  loadCatalog: () => Promise<CampaignCatalogEntry[]>;
  repository: RunRepository;
  counters: RunIdCounterStore;
  today: string;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
  tabSync: TabSync;
}

type AppView = 'campaign-selection' | 'run-selection' | 'run-creation' | 'run-detail';

function resolveDeps(overrides: Partial<AppDeps>): AppDeps {
  const tabSync = overrides.tabSync ?? createTabSync();
  return {
    loadCatalog: overrides.loadCatalog ?? loadCatalog,
    repository:
      overrides.repository ?? notifyingRunRepository(new IndexedDbRunRepository(), tabSync),
    counters: overrides.counters ?? new IndexedDbRunIdCounterStore(),
    today: overrides.today ?? new Date().toISOString().slice(0, 10),
    confirm: overrides.confirm ?? ((message) => window.confirm(message)),
    notify: overrides.notify ?? ((message) => window.alert(message)),
    tabSync,
  };
}

export function App(overrides: Partial<AppDeps> = {}): HTMLElement {
  const deps = resolveDeps(overrides);
  const root = document.createElement('div');
  root.dataset.role = 'app';

  let view: AppView = 'campaign-selection';
  let campaignId: string | undefined;
  let detailCampaignId: string | undefined;
  let activeDetail: RunDetailScreen | undefined;

  function clearActiveDetail(): void {
    activeDetail?.dispose();
    activeDetail = undefined;
  }

  function setView(next: AppView): void {
    view = next;
    root.dataset.view = next;
  }

  function showCampaignSelection(): void {
    clearActiveDetail();
    root.replaceChildren();
    setView('campaign-selection');
    const screen = createCampaignSelectionScreen({
      loadCatalog: deps.loadCatalog,
      onSelectCampaign: (id) => showCampaignRuns(id),
    });
    root.replaceChildren(screen.element);
    void screen.load();
  }

  async function showCampaignRuns(id: string): Promise<void> {
    clearActiveDetail();
    campaignId = id;
    root.replaceChildren();
    setView('run-selection');

    let metadata: { campaignName?: string; coverUrl?: string } = {};
    try {
      const catalog = await deps.loadCatalog();
      const entry = catalog.find((candidate) => candidate.campaignId === id);
      if (entry !== undefined) {
        metadata = { campaignName: entry.campaignSpanishName, coverUrl: entry.coverUrl };
      }
    } catch {
      metadata = {};
    }
    if (view !== 'run-selection' || campaignId !== id) return;

    const screen = createRunSelectionScreen({
      campaignId: id,
      repository: deps.repository,
      today: deps.today,
      counters: deps.counters,
      onCreateRun: (id) => {
        void showRunCreation(id);
      },
      onEnterRun: (run: CampaignRun) => showRunDetail(run),
      confirm: deps.confirm,
      notify: deps.notify,
      ...metadata,
    });
    root.replaceChildren(screen.element);
    void screen.load();
  }

  async function showRunCreation(id: string): Promise<void> {
    clearActiveDetail();
    campaignId = id;
    root.replaceChildren();
    setView('run-creation');

    let campaignName: string | undefined;
    try {
      const catalog = await deps.loadCatalog();
      campaignName = catalog.find((entry) => entry.campaignId === id)?.campaignSpanishName;
    } catch {
      campaignName = undefined;
    }
    if (view !== 'run-creation' || campaignId !== id) return;

    const definitions = getCampaignScenarioDefinitions(id);
    const screen = createRunCreationScreen({
      campaignId: id,
      campaignName,
      today: deps.today,
      heroCatalog: HERO_CATALOG,
      scenarioKeys: definitions?.map((scenario) => scenario.key) ?? [],
      repository: deps.repository,
      counters: deps.counters,
      onCreated: (run) => showRunDetail(run),
      onCancel: () => {
        void showCampaignRuns(id);
      },
    });
    root.replaceChildren(screen.element);
    void screen.load();
  }

  function showRunDetail(run: CampaignRun): void {
    clearActiveDetail();
    detailCampaignId = run.campaignId;
    root.replaceChildren();
    setView('run-detail');

    const screen = createRunDetailScreen({
      runId: run.runId,
      repository: deps.repository,
      today: deps.today,
      onBack: () => {
        if (detailCampaignId !== undefined) void showCampaignRuns(detailCampaignId);
      },
      notify: deps.notify,
      confirm: deps.confirm,
      tabSync: deps.tabSync,
    });
    activeDetail = screen;
    root.replaceChildren(screen.element);
    void screen.load();
  }

  showCampaignSelection();
  return root;
}
