import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { cloneDeep, makeValidRun } from '../domain/test-fixtures';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import {
  COUNTER_STORE_NAME,
  CURRENT_STORAGE_VERSION,
  DATABASE_NAME,
  STORE_NAME,
  openDatabase,
} from './indexeddb-migrations';
import type { CampaignRun } from '../domain/campaign-run';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-migrations-integration-${databaseCounter}`;
});

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function sortRuns(runs: CampaignRun[]): CampaignRun[] {
  return [...runs].sort((a, b) => a.runId.localeCompare(b.runId));
}

async function createDatabaseWithRuns(
  name: string,
  version: number,
  runs: CampaignRun[],
  options: { statusIndex: boolean },
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      const database = request.result;
      const store = database.createObjectStore(STORE_NAME, { keyPath: 'runId' });
      store.createIndex('campaignId', 'campaignId');
      if (options.statusIndex) {
        store.createIndex('status', 'status');
      }
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Upgrade blocked'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      for (const run of runs) {
        store.put(cloneDeep(run));
      }
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    };
  });
}

function createVersionOneDatabase(name: string, runs: CampaignRun[]): Promise<void> {
  return createDatabaseWithRuns(name, 1, runs, { statusIndex: false });
}

function createVersionTwoDatabase(name: string, runs: CampaignRun[]): Promise<void> {
  return createDatabaseWithRuns(name, 2, runs, { statusIndex: true });
}

async function readAllRuns(name: string): Promise<CampaignRun[]> {
  const database = await openDatabase(indexedDB, name, CURRENT_STORAGE_VERSION);
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    return await requestToPromise(transaction.objectStore(STORE_NAME).getAll() as IDBRequest<CampaignRun[]>);
  } finally {
    database.close();
  }
}

describe('schema evolution (SC-010)', () => {
  it('uses the canonical database and store names and current storage version 3', () => {
    expect(DATABASE_NAME).toBe('mc-lcg-campaigntracker');
    expect(STORE_NAME).toBe('runs');
    expect(COUNTER_STORE_NAME).toBe('run-id-counters');
    expect(CURRENT_STORAGE_VERSION).toBe(3);
  });

  it('upgrades a version-1 database to CURRENT_STORAGE_VERSION without losing run data', async () => {
    const runs = [
      makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' }),
      makeValidRun({ runId: '001-CAPP-JUSTICE-001', campaignId: '002', status: 'COMPLETED', endDate: '2026-11-19' }),
    ];
    await createVersionOneDatabase(databaseName, runs);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(upgraded.version).toBe(CURRENT_STORAGE_VERSION);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      const store = upgraded.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
    } finally {
      upgraded.close();
    }

    expect(sortRuns(await readAllRuns(databaseName))).toEqual(sortRuns(runs));
    expect(
      sortRuns(await new IndexedDbRunRepository({ indexedDb: indexedDB, name: databaseName }).getAll()),
    ).toEqual(sortRuns(runs));
  });

  it('upgrades a version-2 database to CURRENT_STORAGE_VERSION without losing run data', async () => {
    const runs = [
      makeValidRun({ runId: '001-SMPP-LEADERSHIP-002', startDate: '2026-11-02' }),
      makeValidRun({ runId: '002-CAPP-JUSTICE-001', campaignId: '002', status: 'COMPLETED', endDate: '2026-11-19' }),
    ];
    await createVersionTwoDatabase(databaseName, runs);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(upgraded.version).toBe(CURRENT_STORAGE_VERSION);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      const store = upgraded.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
    } finally {
      upgraded.close();
    }

    expect(sortRuns(await readAllRuns(databaseName))).toEqual(sortRuns(runs));
    expect(
      sortRuns(await new IndexedDbRunRepository({ indexedDb: indexedDB, name: databaseName }).getAll()),
    ).toEqual(sortRuns(runs));
  });

  it('adds both indexes when opening a brand-new database at the current version', async () => {
    const database = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(database.version).toBe(CURRENT_STORAGE_VERSION);
      expect(database.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(database.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      const store = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
      expect(await requestToPromise(store.count())).toBe(0);
    } finally {
      database.close();
    }
  });
});
