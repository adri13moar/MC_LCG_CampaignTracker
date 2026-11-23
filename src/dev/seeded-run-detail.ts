/**
 * Development-only helper that mounts the real campaign run detail screen on a
 * seeded run. Repository and tab sync are injected so tests can use in-memory
 * doubles; the preview page supplies the real IndexedDB implementations.
 */
import { createRunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import type { RunDetailScreen } from '../features/campaign-run-detail/ui/run-detail-screen';
import type { RunRepository } from '../features/run-lifecycle/data/run-repository';
import type { TabSync } from '../features/run-lifecycle/data/tab-sync';
import { ensureSeedRun } from './seed-run';

export interface SeededRunDetailDeps {
  host: HTMLElement;
  status: HTMLElement;
  repository: RunRepository;
  tabSync: TabSync;
  runId: string;
  today: string;
  onBack: () => void;
  confirm?: (message: string) => boolean;
  campaignName?: string;
  coverUrl?: string;
}

export interface SeededRunDetailHandle {
  load(): Promise<void>;
  dispose(): void;
}

const SEED_ERROR = 'No se pudo preparar la partida de desarrollo.';

export function mountSeededRunDetail(deps: SeededRunDetailDeps): SeededRunDetailHandle {
  const detailHost = document.createElement('div');
  detailHost.dataset.role = 'seeded-run-detail';
  deps.host.replaceChildren(detailHost);

  let activeDetail: RunDetailScreen | undefined;

  async function load(): Promise<void> {
    deps.status.textContent = '';
    activeDetail?.dispose();
    activeDetail = undefined;
    detailHost.replaceChildren();

    try {
      await ensureSeedRun(deps.repository, deps.runId, deps.today);
    } catch {
      deps.status.textContent = SEED_ERROR;
      return;
    }

    const screen = createRunDetailScreen({
      runId: deps.runId,
      repository: deps.repository,
      today: deps.today,
      onBack: deps.onBack,
      notify: (message) => {
        deps.status.textContent = message;
      },
      confirm: deps.confirm ?? ((message) => window.confirm(message)),
      tabSync: deps.tabSync,
      campaignName: deps.campaignName,
      coverUrl: deps.coverUrl,
    });
    activeDetail = screen;
    detailHost.replaceChildren(screen.element);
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
