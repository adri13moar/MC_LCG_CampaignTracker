import type { CampaignRun } from '../domain/campaign-run';

export interface RunRepository {
  get(runId: string): Promise<CampaignRun | undefined>;
  getAll(): Promise<CampaignRun[]>;
  put(run: CampaignRun): Promise<void>;
  delete(runId: string): Promise<void>;
}

const TRANSIENT_ERROR_NAMES = new Set([
  'AbortError',
  'TransactionInactiveError',
  'InvalidStateError',
  'QuotaExceededError',
  'NetworkError',
]);

function errorName(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const { name } = error as { name?: unknown };
    return typeof name === 'string' ? name : undefined;
  }
  return undefined;
}

export function isTransientError(error: unknown): boolean {
  const name = errorName(error);
  return name !== undefined && TRANSIENT_ERROR_NAMES.has(name);
}

export async function withRetry<T>(operation: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}

export class InMemoryRunRepository implements RunRepository {
  private readonly runs = new Map<string, CampaignRun>();

  constructor(initial: CampaignRun[] = []) {
    for (const run of initial) {
      this.runs.set(run.runId, structuredClone(run));
    }
  }

  async get(runId: string): Promise<CampaignRun | undefined> {
    const run = this.runs.get(runId);
    return run === undefined ? undefined : structuredClone(run);
  }

  async getAll(): Promise<CampaignRun[]> {
    return Array.from(this.runs.values(), (run) => structuredClone(run));
  }

  async put(run: CampaignRun): Promise<void> {
    this.runs.set(run.runId, structuredClone(run));
  }

  async delete(runId: string): Promise<void> {
    this.runs.delete(runId);
  }
}
