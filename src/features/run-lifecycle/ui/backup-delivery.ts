export type BackupDeliveryResult = 'saved' | 'shared' | 'downloaded' | 'cancelled';

export interface SaveFilePickerOptions {
  readonly suggestedName?: string;
  readonly types?: readonly {
    readonly description: string;
    readonly accept: Readonly<Record<string, readonly string[]>>;
  }[];
}

export type ShowSaveFilePicker = (
  options?: SaveFilePickerOptions,
) => Promise<FileSystemFileHandle>;

declare global {
  interface Window {
    showSaveFilePicker?: ShowSaveFilePicker;
  }
}

export interface BackupDeliveryDeps {
  readonly showSaveFilePicker?: ShowSaveFilePicker;
  readonly share?: (data: ShareData) => Promise<void>;
  readonly canShare?: (data?: ShareData) => boolean;
  readonly downloadFile: (filename: string, content: string) => void;
}

const SHARE_TITLE = 'Copia de seguridad de Marvel Champions';

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'AbortError'
  );
}

export async function deliverBackupFile(
  filename: string,
  content: string,
  deps: BackupDeliveryDeps,
): Promise<BackupDeliveryResult> {
  if (deps.showSaveFilePicker !== undefined) {
    let handle: FileSystemFileHandle | undefined;
    try {
      handle = await deps.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Copia de seguridad JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
    } catch (error: unknown) {
      if (isAbortError(error)) {
        return 'cancelled';
      }
    }

    if (handle !== undefined) {
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return 'saved';
    }
  }

  if (deps.share !== undefined && deps.canShare !== undefined) {
    const file = new File([content], filename, { type: 'application/json' });
    const data: ShareData = { files: [file], title: SHARE_TITLE };
    if (deps.canShare(data)) {
      try {
        await deps.share(data);
        return 'shared';
      } catch (error: unknown) {
        if (isAbortError(error)) {
          return 'cancelled';
        }
      }
    }
  }

  deps.downloadFile(filename, content);
  return 'downloaded';
}
