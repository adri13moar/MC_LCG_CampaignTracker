import { convertLegacyRunAspects } from '../domain/legacy-aspect-migration';

export const DATABASE_NAME = 'mc-lcg-campaigntracker';
export const STORE_NAME = 'runs';
export const COUNTER_STORE_NAME = 'run-id-counters';
export const METADATA_STORE_NAME = 'app-metadata';
export const METADATA_KEY = 'app';
export const CURRENT_STORAGE_VERSION = 5;

function createVersionOneSchema(database: IDBDatabase): void {
  const store = database.createObjectStore(STORE_NAME, { keyPath: 'runId' });
  store.createIndex('campaignId', 'campaignId');
}

function addStatusIndex(transaction: IDBTransaction): void {
  transaction.objectStore(STORE_NAME).createIndex('status', 'status');
}

export function createCounterStore(database: IDBDatabase): void {
  database.createObjectStore(COUNTER_STORE_NAME, { keyPath: 'combination' });
}

function createMetadataStore(database: IDBDatabase): void {
  database.createObjectStore(METADATA_STORE_NAME, { keyPath: 'key' });
}

function migrateStoredRunAspects(transaction: IDBTransaction): void {
  const store = transaction.objectStore(STORE_NAME);
  const request = store.openCursor();

  request.onsuccess = () => {
    const cursor = request.result;
    if (cursor === null) {
      return;
    }

    const converted = convertLegacyRunAspects(cursor.value);
    if (converted !== cursor.value) {
      cursor.update(converted);
    }
    cursor.continue();
  };
}

function upgradeSchema(database: IDBDatabase, transaction: IDBTransaction, oldVersion: number): void {
  switch (oldVersion) {
    case 0:
      createVersionOneSchema(database);
      addStatusIndex(transaction);
      createCounterStore(database);
      break;
    case 1:
      addStatusIndex(transaction);
      createCounterStore(database);
      break;
    case 2:
      createCounterStore(database);
      break;
    default:
      break;
  }

  // Schema v4 replaced the legacy player `aspect`; keep this migration pinned to pre-v4 upgrades.
  if (oldVersion < 4) {
    migrateStoredRunAspects(transaction);
  }

  if (oldVersion < 5) {
    createMetadataStore(database);
  }
}

export function openDatabase(
  indexedDb: IDBFactory,
  name: string = DATABASE_NAME,
  version: number = CURRENT_STORAGE_VERSION,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDb.open(name, version);

    request.onupgradeneeded = (event) => {
      const transaction = request.transaction;
      if (!transaction) {
        reject(new Error('The IndexedDB upgrade transaction is unavailable.'));
        return;
      }
      upgradeSchema(request.result, transaction, event.oldVersion);
    };

    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };

    request.onerror = () => reject(request.error ?? new Error('Failed to open the IndexedDB database.'));
    request.onblocked = () => reject(new Error('The IndexedDB upgrade is blocked by another connection.'));
  });
}
