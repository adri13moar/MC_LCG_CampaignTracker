import type { LocalMetadataRepository } from '../data/local-metadata';
import { openStorageProtection } from '../data/persistence-policy';
import type { RunIdCounterStore } from '../data/run-id-counter';
import type { RunRepository } from '../data/run-repository';
import type { StorageProtection } from '../data/storage-protection';
import { decodeBackup } from '../domain/backup-codec';
import type { MergeResult } from '../domain/backup';
import {
  lastBackupMessage,
  protectionMessage,
  type StorageProtectionState,
} from '../domain/storage-protection';
import type { BackupActionDeps } from './backup-actions';
import {
  confirmImportAction,
  exportBackupAction,
  previewImportAction,
} from './backup-actions';
import { deliverBackupFile } from './backup-delivery';
import type { BackupDeliveryDeps, BackupDeliveryResult } from './backup-delivery';

export interface BackupScreenDeps {
  readonly repository: RunRepository;
  readonly counters: RunIdCounterStore;
  readonly knownCampaignIds: readonly string[];
  readonly today: string;
  readonly metadata: LocalMetadataRepository;
  readonly storageProtection: StorageProtection;
  readonly readFile?: (file: File) => Promise<string>;
  readonly downloadFile?: (filename: string, content: string) => void;
  readonly deliverBackupFile?: (
    filename: string,
    content: string,
  ) => Promise<BackupDeliveryResult>;
}

export interface BackupScreen {
  readonly element: HTMLElement;
}

const HEADING_TEXT = 'Copia de seguridad';
const STATUS_HEADING_TEXT = 'Protección de los datos';
const EXPORT_LABEL = 'Exportar';
const IMPORT_LABEL = 'Importar';
const EXPORT_ERROR_MESSAGE = 'No se ha podido exportar la copia de seguridad.';
const READ_ERROR_MESSAGE = 'No se ha podido leer el archivo de copia de seguridad.';
const IMPORT_ERROR_MESSAGE = 'No se ha podido completar la importación.';
const CONFIRM_IMPORT_LABEL = 'Confirmar importación';
const CANCEL_IMPORT_LABEL = 'Cancelar';

function exportedMessage(count: number): string {
  return `Se ha exportado una copia de seguridad con ${count} partida(s).`;
}

function downloadStartedMessage(count: number): string {
  return `Se ha iniciado la descarga de la copia de seguridad con ${count} partida(s).`;
}

function defaultDownloadFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

function defaultReadFile(file: File): Promise<string> {
  return file.text();
}

function createDefaultDeliver(
  downloadFile: (filename: string, content: string) => void,
): (filename: string, content: string) => Promise<BackupDeliveryResult> {
  return (filename, content) => {
    const showSaveFilePicker = window.showSaveFilePicker;
    const share = navigator.share;
    const canShare = navigator.canShare;
    const deliveryDeps: BackupDeliveryDeps = {
      downloadFile,
      ...(typeof showSaveFilePicker === 'function'
        ? { showSaveFilePicker: (options) => showSaveFilePicker(options) }
        : {}),
      ...(typeof share === 'function' && typeof canShare === 'function'
        ? {
            share: (data: ShareData) => share.call(navigator, data),
            canShare: (data?: ShareData) => canShare.call(navigator, data),
          }
        : {}),
    };
    return deliverBackupFile(filename, content, deliveryDeps);
  };
}

type ActionVariant = 'primary' | 'secondary';

