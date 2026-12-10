import type { HeroAspect } from '../domain/campaign-run';
import { MAX_RUN_ID_SEQUENCE, parseRunId } from '../domain/run-id';

export class RunIdSequenceExhaustedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RunIdSequenceExhaustedError';
  }
}

export interface RunIdCounterStore {
  reserve(campaignId: string, heroeId: string, aspect: HeroAspect): Promise<number>;
  observe(runIds: readonly string[]): Promise<void>;
}

export function counterKey(campaignId: string, heroeId: string, aspect: HeroAspect): string {
  return `${campaignId}-${heroeId}-${aspect}`;
}

export function collectObservedSequences(runIds: readonly string[]): Map<string, number> {
  const sequences = new Map<string, number>();

  for (const runId of runIds) {
    const parts = parseRunId(runId);
    if (parts === null) {
      continue;
    }

    const combination = counterKey(parts.campaignId, parts.heroeId, parts.aspect);
    const observed = sequences.get(combination) ?? 0;
    if (parts.sequence > observed) {
      sequences.set(combination, parts.sequence);
    }
  }

  return sequences;
}

export class InMemoryRunIdCounterStore implements RunIdCounterStore {
  private readonly counters = new Map<string, number>();

  constructor(initial: Readonly<Record<string, number>> = {}) {
    for (const [combination, sequence] of Object.entries(initial)) {
      this.counters.set(combination, sequence);
    }
  }

  async reserve(campaignId: string, heroeId: string, aspect: HeroAspect): Promise<number> {
    const combination = counterKey(campaignId, heroeId, aspect);
    const current = this.counters.get(combination) ?? 0;

    if (current >= MAX_RUN_ID_SEQUENCE) {
      this.counters.set(combination, MAX_RUN_ID_SEQUENCE);
      throw new RunIdSequenceExhaustedError(`The run id sequence for ${combination} is exhausted.`);
    }

    const sequence = current + 1;
    this.counters.set(combination, sequence);
    return sequence;
  }

  async observe(runIds: readonly string[]): Promise<void> {
    for (const [combination, observed] of collectObservedSequences(runIds)) {
      const current = this.counters.get(combination) ?? 0;
      if (observed > current) {
        this.counters.set(combination, observed);
      }
    }
  }
}
