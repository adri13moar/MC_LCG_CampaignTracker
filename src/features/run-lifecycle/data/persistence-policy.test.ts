import { describe, expect, it, vi } from 'vitest';

import { InMemoryLocalMetadataRepository } from './local-metadata';
import type { LocalMetadata, LocalMetadataRepository } from './local-metadata';
import {
  openStorageProtection,
  requestPersistentStorageAfterWrite,
} from './persistence-policy';
import type { StorageProtection } from './storage-protection';

interface ProtectionHarness {
  readonly protection: StorageProtection;
  readonly isPersisted: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
  readonly requestPersist: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
}

function createProtection(
  options: {
    available?: boolean;
    persisted?: () => Promise<boolean>;
    persist?: () => Promise<boolean>;
  } = {},
): ProtectionHarness {
  const isPersisted = vi.fn<() => Promise<boolean>>(options.persisted ?? (async () => false));
  const requestPersist = vi.fn<() => Promise<boolean>>(options.persist ?? (async () => true));
  return {
    protection: {
      available: options.available ?? true,
      isPersisted,
      requestPersist,
    },
    isPersisted,
    requestPersist,
  };
}

function createMetadata(initial?: LocalMetadata): InMemoryLocalMetadataRepository {
  return initial === undefined
    ? new InMemoryLocalMetadataRepository()
    : new InMemoryLocalMetadataRepository(initial);
}

describe('requestPersistentStorageAfterWrite', () => {
  it('does not request when the storage-protection API is unavailable', async () => {
    const metadata = createMetadata();
    const { protection, isPersisted, requestPersist } = createProtection({ available: false });

    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });

    expect(isPersisted).not.toHaveBeenCalled();
    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('does not request when the origin is already persistent', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persisted: async () => true,
    });

    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });

    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('does not request when a persistence-request record already exists', async () => {
    const metadata = createMetadata({ persistenceRequested: true });
    const { protection, requestPersist } = createProtection();

    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });

    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('requests once and records the attempt when the request is granted', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('records the attempt when the request is denied', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => false,
    });

    await expect(
      requestPersistentStorageAfterWrite({ metadata, storageProtection: protection }),
    ).resolves.toBeUndefined();

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('records the attempt and surfaces no error when the request rejects', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => {
        throw new Error('request failed');
      },
    });

    await expect(
      requestPersistentStorageAfterWrite({ metadata, storageProtection: protection }),
    ).resolves.toBeUndefined();

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('surfaces no error when the persisted check rejects', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persisted: async () => {
        throw new Error('persisted check failed');
      },
      persist: async () => true,
    });

    await expect(
      requestPersistentStorageAfterWrite({ metadata, storageProtection: protection }),
    ).resolves.toBeUndefined();

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('surfaces no error and skips the request when metadata cannot be read', async () => {
    const metadata: LocalMetadataRepository = {
      read: vi.fn(async () => {
        throw new Error('metadata read failed');
      }),
      recordLastBackup: vi.fn(async () => undefined),
      recordPersistenceRequest: vi.fn(async () => undefined),
    };
    const { protection, requestPersist } = createProtection();

    await expect(
      requestPersistentStorageAfterWrite({ metadata, storageProtection: protection }),
    ).resolves.toBeUndefined();

    expect(requestPersist).not.toHaveBeenCalled();
    expect(metadata.recordPersistenceRequest).not.toHaveBeenCalled();
  });

  it('surfaces no error when recording the attempt fails', async () => {
    const metadata: LocalMetadataRepository = {
      read: vi.fn(async () => ({ persistenceRequested: false })),
      recordLastBackup: vi.fn(async () => undefined),
      recordPersistenceRequest: vi.fn(async () => {
        throw new Error('metadata write failed');
      }),
    };
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await expect(
      requestPersistentStorageAfterWrite({ metadata, storageProtection: protection }),
    ).resolves.toBeUndefined();

    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('never issues a second request on repeated writes once the attempt is recorded', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });
    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });
    await requestPersistentStorageAfterWrite({ metadata, storageProtection: protection });

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('issues a single request for concurrent eligible writes before the attempt is recorded', async () => {
    const metadata = createMetadata();
    let resolvePersist: ((value: boolean) => void) | undefined;
    const pendingPersist = new Promise<boolean>((resolve) => {
      resolvePersist = resolve;
    });
    const { protection, requestPersist } = createProtection({
      persist: () => pendingPersist,
    });
    const deps = { metadata, storageProtection: protection };

    const calls = [
      requestPersistentStorageAfterWrite(deps),
      requestPersistentStorageAfterWrite(deps),
      requestPersistentStorageAfterWrite(deps),
    ];

    await vi.waitFor(() => expect(requestPersist).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(requestPersist).toHaveBeenCalledTimes(1);

    resolvePersist?.(true);
    await Promise.all(calls);

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });
});

