import type { HeroAspect } from '../domain/campaign-run';
import { MAX_RUN_ID_SEQUENCE } from '../domain/run-id';
import {
  COUNTER_STORE_NAME,
  CURRENT_STORAGE_VERSION,
  DATABASE_NAME,
  openDatabase,
} from './indexeddb-migrations';
import type { RunIdCounterStore } from './run-id-counter';
import {
  RunIdSequenceExhaustedError,
  collectObservedSequences,
  counterKey,
} from './run-id-counter';

export interface IndexedDbRunIdCounterStoreOptions {
  indexedDb?: IDBFactory;
  name?: string;
  version?: number;
}

interface CounterRecord {
  combination: string;
  sequence: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStoredSequence(value: unknown): number | null {
  if (!isRecord(value)) {
    return null;
  }

  const { sequence } = value;
  return typeof sequence === 'number' && Number.isInteger(sequence) ? sequence : null;
}

function toCounterRecord(value: unknown): CounterRecord | null {
  if (!isRecord(value)) {
    return null;
  }

  const { combination, sequence } = value;
  if (typeof combination !== 'string' || typeof sequence !== 'number' || !Number.isInteger(sequence)) {
    return null;
  }

  return { combination, sequence };
}

export class IndexedDbRunIdCounterStore implements RunIdCounterStore {
  private readonly indexedDb: IDBFactory;
  private readonly name: string;
  private readonly version: number;

  constructor(options: IndexedDbRunIdCounterStoreOptions = {}) {
    this.indexedDb = options.indexedDb ?? globalThis.indexedDB;
    this.name = options.name ?? DATABASE_NAME;
    this.version = options.version ?? CURRENT_STORAGE_VERSION;
  }

  reserve(campaignId: string, heroeId: string, aspect: HeroAspect): Promise<number> {
    return this.reserveSequence(counterKey(campaignId, heroeId, aspect));
  }

  observe(runIds: readonly string[]): Promise<void> {
    return this.raiseObservedSequences(collectObservedSequences(runIds));
  }

  private async reserveSequence(combination: string): Promise<number> {
    const database = await openDatabase(this.indexedDb, this.name, this.version);

    try {
      return await new Promise<number>((resolve, reject) => {
        const transaction = database.transaction(COUNTER_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(COUNTER_STORE_NAME);
        let reservedSequence: number | null = null;
        let exhausted = false;

        transaction.oncomplete = () => {
          if (reservedSequence !== null) {
            resolve(reservedSequence);
          } else if (exhausted) {
            reject(new RunIdSequenceExhaustedError(`The run id sequence for ${combination} is exhausted.`));
          } else {
            reject(new Error('The IndexedDB counter transaction completed without reserving a sequence.'));
          }
        };
        transaction.onerror = () =>
          reject(transaction.error ?? new Error('The IndexedDB counter transaction failed.'));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error('The IndexedDB counter transaction was aborted.'));

        const request = store.get(combination);
        request.onsuccess = () => {
          const current = readStoredSequence(request.result) ?? 0;
          if (current >= MAX_RUN_ID_SEQUENCE) {
            exhausted = true;
            return;
          }

          const sequence = current + 1;
          try {
            store.put({ combination, sequence } satisfies CounterRecord);
          } catch (error) {
            reject(error instanceof Error ? error : new Error('Failed to store the run id sequence.'));
            return;
          }
          reservedSequence = sequence;
        };
      });
    } finally {
      database.close();
    }
  }

  private async raiseObservedSequences(observed: ReadonlyMap<string, number>): Promise<void> {
    const database = await openDatabase(this.indexedDb, this.name, this.version);

    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(COUNTER_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(COUNTER_STORE_NAME);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error('The IndexedDB counter transaction failed.'));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error('The IndexedDB counter transaction was aborted.'));

        const request = store.getAll();
        request.onsuccess = () => {
          const storedRecords: unknown[] = request.result;
          const stored = new Map<string, number>();

          for (const value of storedRecords) {
            const record = toCounterRecord(value);
            if (record !== null) {
              stored.set(record.combination, record.sequence);
            }
          }

          for (const [combination, sequence] of observed) {
            const current = stored.get(combination) ?? 0;
            if (sequence > current) {
              store.put({ combination, sequence } satisfies CounterRecord);
            }
          }
        };
      });
    } finally {
      database.close();
    }
  }
}
