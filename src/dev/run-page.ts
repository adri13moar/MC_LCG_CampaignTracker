/**
 * Development-only page that mounts the real campaign run detail screen on a
 * seeded run. It has no production entry point and owns no campaign rules.
 */
import { createRunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import type { RunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import type { RunRepository } from '../features/run-lifecycle/data/run-repository';
import type { TabSync } from '../features/run-lifecycle/data/tab-sync';
import {
  DEFAULT_SEED_RUN_ID,
  SEED_RUN_IDS,
  ensureSeedRun,
  seedRunIds,
} from './seed-run';
import type { SeedRunId } from './seed-run';

export interface RunPageDeps {
  root: HTMLElement;
  repository: RunRepository;
  tabSync: TabSync;
  runId: string;
  today: string;
  onBack: () => void;
  confirm?: (message: string) => boolean;
  campaignName?: string;
}

export interface RunPageHandle {
  load(): Promise<void>;
  dispose(): void;
}

const SEED_LABELS: Readonly<Record<SeedRunId, string>> = {
  [SEED_RUN_IDS.DRAFT]: 'Borrador y obligaciones',
  [SEED_RUN_IDS.ALLIES]: 'Aliados rescatados',
  [SEED_RUN_IDS.REVERSION]: 'Reversiones',
  [SEED_RUN_IDS.TERMINAL]: 'Partida terminada',
};

const SEED_ERROR = 'No se pudo preparar la partida de desarrollo.';

export function mountRunPage(deps: RunPageDeps): RunPageHandle {
  deps.root.dataset.role = 'dev-run-page';
  deps.root.replaceChildren();

  const navigation = document.createElement('nav');
  navigation.dataset.role = 'dev-seed-nav';
  const status = document.createElement('div');
  status.dataset.role = 'dev-status';
  status.setAttribute('aria-live', 'polite');
  const host = document.createElement('div');
  host.dataset.role = 'dev-run-detail';
  deps.root.append(navigation, status, host);

  let currentRunId = deps.runId === '' ? DEFAULT_SEED_RUN_ID : deps.runId;
  let activeDetail: RunDetailScreen | undefined;

  for (const seedId of seedRunIds()) {
    const link = document.createElement('a');
    link.href = `?runId=${seedId}`;
    link.dataset.role = 'dev-seed-link';
    link.dataset.runId = seedId;
    link.textContent = SEED_LABELS[seedId];
    link.addEventListener('click', (event) => {
      event.preventDefault();
      currentRunId = seedId;
      void load();
    });
    navigation.append(link);
  }

  function updateNavigation(): void {
    for (const link of navigation.querySelectorAll<HTMLAnchorElement>('[data-role="dev-seed-link"]')) {
      if (link.dataset.runId === currentRunId) {
        link.dataset.active = 'true';
        link.setAttribute('aria-current', 'page');
      } else {
        delete link.dataset.active;
        link.removeAttribute('aria-current');
      }
    }
  }

  async function load(): Promise<void> {
    status.textContent = '';
    activeDetail?.dispose();
    activeDetail = undefined;
    host.replaceChildren();

    try {
      await ensureSeedRun(deps.repository, currentRunId, deps.today);
    } catch {
      status.textContent = SEED_ERROR;
      return;
    }

    const screen = createRunDetailScreen({
      runId: currentRunId,
      repository: deps.repository,
      today: deps.today,
      onBack: deps.onBack,
      notify: (message) => {
        status.textContent = message;
      },
      confirm: deps.confirm ?? ((message) => window.confirm(message)),
      tabSync: deps.tabSync,
      campaignName: deps.campaignName,
    });
    activeDetail = screen;
    host.replaceChildren(screen.element);
    updateNavigation();
    await screen.load();
  }

  return {
    load,
    dispose(): void {
      activeDetail?.dispose();
      activeDetail = undefined;
    },
  };
}
