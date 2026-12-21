import { describe, expect, it } from 'vitest';

import { EMPTY_LOCAL_METADATA, InMemoryLocalMetadataRepository } from './local-metadata';

describe('InMemoryLocalMetadataRepository', () => {
  it('reads a missing record as never exported and not requested', async () => {
    const repository = new InMemoryLocalMetadataRepository();

    const metadata = await repository.read();

    expect(EMPTY_LOCAL_METADATA).toEqual({ persistenceRequested: false });
    expect(metadata).toEqual({ persistenceRequested: false });
    expect(metadata.lastBackupDate).toBeUndefined();
  });

  it('records the last backup date without changing the persistence-request flag', async () => {
    const repository = new InMemoryLocalMetadataRepository();

    await repository.recordLastBackup('2026-12-21');

    expect(await repository.read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: false,
    });
  });

  it('records the persistence request without clearing the stored backup date', async () => {
    const repository = new InMemoryLocalMetadataRepository();
    await repository.recordLastBackup('2026-12-21');

    await repository.recordPersistenceRequest();

    expect(await repository.read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
  });

  it('keeps the persistence-request flag when recording a later backup date', async () => {
    const repository = new InMemoryLocalMetadataRepository();
    await repository.recordPersistenceRequest();

    await repository.recordLastBackup('2026-12-21');

    expect(await repository.read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
  });

  it('returns copies that do not change when metadata is updated later', async () => {
    const repository = new InMemoryLocalMetadataRepository();
    const before = await repository.read();

    await repository.recordLastBackup('2026-12-21');

    expect(before).toEqual({ persistenceRequested: false });
  });
});
