import { ACTIVE_CAMPAIGN_IDS } from './features/campaign-registry/domain/campaign-ids';
import { loadCatalog } from './features/campaign-selection/data/campaign-catalog-repository';
import type { CampaignCatalogEntry } from './features/campaign-selection/domain/campaign-catalog';
import { createCampaignSelectionScreen } from './features/campaign-selection/ui/campaign-selection-screen';
import { createMainMenuScreen } from './features/main-menu/ui/main-menu-screen';
import { createMyRunsScreen } from './features/my-runs/ui/my-runs-screen';
import { createRunDetailScreen } from './features/campaign-run-detail/ui/run-detail-screen';
import type { RunDetailScreen } from './features/campaign-run-detail/ui/run-detail-screen';
import { createRunSelectionScreen } from './features/campaign-run-selection/ui/run-selection-screen';
import { createRunCreationScreen } from './features/campaign-run-creation/ui/run-creation-screen';
import { createStatisticsScreen } from './features/statistics/ui/statistics-screen';
import { HERO_CATALOG } from './features/campaign-run-detail/data/hero-catalog';
import { getCampaignScenarioDefinitions } from './features/campaign-registry/domain/campaign-scenarios';
import type { ShellView, TrailDestination } from './features/navigation-shell/domain/trail';
import { createNavigationShell } from './features/navigation-shell/ui/navigation-shell';
import { IndexedDbLocalMetadataRepository } from './features/run-lifecycle/data/indexeddb-local-metadata';
import { IndexedDbRunRepository } from './features/run-lifecycle/data/indexeddb-run-repository';
import { IndexedDbRunIdCounterStore } from './features/run-lifecycle/data/indexeddb-run-id-counter';
import type { LocalMetadataRepository } from './features/run-lifecycle/data/local-metadata';
import type { RunIdCounterStore } from './features/run-lifecycle/data/run-id-counter';
import { notifyingRunRepository } from './features/run-lifecycle/data/notifying-run-repository';
import { persistentStorageRunRepository } from './features/run-lifecycle/data/persistent-storage-run-repository';
import { requestPersistentStorageAfterWrite } from './features/run-lifecycle/data/persistence-policy';
import type { RunRepository } from './features/run-lifecycle/data/run-repository';
import { createBrowserStorageProtection } from './features/run-lifecycle/data/storage-protection';
import type { StorageProtection } from './features/run-lifecycle/data/storage-protection';
import { createTabSync } from './features/run-lifecycle/data/tab-sync';
import type { TabSync } from './features/run-lifecycle/data/tab-sync';
import type { CampaignRun } from './features/run-lifecycle/domain/campaign-run';
import { createBackupScreen } from './features/run-lifecycle/ui/backup-screen';
import { localDateStamp } from './features/run-lifecycle/domain/local-date';

export interface AppDeps {
  loadCatalog: () => Promise<CampaignCatalogEntry[]>;
  repository: RunRepository;
  counters: RunIdCounterStore;
  today: string;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
  tabSync: TabSync;
  metadata: LocalMetadataRepository;
  storageProtection: StorageProtection;
}

type AppView = ShellView;

// A blank display name is treated as unknown so it never reaches the trail.
function trimmedName(value: string | undefined): string | undefined {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? undefined : trimmed;
}

function resolveDeps(overrides: Partial<AppDeps>): AppDeps {
  const tabSync = overrides.tabSync ?? createTabSync();
  const metadata = overrides.metadata ?? new IndexedDbLocalMetadataRepository();
  const storageProtection = overrides.storageProtection ?? createBrowserStorageProtection();
  const repository = persistentStorageRunRepository(
    overrides.repository ?? notifyingRunRepository(new IndexedDbRunRepository(), tabSync),
    () => requestPersistentStorageAfterWrite({ metadata, storageProtection }),
  );
  return {
    loadCatalog: overrides.loadCatalog ?? loadCatalog,
    repository,
    counters: overrides.counters ?? new IndexedDbRunIdCounterStore(),
    today: overrides.today ?? localDateStamp(new Date()),
    confirm: overrides.confirm ?? ((message) => window.confirm(message)),
    notify: overrides.notify ?? ((message) => window.alert(message)),
    tabSync,
    metadata,
    storageProtection,
  };
}

