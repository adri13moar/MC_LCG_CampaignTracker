import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createRun } from '../domain/lifecycle';
import { NEW_RUN_ID, TODAY, makeValidCreateInput, makeValidRun } from '../domain/test-fixtures';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import { CURRENT_STORAGE_VERSION, STORE_NAME, openDatabase } from './indexeddb-migrations';
import type { RunRepository } from './run-repository';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-creation-integration-${databaseCounter}`;
});

function createRepository(name = databaseName): IndexedDbRunRepository {
  return new IndexedDbRunRepository({ indexedDb: indexedDB, name });
}

describe('create -> immediate persistence (SC-009)', () => {
  it('persists a validated run in IndexedDB immediately and is visible from a fresh adapter', async () => {
    const repository = createRepository();
    const created = await createRun(repository, makeValidCreateInput(), { today: TODAY, newRunId: NEW_RUN_ID });

    await expect(repository.get(created.runId)).resolves.toEqual(created);
    await expect(createRepository().get(created.runId)).resolves.toEqual(created);
  });

  it('creates the current storage version with the runs object store', async () => {
    const repository = createRepository();
    await createRun(repository, makeValidCreateInput(), { today: TODAY, newRunId: NEW_RUN_ID });

    const database = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    expect(database.version).toBe(CURRENT_STORAGE_VERSION);
    expect(database.objectStoreNames.contains(STORE_NAME)).toBe(true);
    database.close();
  });

  it('does not persist anything when creation input is invalid', async () => {
    const repository = createRepository();
    const invalid = makeValidCreateInput({ startDate: '2026-12-01' });

    await expect(createRun(repository, invalid, { today: TODAY, newRunId: NEW_RUN_ID })).rejects.toThrow();
    await expect(repository.getAll()).resolves.toEqual([]);
  });

  it('reports no success and persists nothing when storage rejects the write', async () => {
    const idbRepository = createRepository();
    const failingPut = vi.fn(async () => {
      throw new Error('storage full');
    });
    const failingRepository: RunRepository = {
      get: (id) => idbRepository.get(id),
      getAll: () => idbRepository.getAll(),
      put: failingPut,
      delete: (id) => idbRepository.delete(id),
    };

    await expect(
      createRun(failingRepository, makeValidCreateInput(), { today: TODAY, newRunId: NEW_RUN_ID }),
    ).rejects.toThrow('storage full');
    expect(failingPut).toHaveBeenCalledTimes(1);
    await expect(idbRepository.getAll()).resolves.toEqual([]);
  });

  it('reports no success when a retryable write keeps failing', async () => {
    const idbRepository = createRepository();
    const transient = Object.assign(new Error('aborted'), { name: 'AbortError' });
    const failingPut = vi.fn(async () => {
      throw transient;
    });
    const failingRepository: RunRepository = {
      get: (id) => idbRepository.get(id),
      getAll: () => idbRepository.getAll(),
      put: failingPut,
      delete: (id) => idbRepository.delete(id),
    };

    const run = makeValidRun();
    await expect(
      createRun(failingRepository, makeValidCreateInput(), { today: TODAY, newRunId: NEW_RUN_ID }),
    ).rejects.toThrow('aborted');
    await expect(idbRepository.get(run.runId)).resolves.toBeUndefined();
    await expect(idbRepository.getAll()).resolves.toEqual([]);
  });
});
