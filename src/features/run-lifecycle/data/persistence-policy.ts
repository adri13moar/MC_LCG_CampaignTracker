import type { StorageProtectionState } from '../domain/storage-protection';
import type { LocalMetadataRepository } from './local-metadata';
import {
  resolveStorageProtectionState,
  type StorageProtection,
} from './storage-protection';

export interface PersistencePolicyDeps {
  readonly metadata: LocalMetadataRepository;
  readonly storageProtection: StorageProtection;
}

// Serializes decisions per metadata repository so concurrent writes or opens
// cannot both observe a missing attempt record and issue duplicate requests.
const policyQueues = new WeakMap<LocalMetadataRepository, Promise<void>>();

function enqueuePolicy<T>(
  metadata: LocalMetadataRepository,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = policyQueues.get(metadata) ?? Promise.resolve();
  const next = previous.then(operation);
  const tail = next.then(
    () => undefined,
    () => undefined,
  );
  policyQueues.set(metadata, tail);
  void tail.then(() => {
    if (policyQueues.get(metadata) === tail) {
      policyQueues.delete(metadata);
    }
  });
  return next;
}

async function resolveProtectionNow(
  deps: PersistencePolicyDeps,
  allowRequest: boolean,
): Promise<StorageProtectionState> {
  const protection = deps.storageProtection;
  const reportedState = await resolveStorageProtectionState(protection);
  if (reportedState !== 'not-granted' || !allowRequest) {
    return reportedState;
  }

  try {
    const metadata = await deps.metadata.read();
    if (metadata.persistenceRequested) {
      return 'not-granted';
    }
  } catch {
    return 'not-granted';
  }

  let granted = false;
  try {
    granted = await protection.requestPersist();
  } catch {
    granted = false;
  }

  try {
    await deps.metadata.recordPersistenceRequest();
  } catch {
    // Metadata failures never surface or change the triggering operation.
  }

  return granted ? 'granted' : 'not-granted';
}

function resolveProtection(
  deps: PersistencePolicyDeps,
  allowRequest: boolean,
): Promise<StorageProtectionState> {
  return enqueuePolicy(deps.metadata, () => resolveProtectionNow(deps, allowRequest));
}

export async function requestPersistentStorageAfterWrite(
  deps: PersistencePolicyDeps,
): Promise<void> {
  await resolveProtection(deps, true);
}

export async function openStorageProtection(
  deps: PersistencePolicyDeps,
  hasRuns: boolean,
): Promise<StorageProtectionState> {
  return resolveProtection(deps, hasRuns);
}
