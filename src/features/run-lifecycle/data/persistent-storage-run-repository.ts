import type { CampaignRun } from '../domain/campaign-run';
import type { RunRepository } from './run-repository';

export type PersistentStorageTrigger = () => Promise<void> | void;

function triggerSafely(trigger: PersistentStorageTrigger): void {
  try {
    const result = trigger();
    if (result !== undefined) {
      void Promise.resolve(result).catch(() => undefined);
    }
  } catch {
    // A trigger failure never affects the run write that started it.
  }
}

export function persistentStorageRunRepository(
  inner: RunRepository,
  trigger: PersistentStorageTrigger,
): RunRepository {
  return {
    get(runId: string): Promise<CampaignRun | undefined> {
      return inner.get(runId);
    },
    getAll(): Promise<CampaignRun[]> {
      return inner.getAll();
    },
    async put(run: CampaignRun): Promise<void> {
      await inner.put(run);
      triggerSafely(trigger);
    },
    delete(runId: string): Promise<void> {
      return inner.delete(runId);
    },
  };
}
