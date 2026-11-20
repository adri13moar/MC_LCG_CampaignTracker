export const DATABASE_NAME = 'mc-lcg-campaigntracker';
export const STORE_NAME = 'runs';
export const CURRENT_STORAGE_VERSION = 2;

function createVersionOneSchema(database: IDBDatabase): void {
  const store = database.createObjectStore(STORE_NAME, { keyPath: 'runId' });
  store.createIndex('campaignId', 'campaignId');
}

function addStatusIndex(transaction: IDBTransaction): void {
  transaction.objectStore(STORE_NAME).createIndex('status', 'status');
}

function upgradeSchema(database: IDBDatabase, transaction: IDBTransaction, oldVersion: number): void {
  switch (oldVersion) {
    case 0:
      createVersionOneSchema(database);
      addStatusIndex(transaction);
      break;
    case 1:
      addStatusIndex(transaction);
      break;
    default:
      break;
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