export function App(overrides: Partial<AppDeps> = {}): HTMLElement {
  const deps = resolveDeps(overrides);
  const root = document.createElement('div');
  root.dataset.role = 'app';

  let view: AppView = 'main-menu';
  let campaignId: string | undefined;
  let campaignName: string | undefined;
  let campaignCoverUrl: string | undefined;
  let detailCampaignId: string | undefined;
  let detailRequestId = 0;
  let navigationPending = false;
  let trailPending = false;
  let activeDetail: RunDetailScreen | undefined;

  const shell = createNavigationShell({ onNavigate: handleTrailNavigate });
  root.append(shell.element);

  function clearActiveDetail(): void {
    activeDetail?.dispose();
    activeDetail = undefined;
  }

  function clearCampaignContext(): void {
    clearActiveDetail();
    campaignId = undefined;
    campaignName = undefined;
    campaignCoverUrl = undefined;
    detailCampaignId = undefined;
  }

  async function loadCampaignMetadata(
    id: string,
  ): Promise<{ campaignName?: string; coverUrl?: string }> {
    try {
      const catalog = await deps.loadCatalog();
      const entry = catalog.find((candidate) => candidate.campaignId === id);
      if (entry === undefined) return {};
      return {
        campaignName: trimmedName(entry.campaignSpanishName),
        coverUrl: entry.coverUrl,
      };
    } catch {
      return {};
    }
  }

  function setView(next: AppView): void {
    view = next;
    root.dataset.view = next;
  }

  // Every user-initiated view change starts at the top of the new view.
  function orientToView(): void {
    // `scroll-behavior: smooth` animates the two-argument form, so request an instant reset.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    shell.focusContent();
  }

  function handleTrailNavigate(destination: TrailDestination): void {
    if (navigationPending || trailPending) return;
    // Coalesce repeated activations in the same tick so one press moves one level.
    trailPending = true;
    queueMicrotask(() => {
      trailPending = false;
    });
    if (destination === 'main-menu') {
      showMainMenu();
      return;
    }
    if (destination === 'campaign-selection') {
      showCampaignSelection();
      return;
    }
    const id = detailCampaignId ?? campaignId;
    if (id !== undefined) {
      void showCampaignRuns(id);
    }
  }

  function showMainMenu(orient = true): void {
    clearCampaignContext();
    setView('main-menu');
    shell.setView({ view: 'main-menu' });
    const screen = createMainMenuScreen({
      onSelectRuns: () => showMyRuns(),
      onSelectStatistics: () => showStatistics(),
      onSelectCampaigns: () => showCampaignSelection(),
      onSelectBackup: () => showBackup(),
    });
    shell.content.replaceChildren(screen.element);
    if (orient) orientToView();
  }

  function showCampaignSelection(orient = true): void {
    if (view === 'campaign-selection') return;
    clearActiveDetail();
    campaignName = undefined;
    campaignCoverUrl = undefined;
    detailCampaignId = undefined;
    setView('campaign-selection');
    shell.setView({ view: 'campaign-selection' });
    const screen = createCampaignSelectionScreen({
      loadCatalog: deps.loadCatalog,
      onSelectCampaign: (id) => showCampaignRuns(id),
    });
    shell.content.replaceChildren(screen.element);
    void screen.load();
    if (orient) orientToView();
  }

  function showMyRuns(): void {
    if (view === 'my-runs') return;
    clearCampaignContext();
    setView('my-runs');
    shell.setView({ view: 'my-runs' });
    const screen = createMyRunsScreen({
      repository: deps.repository,
      loadCatalog: deps.loadCatalog,
      onEnterRun: (run, resolvedCampaignName) => {
        void showRunDetail(run, resolvedCampaignName);
      },
      onOpenCampaigns: () => showCampaignSelection(),
    });
    shell.content.replaceChildren(screen.element);
    void screen.load();
    orientToView();
  }

  function showStatistics(): void {
    if (view === 'statistics') return;
    clearCampaignContext();
    setView('statistics');
    shell.setView({ view: 'statistics' });
    const screen = createStatisticsScreen({
      repository: deps.repository,
      loadCatalog: deps.loadCatalog,
      onOpenCampaigns: () => showCampaignSelection(),
    });
    shell.content.replaceChildren(screen.element);
    void screen.load();
    orientToView();
  }

  function showBackup(): void {
    if (view === 'backup') return;
    clearCampaignContext();
    setView('backup');
    shell.setView({ view: 'backup' });
    const screen = createBackupScreen({
      repository: deps.repository,
      counters: deps.counters,
      knownCampaignIds: ACTIVE_CAMPAIGN_IDS,
      today: deps.today,
      metadata: deps.metadata,
      storageProtection: deps.storageProtection,
    });
    shell.content.replaceChildren(screen.element);
    orientToView();
  }

  async function showCampaignRuns(id: string): Promise<void> {
    navigationPending = true;
    try {
      clearActiveDetail();
      detailCampaignId = undefined;
      campaignId = id;
      campaignCoverUrl = undefined;
      setView('run-selection');

      const metadata = await loadCampaignMetadata(id);
      if (view !== 'run-selection' || campaignId !== id) return;

      campaignName = metadata.campaignName;
      campaignCoverUrl = metadata.coverUrl;
      shell.setView({ view: 'run-selection', campaignName: metadata.campaignName });

      const screen = createRunSelectionScreen({
        campaignId: id,
        repository: deps.repository,
        today: deps.today,
        counters: deps.counters,
        onCreateRun: (id) => {
          void showRunCreation(id);
        },
        onEnterRun: (run: CampaignRun) => {
          void showRunDetail(run);
        },
        confirm: deps.confirm,
        notify: deps.notify,
        ...metadata,
      });
      shell.content.replaceChildren(screen.element);
      void screen.load();
      orientToView();
    } finally {
      navigationPending = false;
    }
  }

  async function showRunCreation(id: string): Promise<void> {
    clearActiveDetail();
    campaignId = id;
    campaignCoverUrl = undefined;
    setView('run-creation');

    const metadata = await loadCampaignMetadata(id);
    if (view !== 'run-creation' || campaignId !== id) return;

    campaignName = metadata.campaignName;
    campaignCoverUrl = metadata.coverUrl;
    shell.setView({ view: 'run-creation', campaignName: metadata.campaignName });

    const definitions = getCampaignScenarioDefinitions(id);
    const screen = createRunCreationScreen({
      campaignId: id,
      campaignName: metadata.campaignName,
      coverUrl: metadata.coverUrl,
      today: deps.today,
      heroCatalog: HERO_CATALOG,
      scenarioKeys: definitions?.map((scenario) => scenario.key) ?? [],
      repository: deps.repository,
      counters: deps.counters,
      onCreated: (run) => {
        void showRunDetail(run);
      },
      onCancel: () => {
        void showCampaignRuns(id);
      },
    });
    shell.content.replaceChildren(screen.element);
    void screen.load();
    orientToView();
  }

  async function showRunDetail(
    run: CampaignRun,
    resolvedCampaignName: string | undefined = campaignName,
  ): Promise<void> {
    clearActiveDetail();
    const requestId = ++detailRequestId;
    detailCampaignId = run.campaignId;
    campaignName = resolvedCampaignName;
    setView('run-detail');
    shell.setView({ view: 'run-detail', campaignName });

    // The campaign screen already resolved its banner, so reuse it instead of reloading.
    const metadata =
      campaignId === run.campaignId && campaignCoverUrl !== undefined
        ? { campaignName: resolvedCampaignName, coverUrl: campaignCoverUrl }
        : await loadCampaignMetadata(run.campaignId);

    if (
      requestId !== detailRequestId ||
      view !== 'run-detail' ||
      detailCampaignId !== run.campaignId
    ) {
      return;
    }

    const bannerName = metadata.campaignName ?? resolvedCampaignName;
    if (bannerName !== campaignName) {
      campaignName = bannerName;
      shell.setView({ view: 'run-detail', campaignName: bannerName });
    }

    const screen = createRunDetailScreen({
      runId: run.runId,
      repository: deps.repository,
      today: deps.today,
      notify: deps.notify,
      confirm: deps.confirm,
      tabSync: deps.tabSync,
      campaignName: bannerName,
      coverUrl: metadata.coverUrl,
    });
    activeDetail = screen;
    shell.content.replaceChildren(screen.element);
    void screen.load();
    orientToView();
  }

  showMainMenu(false);
  return root;
}
