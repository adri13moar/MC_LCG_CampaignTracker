import type { CampaignRun } from '../domain/campaign-run';
import { CURRENT_STORAGE_VERSION, DATABASE_NAME, STORE_NAME, openDatabase } from './indexeddb-migrations';
import { withRetry, type RunRepository } from './run-repository';

export interface IndexedDbRunRepositoryOptions {
  indexedDb?: IDBFactory;
  name?: string;
  version?: number;
}

export class IndexedDbRunRepository implements RunRepository {
  private readonly indexedDb: IDBFactory;
  private readonly name: string;
  private readonly version: number;

  constructor(options: IndexedDbRunRepositoryOptions = {}) {
    this.indexedDb = options.indexedDb ?? globalThis.indexedDB;
    this.name = options.name ?? DATABASE_NAME;
    this.version = options.version ?? CURRENT_STORAGE_VERSION;
  }

  get(runId: string): Promise<CampaignRun | undefined> {
    return this.request<CampaignRun | undefined>('readonly', (store) => store.get(runId));
  }

  getAll(): Promise<CampaignRun[]> {
    return this.request<CampaignRun[]>('readonly', (store) => store.getAll());
  }

  put(run: CampaignRun): Promise<void> {
    return withRetry(async () => {
      await this.request<IDBValidKey>('readwrite', (store) => store.put(run));
    });
  }

  delete(runId: string): Promise<void> {
    return withRetry(async () => {
      await this.request<undefined>('readwrite', (store) => store.delete(runId));
    });
  }

  private async request<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest,
  ): Promise<T> {
    const database = await openDatabase(this.indexedDb, this.name, this.version);

    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode);
        const request = operation(transaction.objectStore(STORE_NAME));
        let result: T;

        request.onsuccess = () => {
          result = request.result as T;
        };
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () =>
          reject(transaction.error ?? request.error ?? new Error('The IndexedDB transaction failed.'));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error('The IndexedDB transaction was aborted.'));
      });
    } finally {
      database.close();
    }
  }
}
