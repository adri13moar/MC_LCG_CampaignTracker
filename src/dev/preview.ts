/**
 * Development-only preview harness. It mounts the real selection screens with
 * seeded in-memory data so visual checks do not require console snippets.
 * This file is not part of the production entry point.
 */
import { ACTIVE_CAMPAIGN_IDS } from '../features/campaign-selection/domain/campaign-catalog';
import { loadCatalog } from '../features/campaign-selection/data/campaign-catalog-repository';
import { createCampaignSelectionScreen } from '../features/campaign-selection/ui/campaign-selection-screen';
import { makeSortableRuns, makeTwoPlayerRun } from '../features/campaign-run-selection/domain/test-fixtures';
import { createRunSelectionScreen } from '../features/campaign-run-selection/ui/run-selection-screen';
import { createRunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import { createTabSync } from '../features/run-lifecycle/data/tab-sync';
import type { CampaignRun } from '../features/run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../features/run-lifecycle/domain/test-fixtures';

type PreviewId =
  | 'campaigns'
  | 'themed'
  | 'neutral'
  | 'empty'
  | 'error'
  | 'detail-normal'
  | 'detail-expert'
  | 'detail-draft'
  | 'detail-obligations'
  | 'detail-allies'
  | 'detail-reversion';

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
  { id: 'detail-normal', label: 'Run detail — normal' },
  { id: 'detail-expert', label: 'Run detail — Expert' },
  { id: 'detail-draft', label: 'Run detail — upgrade draft' },
  { id: 'detail-obligations', label: 'Run detail — obligations' },
  { id: 'detail-allies', label: 'Run detail — rescued allies' },
  { id: 'detail-reversion', label: 'Run detail — reversion cascade' },
];

const previewTabSync = createTabSync();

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

function detailRun(difficulty: 'NORMAL' | 'EXPERT'): CampaignRun {
  const expertOverrides =
    difficulty === 'EXPERT'
      ? {
          campaignDifficulty: 'EXPERT' as const,
          scenarioDifficulty: 'EXPERT' as const,
          players: [{ playerNumber: 1, ...makeValidExpertPlayer() }],
        }
      : {};

  return makeValidRun({
    runId: `preview-detail-${difficulty.toLowerCase()}`,
    ...expertOverrides,
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
  });
}

function decisionRun(id: Extract<PreviewId, 'detail-draft' | 'detail-obligations' | 'detail-allies' | 'detail-reversion'>): CampaignRun {
  const players = [1, 2].map((playerNumber) => ({
    playerNumber,
    ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp: 6 }),
  }));

  const base = {
    runId: `preview-${id}`,
    playerCount: 2,
    campaignDifficulty: 'EXPERT' as const,
    scenarioDifficulty: 'EXPERT' as const,
    players,
  };

  if (id === 'detail-draft') {
    return makeValidRun({
      ...base,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'] },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
  }

  if (id === 'detail-obligations') {
    return makeValidRun({
      ...base,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
  }

  if (id === 'detail-allies') {
    return makeValidRun({
      ...base,
      players: players.map((player, index) => ({
        ...player,
        rescuedAlly: index === 0 ? ['ELEKTRA'] : [],
      })),
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'CURRENT', rescuedAlliesCount: 1 },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
  }

  return makeValidRun({
    ...base,
    players: players.map((player) => ({
      ...player,
      techUpgrade: 'LASER_CANNON' as const,
      basicUpgrade: { type: 'ATTACK' as const, tier: 'IMPROVED' as const },
      rescuedAlly: ['ELEKTRA' as const],
      obligations: ['ZOLA_ALGORITHM' as const],
    })),
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'] },
      scenario2: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 3 },
      scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 2 },
      scenario4: {
        status: 'SUCCESSFUL',
        hydraPrisonDefeated: true,
        playersEndedInHeroMode: [1, 2],
        playersEngagedWithEnemy: [1],
      },
      scenario5: { status: 'CURRENT' },
    },
  });
}

async function mountRunDetail(
  run: CampaignRun,
  host: HTMLElement,
  onBack: () => void,
): Promise<void> {
  const metadata = await campaignMetadata(run.campaignId);
  const screen = createRunDetailScreen({
    runId: run.runId,
    repository: new InMemoryRunRepository([run]),
    today: new Date().toISOString().slice(0, 10),
    onBack,
    notify: (message) => console.info('[preview]', message),
    confirm: (message) => window.confirm(message),
    tabSync: previewTabSync,
    ...metadata,
  });
  host.replaceChildren(screen.element);
  await screen.load();
}

async function mount(option: PreviewId, campaignId: string, host: HTMLElement): Promise<void> {
  host.replaceChildren();

  if (option === 'detail-normal' || option === 'detail-expert') {
    const difficulty = option === 'detail-expert' ? 'EXPERT' : 'NORMAL';
    await mountRunDetail(detailRun(difficulty), host, () => show('themed'));
    return;
  }

  if (option === 'detail-draft' || option === 'detail-obligations' || option === 'detail-allies' || option === 'detail-reversion') {
    await mountRunDetail(decisionRun(option), host, () => show('detail-expert'));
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

  const metadata = await campaignMetadata(campaignId);
  const repository =
    option === 'error'
      ? new FailingRunRepository()
      : new InMemoryRunRepository(option === 'empty' ? [] : seedRuns());

  const screen = createRunSelectionScreen({
    campaignId,
    repository,
    today: new Date().toISOString().slice(0, 10),
    newRunId: 'preview-new-run',
    onCreateRun: (id) => console.info('[preview] create run', id),
    onEnterRun: (run) => {
      void mountRunDetail(run, host, () => show(option));
    },
    confirm: (message) => window.confirm(message),
    notify: (message) => console.info('[preview]', message),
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

const host = document.createElement('main');
root.replaceChildren(toolbar, host);

const buttons = new Map<PreviewId, HTMLButtonElement>();
let activeOption: PreviewId = 'campaigns';

function show(option: PreviewId): void {
  activeOption = option;
  for (const [id, button] of buttons) {
    button.setAttribute('aria-pressed', String(id === option));
  }
  const campaignId = option === 'neutral' ? '101' : campaignSelect.value;
  void mount(option, campaignId, host);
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
  if (activeOption !== 'campaigns' && activeOption !== 'neutral') {
    show(activeOption);
  }
});

show('campaigns');
