import type { CampaignRun } from '../domain/campaign-run';
import type { RunRepository } from './run-repository';
import type { TabSync } from './tab-sync';

export function notifyingRunRepository(inner: RunRepository, tabSync: TabSync): RunRepository {
  return {
    get(runId: string): Promise<CampaignRun | undefined> {
      return inner.get(runId);
    },
    getAll(): Promise<CampaignRun[]> {
      return inner.getAll();
    },
    async put(run: CampaignRun): Promise<void> {
      await inner.put(run);
      tabSync.publish();
    },
    async delete(runId: string): Promise<void> {
      await inner.delete(runId);
      tabSync.publish();
    },
  };
}
