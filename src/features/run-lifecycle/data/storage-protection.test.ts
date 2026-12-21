import { describe, expect, it, vi } from 'vitest';

import {
  createBrowserStorageProtection,
  resolveStorageProtectionState,
} from './storage-protection';

describe('createBrowserStorageProtection', () => {
  it('is unavailable without a secure context', () => {
    const protection = createBrowserStorageProtection({
      secureContext: false,
      persisted: vi.fn(async () => true),
      persist: vi.fn(async () => true),
    });

    expect(protection.available).toBe(false);
  });

  it('is unavailable when the persisted method is missing', () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persist: vi.fn(async () => true),
    });

    expect(protection.available).toBe(false);
  });

  it('is unavailable when the persist method is missing', () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted: vi.fn(async () => true),
    });

    expect(protection.available).toBe(false);
  });

  it('is available in a secure context with both Storage API methods', () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted: vi.fn(async () => true),
      persist: vi.fn(async () => true),
    });

    expect(protection.available).toBe(true);
  });

  it('delegates isPersisted and requestPersist to the provided Storage API methods', async () => {
    const persisted = vi.fn(async () => true);
    const persist = vi.fn(async () => false);
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted,
      persist,
    });

    await expect(protection.isPersisted()).resolves.toBe(true);
    await expect(protection.requestPersist()).resolves.toBe(false);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);
  });
});

describe('resolveStorageProtectionState', () => {
  it('maps an unavailable API to unavailable', async () => {
    const protection = createBrowserStorageProtection({ secureContext: false });

    await expect(resolveStorageProtectionState(protection)).resolves.toBe('unavailable');
  });

  it('maps a persisted browser to granted', async () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted: vi.fn(async () => true),
      persist: vi.fn(async () => true),
    });

    await expect(resolveStorageProtectionState(protection)).resolves.toBe('granted');
  });

  it('maps a non-persisted browser to not-granted', async () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted: vi.fn(async () => false),
      persist: vi.fn(async () => true),
    });

    await expect(resolveStorageProtectionState(protection)).resolves.toBe('not-granted');
  });

  it('maps a rejected persisted check to not-granted', async () => {
    const protection = createBrowserStorageProtection({
      secureContext: true,
      persisted: vi.fn(async () => {
        throw new Error('persisted check failed');
      }),
      persist: vi.fn(async () => true),
    });

    await expect(resolveStorageProtectionState(protection)).resolves.toBe('not-granted');
  });
});