describe('openStorageProtection', () => {
  it('returns unavailable without requesting when the API is unavailable', async () => {
    const metadata = createMetadata();
    const { protection, isPersisted, requestPersist } = createProtection({ available: false });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('unavailable');

    expect(isPersisted).not.toHaveBeenCalled();
    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('returns granted without requesting when the browser reports persistent storage', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persisted: async () => true,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('granted');

    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('returns not-granted without requesting when there are no persisted runs', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection();

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, false),
    ).resolves.toBe('not-granted');

    expect(requestPersist).not.toHaveBeenCalled();
    expect(await metadata.read()).toEqual({ persistenceRequested: false });
  });

  it('requests once with persisted runs and returns granted when the request succeeds', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('granted');

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('returns not-granted and records the attempt when the request is denied', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => false,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('not-granted');

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('returns not-granted and records the attempt when the request rejects', async () => {
    const metadata = createMetadata();
    const { protection } = createProtection({
      persist: async () => {
        throw new Error('request failed');
      },
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('not-granted');

    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });

  it('returns not-granted when a persisted check rejects', async () => {
    const metadata = createMetadata();
    const { protection } = createProtection({
      persisted: async () => {
        throw new Error('persisted check failed');
      },
      persist: async () => false,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('not-granted');
  });

  it('does not repeat the request when the attempt is already recorded', async () => {
    const metadata = createMetadata({ persistenceRequested: true });
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('not-granted');

    expect(requestPersist).not.toHaveBeenCalled();
  });

  it('keeps the request result when recording the attempt fails', async () => {
    const metadata: LocalMetadataRepository = {
      read: vi.fn(async () => ({ persistenceRequested: false })),
      recordLastBackup: vi.fn(async () => undefined),
      recordPersistenceRequest: vi.fn(async () => {
        throw new Error('metadata write failed');
      }),
    };
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await expect(
      openStorageProtection({ metadata, storageProtection: protection }, true),
    ).resolves.toBe('granted');
    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('never requests again on repeated opens once the attempt is recorded', async () => {
    const metadata = createMetadata();
    const { protection, requestPersist } = createProtection({
      persist: async () => true,
    });

    await openStorageProtection({ metadata, storageProtection: protection }, true);
    await openStorageProtection({ metadata, storageProtection: protection }, true);

    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('shares one in-flight request between a write and a view open', async () => {
    const metadata = createMetadata();
    let resolvePersist: ((value: boolean) => void) | undefined;
    let persisted = false;
    const pendingPersist = new Promise<boolean>((resolve) => {
      resolvePersist = resolve;
    });
    const requestPersist = vi.fn(async () => {
      const granted = await pendingPersist;
      persisted = granted;
      return granted;
    });
    const protection: StorageProtection = {
      available: true,
      isPersisted: vi.fn(async () => persisted),
      requestPersist,
    };
    const deps = { metadata, storageProtection: protection };

    const write = requestPersistentStorageAfterWrite(deps);
    const open = openStorageProtection(deps, true);

    await vi.waitFor(() => expect(requestPersist).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(requestPersist).toHaveBeenCalledTimes(1);

    resolvePersist?.(true);
    await write;
    await expect(open).resolves.toBe('granted');

    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
  });
});
