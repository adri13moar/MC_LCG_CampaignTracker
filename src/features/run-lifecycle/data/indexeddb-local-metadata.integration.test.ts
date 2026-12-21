import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IndexedDbLocalMetadataRepository } from './indexeddb-local-metadata';
import {
  CURRENT_STORAGE_VERSION,
  METADATA_KEY,
  METADATA_STORE_NAME,
  openDatabase,
} from './indexeddb-migrations';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-local-metadata-${databaseCounter}`;
});

afterEach(() => {
  vi.restoreAllMocks();
});

function createRepository(): IndexedDbLocalMetadataRepository {
  return new IndexedDbLocalMetadataRepository({ indexedDb: indexedDB, name: databaseName });
}

function openRawDatabase(): Promise<IDBDatabase> {
  return openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
}

async function seedRawRecord(value: unknown): Promise<void> {
  const database = await openRawDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(METADATA_STORE_NAME, 'readwrite');
      transaction.objectStore(METADATA_STORE_NAME).put(value);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('Failed to seed the metadata record.'));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('The metadata seed transaction was aborted.'));
    });
  } finally {
    database.close();
  }
}

describe('IndexedDbLocalMetadataRepository', () => {
  it('reads a fresh database as default metadata without writing', async () => {
    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put');

    const metadata = await createRepository().read();

    expect(metadata).toEqual({ persistenceRequested: false });
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('reads missing metadata from an emptied store without writing', async () => {
    const repository = createRepository();
    await repository.recordLastBackup('2026-12-21');
    await repository.recordPersistenceRequest();

    const database = await openRawDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(METADATA_STORE_NAME, 'readwrite');
        transaction.objectStore(METADATA_STORE_NAME).delete(METADATA_KEY);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error('Failed to clear the metadata record.'));
      });
    } finally {
      database.close();
    }

    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put');
    const metadata = await repository.read();

    expect(metadata).toEqual({ persistenceRequested: false });
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('decodes a partial record with defaults without writing', async () => {
    await seedRawRecord({ key: METADATA_KEY, lastBackupDate: '2026-12-21' });
    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put');

    const metadata = await createRepository().read();

    expect(metadata).toEqual({ lastBackupDate: '2026-12-21', persistenceRequested: false });
    expect(putSpy).not.toHaveBeenCalled();
  });

  it('persists the last-backup date and persistence request across a repository reopen', async () => {
    await createRepository().recordLastBackup('2026-12-21');

    expect(await createRepository().read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: false,
    });

    await createRepository().recordPersistenceRequest();

    expect(await createRepository().read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
  });

  it('preserves the stored backup date when recording the persistence request first', async () => {
    await createRepository().recordPersistenceRequest();
    await createRepository().recordLastBackup('2026-12-22');

    expect(await createRepository().read()).toEqual({
      lastBackupDate: '2026-12-22',
      persistenceRequested: true,
    });
  });

  it('propagates a metadata write failure as a rejection', async () => {
    const repository = createRepository();
    await repository.read();
    const putSpy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new Error('metadata write failed');
    });

    await expect(repository.recordLastBackup('2026-12-21')).rejects.toThrow(
      'metadata write failed',
    );
    expect(putSpy).toHaveBeenCalled();
  });
});
