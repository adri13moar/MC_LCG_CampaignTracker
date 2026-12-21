import {
  CURRENT_STORAGE_VERSION,
  DATABASE_NAME,
  METADATA_KEY,
  METADATA_STORE_NAME,
  openDatabase,
} from './indexeddb-migrations';
import type { LocalMetadata, LocalMetadataRepository } from './local-metadata';

export interface IndexedDbLocalMetadataRepositoryOptions {
  indexedDb?: IDBFactory;
  name?: string;
  version?: number;
}

interface StoredMetadataRecord {
  key: string;
  lastBackupDate?: string;
  persistenceRequested?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeMetadata(value: unknown): LocalMetadata {
  if (!isRecord(value)) {
    return { persistenceRequested: false };
  }

  const lastBackupDate = typeof value.lastBackupDate === 'string' ? value.lastBackupDate : undefined;
  const persistenceRequested = value.persistenceRequested === true;
  return lastBackupDate === undefined
    ? { persistenceRequested }
    : { lastBackupDate, persistenceRequested };
}

function encodeMetadata(metadata: LocalMetadata): StoredMetadataRecord {
  return metadata.lastBackupDate === undefined
    ? { key: METADATA_KEY, persistenceRequested: metadata.persistenceRequested }
    : {
        key: METADATA_KEY,
        lastBackupDate: metadata.lastBackupDate,
        persistenceRequested: metadata.persistenceRequested,
      };
}

function toError(error: unknown, fallback: string): Error {
  return error instanceof Error ? error : new Error(fallback);
}

export class IndexedDbLocalMetadataRepository implements LocalMetadataRepository {
  private readonly indexedDb: IDBFactory;
  private readonly name: string;
  private readonly version: number;

  constructor(options: IndexedDbLocalMetadataRepositoryOptions = {}) {
    this.indexedDb = options.indexedDb ?? globalThis.indexedDB;
    this.name = options.name ?? DATABASE_NAME;
    this.version = options.version ?? CURRENT_STORAGE_VERSION;
  }

  async read(): Promise<LocalMetadata> {
    const database = await openDatabase(this.indexedDb, this.name, this.version);

    try {
      return await new Promise<LocalMetadata>((resolve, reject) => {
        const transaction = database.transaction(METADATA_STORE_NAME, 'readonly');
        const store = transaction.objectStore(METADATA_STORE_NAME);
        let metadata: LocalMetadata = { persistenceRequested: false };

        transaction.oncomplete = () => resolve(metadata);
        transaction.onerror = () =>
          reject(toError(transaction.error, 'The IndexedDB metadata transaction failed.'));
        transaction.onabort = () =>
          reject(toError(transaction.error, 'The IndexedDB metadata transaction was aborted.'));

        const request = store.get(METADATA_KEY);
        request.onsuccess = () => {
          metadata = decodeMetadata(request.result);
        };
      });
    } finally {
      database.close();
    }
  }

  recordLastBackup(date: string): Promise<void> {
    return this.update((metadata) => ({ ...metadata, lastBackupDate: date }));
  }

  recordPersistenceRequest(): Promise<void> {
    return this.update((metadata) => ({ ...metadata, persistenceRequested: true }));
  }

  private async update(patch: (metadata: LocalMetadata) => LocalMetadata): Promise<void> {
    const database = await openDatabase(this.indexedDb, this.name, this.version);

    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(METADATA_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(METADATA_STORE_NAME);
        let settled = false;

        const fail = (error: unknown): void => {
          if (settled) return;
          settled = true;
          reject(toError(error, 'The IndexedDB metadata transaction failed.'));
        };

        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        transaction.onerror = () => fail(transaction.error);
        transaction.onabort = () => fail(transaction.error);

        const request = store.get(METADATA_KEY);
        request.onsuccess = () => {
          try {
            const next = patch(decodeMetadata(request.result));
            store.put(encodeMetadata(next));
          } catch (error) {
            fail(error);
            try {
              transaction.abort();
            } catch {
              // The transaction is already finished; the rejection above is authoritative.
            }
          }
        };
      });
    } finally {
      database.close();
    }
  }
}
