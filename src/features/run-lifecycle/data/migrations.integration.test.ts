import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { isValidRun } from '../domain/backup-codec';
import { cloneDeep, makeValidRun } from '../domain/test-fixtures';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import {
  COUNTER_STORE_NAME,
  CURRENT_STORAGE_VERSION,
  DATABASE_NAME,
  METADATA_STORE_NAME,
  STORE_NAME,
  openDatabase,
} from './indexeddb-migrations';
import type { CampaignRun } from '../domain/campaign-run';

interface StoredCounter {
  combination: string;
  sequence: number;
}

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-migrations-integration-${databaseCounter}`;
});

function makeStoredPlayer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    playerNumber: 1,
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...overrides,
  };
}

function makeStoredRun(overrides: Record<string, unknown> = {}): CampaignRun {
  const base = makeValidRun();
  return {
    ...base,
    ...overrides,
    players: overrides.players ?? [makeStoredPlayer()],
  } as unknown as CampaignRun;
}

function makeLegacyPlayer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    playerNumber: 1,
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspect: 'LEADERSHIP',
    currentHp: null,
    ...overrides,
  };
}

function makeLegacyRun(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const base = makeValidRun();
  return {
    ...base,
    ...overrides,
    players: overrides.players ?? [makeLegacyPlayer()],
  };
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function sortRuns(runs: CampaignRun[]): CampaignRun[] {
  return [...runs].sort((a, b) => a.runId.localeCompare(b.runId));
}

function sortCounters(counters: StoredCounter[]): StoredCounter[] {
  return [...counters].sort((a, b) => a.combination.localeCompare(b.combination));
}

async function createDatabaseWithRuns(
  name: string,
  version: number,
  runs: readonly CampaignRun[],
  options: { statusIndex: boolean; counterStore?: boolean; counters?: readonly StoredCounter[] },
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
      if (options.counterStore) {
        database.createObjectStore(COUNTER_STORE_NAME, { keyPath: 'combination' });
      }
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Upgrade blocked'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction(
        options.counters === undefined ? STORE_NAME : [STORE_NAME, COUNTER_STORE_NAME],
        'readwrite',
      );
      const store = transaction.objectStore(STORE_NAME);
      for (const run of runs) {
        store.put(cloneDeep(run));
      }
      if (options.counters !== undefined) {
        const counterStore = transaction.objectStore(COUNTER_STORE_NAME);
        for (const counter of options.counters) {
          counterStore.put({ ...counter });
        }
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

function createVersionThreeDatabase(name: string, runs: CampaignRun[]): Promise<void> {
  return createDatabaseWithRuns(name, 3, runs, { statusIndex: true, counterStore: true });
}

function createVersionFourDatabase(
  name: string,
  runs: CampaignRun[],
  counters: readonly StoredCounter[],
): Promise<void> {
  return createDatabaseWithRuns(name, 4, runs, {
    statusIndex: true,
    counterStore: true,
    counters,
  });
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

async function readAllCounters(name: string): Promise<StoredCounter[]> {
  const database = await openDatabase(indexedDB, name, CURRENT_STORAGE_VERSION);
  try {
    const transaction = database.transaction(COUNTER_STORE_NAME, 'readonly');
    return await requestToPromise(
      transaction.objectStore(COUNTER_STORE_NAME).getAll() as IDBRequest<StoredCounter[]>,
    );
  } finally {
    database.close();
  }
}

describe('schema evolution (SC-010)', () => {
  it('uses the canonical database and store names and current storage version 5', () => {
    expect(DATABASE_NAME).toBe('mc-lcg-campaigntracker');
    expect(STORE_NAME).toBe('runs');
    expect(COUNTER_STORE_NAME).toBe('run-id-counters');
    expect(METADATA_STORE_NAME).toBe('app-metadata');
    expect(CURRENT_STORAGE_VERSION).toBe(5);
  });

  it('upgrades a version-1 database to CURRENT_STORAGE_VERSION without losing run data', async () => {
    const runs = [
      makeStoredRun({ runId: '001-SMPP-LEADERSHIP-001' }),
      makeStoredRun({ runId: '001-CAPP-JUSTICE-001', campaignId: '002', status: 'COMPLETED', endDate: '2026-11-19' }),
    ];
    await createVersionOneDatabase(databaseName, runs);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(upgraded.version).toBe(CURRENT_STORAGE_VERSION);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(METADATA_STORE_NAME)).toBe(true);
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
      makeStoredRun({ runId: '001-SMPP-LEADERSHIP-002', startDate: '2026-11-02' }),
      makeStoredRun({ runId: '002-CAPP-JUSTICE-001', campaignId: '002', status: 'COMPLETED', endDate: '2026-11-19' }),
    ];
    await createVersionTwoDatabase(databaseName, runs);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(upgraded.version).toBe(CURRENT_STORAGE_VERSION);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(METADATA_STORE_NAME)).toBe(true);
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

  it('upgrades a version-3 database converting legacy player aspects to the version-4 shape', async () => {
    const normalLegacy = makeLegacyRun({
      runId: '001-SMPP-LEADERSHIP-001',
      notes: 'normal legacy note',
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 2 },
        scenario2: { status: 'CURRENT' },
      },
      players: [
        makeLegacyPlayer({
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          obligations: ['MARTIAL_LAW'],
          techUpgrade: 'TACTICAL_SCANNER',
          rescuedAlly: ['SHANG_CHI'],
        }),
      ],
    });
    const adamLegacy = makeLegacyRun({
      runId: '001-ADWA-LEADERSHIP-002',
      notes: 'adam legacy note',
      players: [
        makeLegacyPlayer({
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspect: 'LEADERSHIP',
        }),
      ],
    });
    const spiderWomanLegacy = makeLegacyRun({
      runId: '001-SPWO-AGGRESSION-003',
      notes: 'spiderwoman legacy note',
      players: [
        makeLegacyPlayer({
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspect: 'AGGRESSION',
        }),
      ],
    });
    const legacyRuns = [normalLegacy, adamLegacy, spiderWomanLegacy];
    await createVersionThreeDatabase(databaseName, legacyRuns as unknown as CampaignRun[]);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(upgraded.version).toBe(CURRENT_STORAGE_VERSION);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(METADATA_STORE_NAME)).toBe(true);
      const store = upgraded.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
    } finally {
      upgraded.close();
    }

    const stored = sortRuns(await readAllRuns(databaseName));
    const repositoryRuns = sortRuns(
      await new IndexedDbRunRepository({ indexedDb: indexedDB, name: databaseName }).getAll(),
    );
    expect(repositoryRuns).toEqual(stored);
    expect(stored).toHaveLength(3);

    const byRunId = new Map(stored.map((run) => [run.runId, run] as const));

    const normal = byRunId.get('001-SMPP-LEADERSHIP-001');
    expect(normal).toBeDefined();
    expect(normal?.status).toBe('IN_PROGRESS');
    expect(normal?.startDate).toBe('2026-11-20');
    expect(normal?.playerCount).toBe(1);
    expect(normal?.notes).toBe('normal legacy note');
    expect(normal?.scenarios).toEqual({
      scenario1: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 2 },
      scenario2: { status: 'CURRENT' },
    });
    expect(normal?.players).toHaveLength(1);
    expect(normal?.players[0]).toEqual(
      expect.objectContaining({
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'SMPP',
        heroeName: 'Spider-Man',
        aspects: ['LEADERSHIP'],
        currentHp: null,
        obligations: ['MARTIAL_LAW'],
        techUpgrade: 'TACTICAL_SCANNER',
        rescuedAlly: ['SHANG_CHI'],
      }),
    );
    expect(normal?.players[0]).not.toHaveProperty('aspect');

    const adam = byRunId.get('001-ADWA-LEADERSHIP-002');
    expect(adam).toBeDefined();
    expect(adam?.notes).toBe('adam legacy note');
    expect(adam?.players[0]).toEqual(
      expect.objectContaining({
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'ADWA',
        heroeName: 'Adam Warlock',
        aspects: [],
        currentHp: null,
      }),
    );
    expect(adam?.players[0]).not.toHaveProperty('aspect');

    const spiderWoman = byRunId.get('001-SPWO-AGGRESSION-003');
    expect(spiderWoman).toBeDefined();
    expect(spiderWoman?.notes).toBe('spiderwoman legacy note');
    expect(spiderWoman?.players[0]).toEqual(
      expect.objectContaining({
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'SPWO',
        heroeName: 'Spiderwoman',
        aspects: ['AGGRESSION'],
        currentHp: null,
      }),
    );
    expect(spiderWoman?.players[0]).not.toHaveProperty('aspect');

    for (const run of stored) {
      for (const player of run.players) {
        expect(Array.isArray(player.aspects)).toBe(true);
        expect(player).not.toHaveProperty('aspect');
      }
      expect(isValidRun(run)).toBe(true);
    }
  });

  it('upgrades a version-4 database to version 5 preserving runs and run ID counters', async () => {
    const runs = [
      makeStoredRun({ runId: '001-SMPP-LEADERSHIP-003', startDate: '2026-11-02' }),
      makeStoredRun({
        runId: '002-CAPP-JUSTICE-001',
        campaignId: '002',
        status: 'COMPLETED',
        endDate: '2026-11-19',
      }),
    ];
    const counters: StoredCounter[] = [
      { combination: '001-SMPP-LEADERSHIP', sequence: 3 },
      { combination: '002-CAPP-JUSTICE', sequence: 1 },
    ];
    await createVersionFourDatabase(databaseName, runs, counters);

    const upgraded = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(CURRENT_STORAGE_VERSION).toBe(5);
      expect(upgraded.version).toBe(5);
      expect(upgraded.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      expect(upgraded.objectStoreNames.contains(METADATA_STORE_NAME)).toBe(true);
      const store = upgraded.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
    } finally {
      upgraded.close();
    }

    expect(sortRuns(await readAllRuns(databaseName))).toEqual(sortRuns(runs));
    expect(sortCounters(await readAllCounters(databaseName))).toEqual(sortCounters(counters));
    expect(
      sortRuns(await new IndexedDbRunRepository({ indexedDb: indexedDB, name: databaseName }).getAll()),
    ).toEqual(sortRuns(runs));
  });

  it('adds all three stores when opening a brand-new database at the current version', async () => {
    const database = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    try {
      expect(database.version).toBe(CURRENT_STORAGE_VERSION);
      expect(database.objectStoreNames.contains(STORE_NAME)).toBe(true);
      expect(database.objectStoreNames.contains(COUNTER_STORE_NAME)).toBe(true);
      expect(database.objectStoreNames.contains(METADATA_STORE_NAME)).toBe(true);
      const store = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME);
      expect(store.indexNames.contains('campaignId')).toBe(true);
      expect(store.indexNames.contains('status')).toBe(true);
      expect(await requestToPromise(store.count())).toBe(0);
    } finally {
      database.close();
    }
  });
});
