import { describe, expect, it, vi } from 'vitest';

import { deliverBackupFile } from './backup-delivery';
import type {
  BackupDeliveryDeps,
  ShowSaveFilePicker,
} from './backup-delivery';

type DownloadFile = (filename: string, content: string) => void;
type ShareFile = (data: ShareData) => Promise<void>;
type CanShare = (data?: ShareData) => boolean;

const FILENAME = 'marvel-champions-backup-2026-12-15.json';
const CONTENT = '{"format":"marvel-champions-campaign-backup","runs":[]}';
const SHARE_TITLE = 'Copia de seguridad de Marvel Champions';

interface HandleOptions {
  readonly writeError?: unknown;
  readonly closeError?: unknown;
}

function createHandle(options: HandleOptions = {}) {
  const write = vi.fn(async (): Promise<void> => {
    if (options.writeError !== undefined) throw options.writeError;
  });
  const close = vi.fn(async (): Promise<void> => {
    if (options.closeError !== undefined) throw options.closeError;
  });
  const createWritable = vi.fn(async () => ({ write, close }));
  const handle = { createWritable } as unknown as FileSystemFileHandle;
  return { handle, createWritable, write, close };
}

function createDeps(overrides: Partial<Omit<BackupDeliveryDeps, 'downloadFile'>> = {}) {
  const downloadFile = vi.fn<DownloadFile>();
  const deps: BackupDeliveryDeps = { downloadFile, ...overrides };
  return { deps, downloadFile };
}

describe('deliverBackupFile', () => {
  it('writes through the native save picker and returns saved without sharing or downloading', async () => {
    const fake = createHandle();
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => fake.handle);
    const share = vi.fn<ShareFile>(async () => {});
    const canShare = vi.fn<CanShare>(() => true);
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, share, canShare });

    const result = await deliverBackupFile(FILENAME, CONTENT, deps);

    expect(result).toBe('saved');
    expect(showSaveFilePicker).toHaveBeenCalledTimes(1);
    expect(showSaveFilePicker).toHaveBeenCalledWith({
      suggestedName: FILENAME,
      types: [
        {
          description: 'Copia de seguridad JSON',
          accept: { 'application/json': ['.json'] },
        },
      ],
    });
    expect(fake.createWritable).toHaveBeenCalledTimes(1);
    expect(fake.write).toHaveBeenCalledTimes(1);
    expect(fake.write).toHaveBeenCalledWith(CONTENT);
    expect(fake.close).toHaveBeenCalledTimes(1);
    expect(fake.write.mock.invocationCallOrder[0]).toBeLessThan(
      fake.close.mock.invocationCallOrder[0],
    );
    expect(canShare).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('returns cancelled without fallback when the save picker aborts', async () => {
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => {
      throw new DOMException('cancelled', 'AbortError');
    });
    const share = vi.fn<ShareFile>(async () => {});
    const canShare = vi.fn<CanShare>(() => true);
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, share, canShare });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('cancelled');

    expect(showSaveFilePicker).toHaveBeenCalledTimes(1);
    expect(canShare).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('returns cancelled without fallback when the save picker resolves without a handle', async () => {
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(
      async () => undefined as unknown as FileSystemFileHandle,
    );
    const share = vi.fn<ShareFile>(async () => {});
    const canShare = vi.fn<CanShare>(() => true);
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, share, canShare });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('cancelled');

    expect(showSaveFilePicker).toHaveBeenCalledTimes(1);
    expect(canShare).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('falls through to sharing when the save picker fails with a non-abort error', async () => {
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => {
      throw new Error('picker unavailable');
    });
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('shared');

    expect(showSaveFilePicker).toHaveBeenCalledTimes(1);
    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledTimes(1);
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('falls through to download when the save picker fails and sharing is unavailable', async () => {
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => {
      throw new Error('picker denied');
    });
    const { deps, downloadFile } = createDeps({ showSaveFilePicker });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('downloaded');

    expect(showSaveFilePicker).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledWith(FILENAME, CONTENT);
  });

  it('shares a JSON file and returns shared without downloading', async () => {
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('shared');

    expect(canShare).toHaveBeenCalledTimes(1);
    const canShareData = canShare.mock.calls[0]?.[0];
    expect(canShareData).toBeDefined();
    const files = canShareData?.files;
    expect(files).toHaveLength(1);
    const file = files?.[0];
    expect(file).toBeInstanceOf(File);
    if (file === undefined) return;
    expect(file.name).toBe(FILENAME);
    expect(file.type).toBe('application/json');
    expect(await file.text()).toBe(CONTENT);
    expect(canShareData).toEqual({ files: [file], title: SHARE_TITLE });
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith(canShareData);
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('returns cancelled without downloading when sharing aborts', async () => {
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {
      throw new DOMException('cancelled', 'AbortError');
    });
    const { deps, downloadFile } = createDeps({ canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('cancelled');

    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledTimes(1);
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('falls through to download when sharing fails with a non-abort error', async () => {
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {
      throw new Error('share failed');
    });
    const { deps, downloadFile } = createDeps({ canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('downloaded');

    expect(share).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledWith(FILENAME, CONTENT);
  });

  it('skips sharing and downloads when canShare reports the file cannot be shared', async () => {
    const canShare = vi.fn<CanShare>(() => false);
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('downloaded');

    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledWith(FILENAME, CONTENT);
  });

  it('skips sharing and downloads when canShare is not provided', async () => {
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('downloaded');

    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledWith(FILENAME, CONTENT);
  });

  it('downloads the backup with the exact filename and content when no native mechanism is available', async () => {
    const { deps, downloadFile } = createDeps();

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).resolves.toBe('downloaded');

    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(downloadFile).toHaveBeenCalledWith(FILENAME, CONTENT);
  });

  it('propagates writable write errors without falling back to share or download', async () => {
    const writeError = new Error('disk full');
    const fake = createHandle({ writeError });
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => fake.handle);
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).rejects.toBe(writeError);

    expect(fake.write).toHaveBeenCalledWith(CONTENT);
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('propagates writable close errors without falling back to share or download', async () => {
    const closeError = new Error('close failed');
    const fake = createHandle({ closeError });
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => fake.handle);
    const canShare = vi.fn<CanShare>(() => true);
    const share = vi.fn<ShareFile>(async () => {});
    const { deps, downloadFile } = createDeps({ showSaveFilePicker, canShare, share });

    await expect(deliverBackupFile(FILENAME, CONTENT, deps)).rejects.toBe(closeError);

    expect(fake.write).toHaveBeenCalledWith(CONTENT);
    expect(fake.close).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
    expect(downloadFile).not.toHaveBeenCalled();
  });
});
