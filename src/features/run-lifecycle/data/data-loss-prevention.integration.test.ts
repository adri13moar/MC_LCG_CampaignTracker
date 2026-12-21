import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { exportBackup } from '../domain/backup';
import { encodeBackup } from '../domain/backup-codec';
import {
  abandonRun,
  changeStatus,
  createRun,
  deleteRun,
  duplicateRun,
} from '../domain/lifecycle';
import {
  EXPORTED_AT,
  KNOWN_CAMPAIGN_IDS,
  TODAY,
  makeValidCreateInput,
  makeValidRun,
} from '../domain/test-fixtures';
import { confirmImportAction } from '../ui/backup-actions';
import { IndexedDbLocalMetadataRepository } from './indexeddb-local-metadata';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import { requestPersistentStorageAfterWrite } from './persistence-policy';
import { persistentStorageRunRepository } from './persistent-storage-run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import type { StorageProtection } from './storage-protection';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-data-loss-prevention-${databaseCounter}`;
});

function createRepositories() {
  return {
    runs: new IndexedDbRunRepository({ indexedDb: indexedDB, name: databaseName }),
    metadata: new IndexedDbLocalMetadataRepository({ indexedDb: indexedDB, name: databaseName }),
  };
}

async function seedMetadata(
  metadata: IndexedDbLocalMetadataRepository,
  date = '2026-12-21',
): Promise<{ lastBackupDate: string; persistenceRequested: boolean }> {
  await metadata.recordLastBackup(date);
  await metadata.recordPersistenceRequest();
  return { lastBackupDate: date, persistenceRequested: true };
}

describe('data loss prevention metadata isolation', () => {
  it('exports schema version 2 without app metadata', async () => {
    const { runs, metadata } = createRepositories();
    await runs.put(makeValidRun());
    await seedMetadata(metadata, '2030-01-02');

    const backup = exportBackup(await runs.getAll());
    const envelope = JSON.parse(backup) as Record<string, unknown>;

    expect(envelope.schemaVersion).toBe(2);
    expect(Object.keys(envelope).sort()).toEqual([
      'exportedAt',
      'format',
      'runs',
      'schemaVersion',
    ]);
    expect(backup).not.toContain('2030-01-02');
    expect(backup).not.toContain('lastBackupDate');
    expect(backup).not.toContain('persistenceRequested');
    expect(backup).not.toContain('app-metadata');
  });

  it('leaves local metadata unchanged when importing a backup', async () => {
    const { runs, metadata } = createRepositories();
    await runs.put(makeValidRun());
    const before = await seedMetadata(metadata);
    const importedRun = makeValidRun({
      runId: '001-SMPP-LEADERSHIP-002',
      notes: 'imported run',
    });
    const backupText = encodeBackup([importedRun], EXPORTED_AT);

    const outcome = await confirmImportAction(
      {
        repository: runs,
        counters: new InMemoryRunIdCounterStore(),
        knownCampaignIds: KNOWN_CAMPAIGN_IDS,
        notify: vi.fn(),
      },
      backupText,
    );

    expect(outcome.error).toBeUndefined();
    expect(outcome.result.imported).toBe(1);
    expect(await runs.get(importedRun.runId)).toEqual(importedRun);
    expect(await metadata.read()).toEqual(before);
  });

  it('issues one persistence request across repeated writes and records it across reloads', async () => {
    const { metadata } = createRepositories();
    const requestPersist = vi.fn(async () => true);
    const storageProtection: StorageProtection = {
      available: true,
      isPersisted: vi.fn(async () => false),
      requestPersist,
    };
    const deps = { metadata, storageProtection };

    await requestPersistentStorageAfterWrite(deps);
    await requestPersistentStorageAfterWrite(deps);
    await requestPersistentStorageAfterWrite(deps);

    expect(requestPersist).toHaveBeenCalledTimes(1);

    const reopened = new IndexedDbLocalMetadataRepository({
      indexedDb: indexedDB,
      name: databaseName,
    });
    expect(await reopened.read()).toEqual({ persistenceRequested: true });

    await requestPersistentStorageAfterWrite({ metadata: reopened, storageProtection });
    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('issues one persistence request for consecutive successful run writes before the attempt is recorded', async () => {
    const { runs, metadata } = createRepositories();
    let resolvePersist: ((value: boolean) => void) | undefined;
    const pendingPersist = new Promise<boolean>((resolve) => {
      resolvePersist = resolve;
    });
    const requestPersist = vi.fn(() => pendingPersist);
    const storageProtection: StorageProtection = {
      available: true,
      isPersisted: vi.fn(async () => false),
      requestPersist,
    };
    const repository = persistentStorageRunRepository(runs, () =>
      requestPersistentStorageAfterWrite({ metadata, storageProtection }),
    );

    await repository.put(makeValidRun());
    await repository.put(makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' }));
    await repository.put(makeValidRun({ runId: '001-SMPP-LEADERSHIP-003' }));

    await vi.waitFor(() => expect(requestPersist).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(requestPersist).toHaveBeenCalledTimes(1);

    resolvePersist?.(true);
    await vi.waitFor(async () =>
      expect(await metadata.read()).toEqual({ persistenceRequested: true }),
    );
    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('leaves local metadata unchanged across every run lifecycle operation', async () => {
    const { runs, metadata } = createRepositories();
    const before = await seedMetadata(metadata);
    const counters = new InMemoryRunIdCounterStore();
    const context = { today: TODAY, counters };

    const created = await createRun(runs, makeValidCreateInput(), context);
    expect(await metadata.read()).toEqual(before);

    const edited = {
      ...structuredClone(created),
      notes: 'edited run',
      scenarios: { ...created.scenarios, scenario1: { status: 'SUCCESSFUL' as const } },
    };
    await runs.put(edited);
    expect(await metadata.read()).toEqual(before);

    const duplicated = await duplicateRun(runs, edited, context);
    expect(await metadata.read()).toEqual(before);

    const abandoned = await abandonRun(runs, edited, TODAY);
    expect(await metadata.read()).toEqual(before);

    const reverted = await changeStatus(runs, abandoned, 'IN_PROGRESS', TODAY);
    expect(reverted.status).toBe('IN_PROGRESS');
    expect(await metadata.read()).toEqual(before);

    await deleteRun(runs, duplicated.runId);
    expect(await metadata.read()).toEqual(before);

    const remaining = await runs.getAll();
    for (const run of remaining) {
      await deleteRun(runs, run.runId);
    }
    expect(await runs.getAll()).toEqual([]);
    expect(await metadata.read()).toEqual(before);
  });
});
