import type { StorageProtectionState } from '../domain/storage-protection';

export interface StorageProtection {
  readonly available: boolean;
  isPersisted(): Promise<boolean>;
  requestPersist(): Promise<boolean>;
}

export interface StorageProtectionSources {
  readonly secureContext?: boolean;
  readonly persisted?: () => Promise<boolean>;
  readonly persist?: () => Promise<boolean>;
}

const UNAVAILABLE_MESSAGE = 'The storage-protection API is unavailable.';

function browserSources(): StorageProtectionSources {
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
  return {
    secureContext: typeof window !== 'undefined' && window.isSecureContext === true,
    ...(storage !== undefined && typeof storage.persisted === 'function'
      ? { persisted: () => storage.persisted() }
      : {}),
    ...(storage !== undefined && typeof storage.persist === 'function'
      ? { persist: () => storage.persist() }
      : {}),
  };
}

function unavailableProtection(): StorageProtection {
  return {
    available: false,
    isPersisted: () => Promise.reject(new Error(UNAVAILABLE_MESSAGE)),
    requestPersist: () => Promise.reject(new Error(UNAVAILABLE_MESSAGE)),
  };
}

export function createBrowserStorageProtection(
  sources: StorageProtectionSources = browserSources(),
): StorageProtection {
  const persisted = sources.persisted;
  const persist = sources.persist;

  if (
    sources.secureContext !== true ||
    typeof persisted !== 'function' ||
    typeof persist !== 'function'
  ) {
    return unavailableProtection();
  }

  return {
    available: true,
    isPersisted: () => persisted(),
    requestPersist: () => persist(),
  };
}

export async function resolveStorageProtectionState(
  protection: StorageProtection,
): Promise<StorageProtectionState> {
  if (!protection.available) {
    return 'unavailable';
  }

  try {
    return (await protection.isPersisted()) ? 'granted' : 'not-granted';
  } catch {
    return 'not-granted';
  }
}