function createActionButton(
  action: string,
  label: string,
  variant: ActionVariant,
  onClick: () => void,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `backup__action backup__action--${variant}`;
  button.dataset.action = action;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

export function createBackupScreen(deps: BackupScreenDeps): BackupScreen {
  const element = document.createElement('section');
  element.className = 'backup';
  element.dataset.role = 'backup';

  const heading = document.createElement('h1');
  heading.className = 'backup__title';
  heading.textContent = HEADING_TEXT;

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.className = 'backup__file';
  fileInput.dataset.role = 'backup-file';
  fileInput.hidden = true;

  const actions = document.createElement('div');
  actions.className = 'backup__actions';

  const exportButton = createActionButton('export-backup', EXPORT_LABEL, 'primary', () => {
    void handleExport();
  });

  const importButton = createActionButton('import-backup', IMPORT_LABEL, 'secondary', () => {
    fileInput.click();
  });

  const feedback = document.createElement('p');
  feedback.className = 'backup__feedback';
  feedback.dataset.role = 'backup-feedback';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const status = document.createElement('section');
  status.className = 'backup__status';
  status.dataset.role = 'backup-status';

  const statusHeading = document.createElement('h2');
  statusHeading.className = 'backup__status-title';
  statusHeading.textContent = STATUS_HEADING_TEXT;

  const lastExport = document.createElement('p');
  lastExport.className = 'backup__status-field';
  lastExport.dataset.field = 'last-export';
  lastExport.textContent = lastBackupMessage(undefined);

  status.append(statusHeading, lastExport);

  const downloadFile = deps.downloadFile ?? defaultDownloadFile;
  const readFile = deps.readFile ?? defaultReadFile;
  const deliver = deps.deliverBackupFile ?? createDefaultDeliver(downloadFile);

  let pendingBackupText: string | undefined;
  let previewElement: HTMLElement | undefined;
  let applying = false;
  let exporting = false;
  let selectionToken = 0;

  function setFeedback(message: string): void {
    feedback.textContent = message;
  }

  function renderProtection(state: StorageProtectionState): void {
    let field = status.querySelector<HTMLElement>('[data-field="storage-protection"]');
    if (field === null) {
      field = document.createElement('p');
      field.className = 'backup__status-field';
      field.dataset.field = 'storage-protection';
      status.insertBefore(field, lastExport);
    }
    field.textContent = protectionMessage(state);
  }

  async function loadLastBackupDate(): Promise<void> {
    try {
      const metadata = await deps.metadata.read();
      lastExport.textContent = lastBackupMessage(metadata.lastBackupDate);
    } catch {
      // Keep the never-exported text; a metadata read never blocks the view.
    }
  }

  async function loadStorageProtection(): Promise<void> {
    let hasRuns = false;
    try {
      hasRuns = (await deps.repository.getAll()).length > 0;
    } catch {
      hasRuns = false;
    }
    try {
      const state = await openStorageProtection(
        { metadata: deps.metadata, storageProtection: deps.storageProtection },
        hasRuns,
      );
      renderProtection(state);
    } catch {
      // A protection read never blocks or breaks the backup view.
    }
  }

  async function recordSuccessfulExport(): Promise<void> {
    try {
      await deps.metadata.recordLastBackup(deps.today);
      lastExport.textContent = lastBackupMessage(deps.today);
    } catch {
      // Keep the previous date and the export success feedback.
    }
  }

  const actionDeps: BackupActionDeps = {
    repository: deps.repository,
    counters: deps.counters,
    knownCampaignIds: deps.knownCampaignIds,
    notify: setFeedback,
  };

  function clearPreview(): void {
    previewElement?.remove();
    previewElement = undefined;
    pendingBackupText = undefined;
  }

  function countField(field: 'imported' | 'ignored' | 'discarded', value: number): HTMLElement {
    const span = document.createElement('span');
    span.dataset.field = field;
    span.textContent = String(value);
    return span;
  }

  function createPreview(result: MergeResult): HTMLElement {
    const container = document.createElement('div');
    container.className = 'backup__preview';
    container.dataset.role = 'import-preview';

    const summary = document.createElement('p');
    summary.className = 'backup__preview-summary';
    summary.append(
      'Partidas importadas: ',
      countField('imported', result.imported),
      ', ignoradas: ',
      countField('ignored', result.ignored),
      ', descartadas: ',
      countField('discarded', result.discarded),
      '.',
    );

    const previewActions = document.createElement('div');
    previewActions.className = 'backup__preview-actions';

    const confirmButton = createActionButton(
      'confirm-import',
      CONFIRM_IMPORT_LABEL,
      'primary',
      () => {
        void handleConfirmImport();
      },
    );

    const cancelButton = createActionButton(
      'cancel-import',
      CANCEL_IMPORT_LABEL,
      'secondary',
      () => {
        clearPreview();
        setFeedback('');
      },
    );

    previewActions.append(confirmButton, cancelButton);
    container.append(summary, previewActions);
    return container;
  }

  async function handleExport(): Promise<void> {
    if (exporting) {
      return;
    }
    exporting = true;
    setFeedback('');
    try {
      const json = await exportBackupAction(actionDeps);
      const decoded = decodeBackup(json);
      if (!decoded.ok) {
        throw new Error('Invalid exported backup');
      }
      const result = await deliver(`marvel-champions-backup-${deps.today}.json`, json);
      if (result === 'cancelled') {
        return;
      }
      if (result === 'downloaded') {
        // The browser's own download dialog cannot report save or cancel.
        setFeedback(downloadStartedMessage(decoded.envelope.runs.length));
        return;
      }
      setFeedback(exportedMessage(decoded.envelope.runs.length));
      await recordSuccessfulExport();
    } catch {
      setFeedback(EXPORT_ERROR_MESSAGE);
    } finally {
      exporting = false;
    }
  }

  async function handleConfirmImport(): Promise<void> {
    if (applying) {
      return;
    }
    if (pendingBackupText === undefined) {
      return;
    }

    applying = true;
    try {
      const outcome = await confirmImportAction(actionDeps, pendingBackupText);
      if (outcome.error) {
        return;
      }
      clearPreview();
    } catch {
      setFeedback(IMPORT_ERROR_MESSAGE);
    } finally {
      applying = false;
    }
  }

  async function handleImportFile(): Promise<void> {
    const file = fileInput.files?.[0];
    if (file === undefined) {
      return;
    }
    fileInput.value = '';

    const selection = ++selectionToken;

    setFeedback('');
    clearPreview();

    let backupText: string;
    try {
      backupText = await readFile(file);
    } catch {
      if (selection !== selectionToken) {
        return;
      }
      setFeedback(READ_ERROR_MESSAGE);
      return;
    }
    if (selection !== selectionToken) {
      return;
    }

    const outcome = await previewImportAction(
      {
        ...actionDeps,
        notify: (message) => {
          if (selection === selectionToken) {
            setFeedback(message);
          }
        },
      },
      backupText,
    );
    if (selection !== selectionToken) {
      return;
    }
    if (outcome.error) {
      return;
    }

    pendingBackupText = backupText;
    previewElement = createPreview(outcome.result);
    element.insertBefore(previewElement, feedback);
  }

  fileInput.addEventListener('change', () => {
    void handleImportFile();
  });

  actions.append(exportButton, importButton);
  element.append(heading, actions, status, fileInput, feedback);

  void loadLastBackupDate();
  void loadStorageProtection();

  return { element };
}
