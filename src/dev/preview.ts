/**
 * Development-only preview harness. It mounts the selection screens with seeded
 * in-memory data and the two campaign-001 run demos with real IndexedDB
 * persistence. This file is not part of the production entry point.
 */
import { ACTIVE_CAMPAIGN_IDS } from '../features/campaign-selection/domain/campaign-catalog';
import { loadCatalog } from '../features/campaign-selection/data/campaign-catalog-repository';
import { createCampaignSelectionScreen } from '../features/campaign-selection/ui/campaign-selection-screen';
import { makeSortableRuns, makeTwoPlayerRun } from '../features/campaign-run-selection/domain/test-fixtures';
import { createRunSelectionScreen } from '../features/campaign-run-selection/ui/run-selection-screen';
import { createRunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import { IndexedDbRunRepository } from '../features/run-lifecycle/data/indexeddb-run-repository';
import { notifyingRunRepository } from '../features/run-lifecycle/data/notifying-run-repository';
import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import { InMemoryRunIdCounterStore } from '../features/run-lifecycle/data/run-id-counter';
import { createTabSync } from '../features/run-lifecycle/data/tab-sync';
import type { CampaignRun } from '../features/run-lifecycle/domain/campaign-run';
import { mountSeededRunDetail } from './seeded-run-detail';
import { SEED_RUN_IDS } from './seed-run';
import type { SeedRunId } from './seed-run';

type PreviewId =
  | 'campaigns'
  | 'themed'
  | 'neutral'
  | 'empty'
  | 'error'
  | 'detail-one-player'
  | 'detail-four-players'
  | 'detail-004-one-player'
  | 'detail-004-four-players'
  | 'detail-004-reputation'
  | 'detail-002-early'
  | 'detail-002-expert'
  | 'detail-002-terminal'
  | 'detail-003-early'
  | 'detail-003-mid'
  | 'detail-003-terminal'
  | 'detail-005-early'
  | 'detail-005-mid'
  | 'detail-005-terminal'
  | 'detail-006-early'
  | 'detail-006-mid'
  | 'detail-006-terminal'
  | 'detail-008-early'
  | 'detail-008-mid'
  | 'detail-008-terminal'
  | 'detail-010-early'
  | 'detail-010-mid'
  | 'detail-010-terminal'
  | 'detail-007-early'
  | 'detail-007-mid'
  | 'detail-007-terminal';

interface PreviewOption {
  id: PreviewId;
  label: string;
}

const PREVIEW_OPTIONS: readonly PreviewOption[] = [
  { id: 'campaigns', label: 'Campaign selection' },
  { id: 'themed', label: 'Run selection — themed' },
  { id: 'neutral', label: 'Run selection — neutral fallback' },
  { id: 'empty', label: 'Run selection — empty' },
  { id: 'error', label: 'Run selection — load error' },
  { id: 'detail-one-player', label: 'Run detail — 1 player (Expert)' },
  { id: 'detail-four-players', label: 'Run detail — 4 players (Normal)' },
  { id: 'detail-004-one-player', label: 'Run detail 004 — 1 player (Expert)' },
  { id: 'detail-004-four-players', label: 'Run detail 004 — 4 players (Normal)' },
  { id: 'detail-004-reputation', label: 'Run detail 004 — Reputation' },
  { id: 'detail-002-early', label: 'Run detail 002 — Early run' },
  { id: 'detail-002-expert', label: 'Run detail 002 — Expert economy' },
  { id: 'detail-002-terminal', label: 'Run detail 002 — Terminal (LOST)' },
  { id: 'detail-003-early', label: 'Run detail 003 — Early run' },
  { id: 'detail-003-mid', label: 'Run detail 003 — Mid campaign' },
  { id: 'detail-003-terminal', label: 'Run detail 003 — Terminal (COMPLETED)' },
  { id: 'detail-005-early', label: 'Run detail 005 — Early run' },
  { id: 'detail-005-mid', label: 'Run detail 005 — Mid campaign' },
  { id: 'detail-005-terminal', label: 'Run detail 005 — Terminal (COMPLETED)' },
  { id: 'detail-006-early', label: 'Run detail 006 — Early run' },
  { id: 'detail-006-mid', label: 'Run detail 006 — Mid campaign' },
  { id: 'detail-006-terminal', label: 'Run detail 006 — Terminal (COMPLETED)' },
  { id: 'detail-008-early', label: 'Run detail 008 — Early run' },
  { id: 'detail-008-mid', label: 'Run detail 008 — Mid campaign' },
  { id: 'detail-008-terminal', label: 'Run detail 008 — Terminal (COMPLETED)' },
  { id: 'detail-010-early', label: 'Run detail 010 — Early run' },
  { id: 'detail-010-mid', label: 'Run detail 010 — Mid campaign' },
  { id: 'detail-010-terminal', label: 'Run detail 010 — Terminal (COMPLETED)' },
  { id: 'detail-007-early', label: 'Run detail 007 — Early run' },
  { id: 'detail-007-mid', label: 'Run detail 007 — Mid campaign' },
  { id: 'detail-007-terminal', label: 'Run detail 007 — Terminal (COMPLETED)' },
];

const DETAIL_SEEDS: Partial<Record<PreviewId, { campaignId: string; runId: SeedRunId }>> = {
  'detail-one-player': { campaignId: '001', runId: SEED_RUN_IDS.ONE_PLAYER },
  'detail-four-players': { campaignId: '001', runId: SEED_RUN_IDS.FOUR_PLAYERS },
  'detail-004-one-player': { campaignId: '004', runId: SEED_RUN_IDS.CAMPAIGN_004_ONE_PLAYER },
  'detail-004-four-players': { campaignId: '004', runId: SEED_RUN_IDS.CAMPAIGN_004_FOUR_PLAYERS },
  'detail-004-reputation': { campaignId: '004', runId: SEED_RUN_IDS.CAMPAIGN_004_REPUTATION },
  'detail-002-early': { campaignId: '002', runId: SEED_RUN_IDS.CAMPAIGN_002_EARLY },
  'detail-002-expert': { campaignId: '002', runId: SEED_RUN_IDS.CAMPAIGN_002_EXPERT },
  'detail-002-terminal': { campaignId: '002', runId: SEED_RUN_IDS.CAMPAIGN_002_TERMINAL },
  'detail-003-early': { campaignId: '003', runId: SEED_RUN_IDS.CAMPAIGN_003_EARLY },
  'detail-003-mid': { campaignId: '003', runId: SEED_RUN_IDS.CAMPAIGN_003_MID },
  'detail-003-terminal': { campaignId: '003', runId: SEED_RUN_IDS.CAMPAIGN_003_TERMINAL },
  'detail-005-early': { campaignId: '005', runId: SEED_RUN_IDS.CAMPAIGN_005_EARLY },
  'detail-005-mid': { campaignId: '005', runId: SEED_RUN_IDS.CAMPAIGN_005_MID },
  'detail-005-terminal': { campaignId: '005', runId: SEED_RUN_IDS.CAMPAIGN_005_TERMINAL },
  'detail-006-early': { campaignId: '006', runId: SEED_RUN_IDS.CAMPAIGN_006_EARLY },
  'detail-006-mid': { campaignId: '006', runId: SEED_RUN_IDS.CAMPAIGN_006_MID },
  'detail-006-terminal': { campaignId: '006', runId: SEED_RUN_IDS.CAMPAIGN_006_TERMINAL },
  'detail-008-early': { campaignId: '008', runId: SEED_RUN_IDS.CAMPAIGN_008_EARLY },
  'detail-008-mid': { campaignId: '008', runId: SEED_RUN_IDS.CAMPAIGN_008_MID },
  'detail-008-terminal': { campaignId: '008', runId: SEED_RUN_IDS.CAMPAIGN_008_TERMINAL },
  'detail-010-early': { campaignId: '010', runId: SEED_RUN_IDS.CAMPAIGN_010_EARLY },
  'detail-010-mid': { campaignId: '010', runId: SEED_RUN_IDS.CAMPAIGN_010_MID },
  'detail-010-terminal': { campaignId: '010', runId: SEED_RUN_IDS.CAMPAIGN_010_TERMINAL },
  'detail-007-early': { campaignId: '007', runId: SEED_RUN_IDS.CAMPAIGN_007_EARLY },
  'detail-007-mid': { campaignId: '007', runId: SEED_RUN_IDS.CAMPAIGN_007_MID },
  'detail-007-terminal': { campaignId: '007', runId: SEED_RUN_IDS.CAMPAIGN_007_TERMINAL },
};

const previewTabSync = createTabSync();
const persistedRepository = notifyingRunRepository(new IndexedDbRunRepository(), previewTabSync);

class FailingRunRepository extends InMemoryRunRepository {
  override getAll(): Promise<CampaignRun[]> {
    return Promise.reject(new Error('Preview load failure.'));
  }
}

function seedRuns(): CampaignRun[] {
  return [
    ...makeSortableRuns(),
    makeTwoPlayerRun({ runId: 'preview-completed', startDate: '2026-11-18', status: 'COMPLETED' }),
    makeTwoPlayerRun({ runId: 'preview-abandoned', startDate: '2026-11-17', status: 'ABANDONED' }),
    makeTwoPlayerRun({ runId: 'preview-lost', startDate: '2026-11-16', status: 'LOST' }),
  ];
}

async function campaignMetadata(campaignId: string): Promise<{ campaignName: string; coverUrl: string }> {
  const catalog = await loadCatalog();
  const entry = catalog.find((candidate) => candidate.campaignId === campaignId);
  return {
    campaignName: entry?.campaignSpanishName ?? campaignId,
    coverUrl: entry?.coverUrl ?? `/campaigns/${campaignId}/cover.webp`,
  };
}

async function mountInMemoryRunDetail(
  run: CampaignRun,
  host: HTMLElement,
  status: HTMLElement,
  onBack: () => void,
): Promise<{ dispose(): void }> {
  const metadata = await campaignMetadata(run.campaignId);
  const screen = createRunDetailScreen({
    runId: run.runId,
    repository: new InMemoryRunRepository([run]),
    today: new Date().toISOString().slice(0, 10),
    onBack,
    notify: (message) => {
      status.textContent = message;
    },
    confirm: (message) => window.confirm(message),
    tabSync: previewTabSync,
    ...metadata,
  });
  host.replaceChildren(screen.element);
  await screen.load();
  return screen;
}

let activeDetail: { dispose(): void } | undefined;

async function mount(option: PreviewId, campaignId: string, host: HTMLElement, status: HTMLElement): Promise<void> {
  activeDetail?.dispose();
  activeDetail = undefined;
  status.textContent = '';
  host.replaceChildren();

  const detailSeed = DETAIL_SEEDS[option];
  if (detailSeed !== undefined) {
    const detailCampaignId = detailSeed.campaignId;
    const metadata = await campaignMetadata(detailCampaignId);
    const runId = detailSeed.runId;
    const handle = mountSeededRunDetail({
      host,
      status,
      repository: persistedRepository,
      tabSync: previewTabSync,
      runId,
      today: new Date().toISOString().slice(0, 10),
      onBack: () => {
        campaignSelect.value = detailCampaignId;
        show('themed');
      },
      ...metadata,
    });
    activeDetail = handle;
    await handle.load();
    return;
  }

  if (option === 'campaigns') {
    const screen = createCampaignSelectionScreen({
      loadCatalog,
      onSelectCampaign: (id) => console.info('[preview] select campaign', id),
    });
    host.replaceChildren(screen.element);
    await screen.load();
    return;
  }

  const repository =
    option === 'error'
      ? new FailingRunRepository()
      : new InMemoryRunRepository(option === 'empty' ? [] : seedRuns());

  const metadata = await campaignMetadata(campaignId);
  const screen = createRunSelectionScreen({
    campaignId,
    repository,
    today: new Date().toISOString().slice(0, 10),
    counters: new InMemoryRunIdCounterStore(),
    onCreateRun: (id) => console.info('[preview] create run', id),
    onEnterRun: (run) => {
      void mountInMemoryRunDetail(run, host, status, () => show(option)).then((detail) => {
        activeDetail = detail;
      });
    },
    confirm: (message) => window.confirm(message),
    notify: (message) => {
      status.textContent = message;
    },
    ...metadata,
  });
  host.replaceChildren(screen.element);
  await screen.load();
}

const root = document.getElementById('root');
if (root === null) {
  throw new Error('Preview root element is missing.');
}

const toolbar = document.createElement('nav');
toolbar.setAttribute('aria-label', 'Preview scenarios');
toolbar.style.cssText =
  'display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;background:#1F2937;color:#F9FAFB;font-family:system-ui,sans-serif;font-size:14px';

const campaignSelect = document.createElement('select');
campaignSelect.setAttribute('aria-label', 'Preview campaign');
for (const id of ACTIVE_CAMPAIGN_IDS) {
  const choice = document.createElement('option');
  choice.value = id;
  choice.textContent = id;
  campaignSelect.append(choice);
}
toolbar.append(campaignSelect);

const status = document.createElement('div');
status.dataset.role = 'preview-status';
status.setAttribute('aria-live', 'polite');
status.style.cssText =
  'min-height:20px;padding:4px 12px;color:#FCA5A5;font-family:system-ui,sans-serif;font-size:13px';

const host = document.createElement('main');
root.replaceChildren(toolbar, status, host);

const buttons = new Map<PreviewId, HTMLButtonElement>();
let activeOption: PreviewId = 'campaigns';

function show(option: PreviewId): void {
  activeOption = option;
  for (const [id, button] of buttons) {
    button.setAttribute('aria-pressed', String(id === option));
  }
  const campaignId = option === 'neutral' ? '101' : campaignSelect.value;
  void mount(option, campaignId, host, status);
}

for (const option of PREVIEW_OPTIONS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = option.label;
  button.style.cssText =
    'padding:8px 12px;border:1px solid #6B7280;border-radius:6px;background:#374151;color:#F9FAFB;cursor:pointer';
  button.addEventListener('click', () => show(option.id));
  buttons.set(option.id, button);
  toolbar.append(button);
}

campaignSelect.addEventListener('change', () => {
  if (activeOption === 'themed' || activeOption === 'empty' || activeOption === 'error') {
    show(activeOption);
  }
});

show('campaigns');
