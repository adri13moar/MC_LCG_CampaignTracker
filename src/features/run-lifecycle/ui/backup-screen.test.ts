import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

import { InMemoryRunIdCounterStore } from '../data/run-id-counter';
import { InMemoryLocalMetadataRepository } from '../data/local-metadata';
import type { LocalMetadataRepository } from '../data/local-metadata';
import { InMemoryRunRepository } from '../data/run-repository';
import type { RunRepository } from '../data/run-repository';
import type { StorageProtection } from '../data/storage-protection';
import type { CampaignRun } from '../domain/campaign-run';
import {
  EXPORTED_AT,
  KNOWN_CAMPAIGN_IDS,
  makeCompletedRun,
  makeValidRun,
} from '../domain/test-fixtures';
import { createBackupScreen } from './backup-screen';
import type { BackupScreenDeps } from './backup-screen';
import type { BackupDeliveryResult, ShowSaveFilePicker } from './backup-delivery';

const TODAY = '2026-11-23';
const EXPECTED_FILENAME = 'marvel-champions-backup-2026-11-23.json';
const EXPORT_ERROR = 'No se ha podido exportar la copia de seguridad.';
const BACKUP_FORMAT = 'marvel-champions-campaign-backup';
const READ_ERROR = 'No se ha podido leer el archivo de copia de seguridad.';
const INVALID_JSON_ERROR = 'El archivo de copia de seguridad no contiene JSON válido.';
const INVALID_FORMAT_ERROR = 'El archivo no es una copia de seguridad de Marvel Champions.';
const UNSUPPORTED_VERSION_ERROR = 'La versión del archivo de copia de seguridad no es compatible.';
const INVALID_STRUCTURE_ERROR = 'La estructura del archivo de copia de seguridad no es válida.';
const IMPORT_ERROR = 'No se ha podido completar la importación.';
const PROTECTION_GRANTED =
  'El navegador ha aceptado proteger los datos frente al borrado automático.';
const PROTECTION_NOT_GRANTED =
  'El navegador puede borrar los datos si falta espacio en el dispositivo.';
const PROTECTION_UNAVAILABLE = 'Este navegador no permite solicitar protección adicional.';
const LAST_BACKUP_NEVER = 'Última copia de seguridad: nunca';
const LAST_BACKUP_TODAY = 'Última copia de seguridad: 2026-11-23';

interface BackupEnvelope {
  format: string;
  schemaVersion: number;
  exportedAt: string;
  runs: unknown[];
}

type DownloadFile = (filename: string, content: string) => void;
type ReadFile = (file: File) => Promise<string>;
type DeliverBackup = (filename: string, content: string) => Promise<BackupDeliveryResult>;

let mounted: HTMLElement | null = null;

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function textOf(element: Element): string {
  return (element.textContent ?? '').trim();
}

function feedbackText(root: HTMLElement): string {
  return textOf(required(root, '[data-role="backup-feedback"]'));
}

function exportButton(root: HTMLElement): HTMLButtonElement {
  return required(root, '[data-action="export-backup"]') as HTMLButtonElement;
}

function importButton(root: HTMLElement): HTMLButtonElement {
  return required(root, '[data-action="import-backup"]') as HTMLButtonElement;
}

function backupFileInput(root: HTMLElement): HTMLInputElement {
  return required(root, '[data-role="backup-file"]') as HTMLInputElement;
}

function selectBackupFile(root: HTMLElement, file: File): void {
  const input = backupFileInput(root);
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [file],
  });
  input.dispatchEvent(new Event('change'));
}

function importPreview(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-role="import-preview"]');
}

function confirmImportButton(root: HTMLElement): HTMLButtonElement {
  return required(root, '[data-action="confirm-import"]') as HTMLButtonElement;
}

function cancelImportButton(root: HTMLElement): HTMLButtonElement {
  return required(root, '[data-action="cancel-import"]') as HTMLButtonElement;
}

function previewCountText(
  preview: HTMLElement,
  field: 'imported' | 'ignored' | 'discarded',
): string {
  return textOf(required(preview, `[data-field="${field}"]`));
}

function normalizedText(element: Element): string {
  return textOf(element).replace(/\s+/g, ' ');
}

function expectImportPreview(
  root: HTMLElement,
  expected: { imported: number; ignored: number; discarded: number },
): HTMLElement {
  const preview = required(root, '[data-role="import-preview"]');
  expect(previewCountText(preview, 'imported')).toBe(String(expected.imported));
  expect(previewCountText(preview, 'ignored')).toBe(String(expected.ignored));
  expect(previewCountText(preview, 'discarded')).toBe(String(expected.discarded));
  expect(normalizedText(preview)).toContain(
    `Partidas importadas: ${expected.imported}, ignoradas: ${expected.ignored}, descartadas: ${expected.discarded}.`,
  );
  return preview;
}

function backupJson(runs: readonly unknown[]): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    schemaVersion: 2,
    exportedAt: EXPORTED_AT,
    runs,
  });
}

function exportSuccessMessage(count: number): string {
  return `Se ha exportado una copia de seguridad con ${count} partida(s).`;
}

function downloadStartedMessage(count: number): string {
  return `Se ha iniciado la descarga de la copia de seguridad con ${count} partida(s).`;
}

function sortedRunIds(runs: readonly unknown[]): string[] {
  return runs
    .map((run) => (run as { runId: string }).runId)
    .sort((left, right) => left.localeCompare(right));
}

function requiredParent(element: HTMLElement): HTMLElement {
  const parent = element.parentElement;
  if (parent === null) throw new Error('Expected a parent element');
  return parent;
}

function isFollowing(earlier: Node, later: Node): boolean {
  return (earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function requiredStatus(root: HTMLElement): HTMLElement {
  return required(root, '[data-role="backup-status"]');
}

function lastExportField(root: HTMLElement): HTMLElement {
  return required(root, '[data-field="last-export"]');
}

function protectionField(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-field="storage-protection"]');
}

function protectionFieldText(root: HTMLElement): string {
  return textOf(required(root, '[data-field="storage-protection"]'));
}

function createStorageProtection(
  options: {
    available?: boolean;
    persisted?: () => Promise<boolean>;
    persist?: () => Promise<boolean>;
  } = {},
) {
  const isPersisted = vi.fn<() => Promise<boolean>>(options.persisted ?? (async () => false));
  const requestPersist = vi.fn<() => Promise<boolean>>(options.persist ?? (async () => true));
  const storageProtection: StorageProtection = {
    available: options.available ?? true,
    isPersisted,
    requestPersist,
  };
  return { storageProtection, isPersisted, requestPersist };
}

function createDeps(
  repository: RunRepository,
  options: {
    metadata?: LocalMetadataRepository;
    storageProtection?: StorageProtection;
    deliverBackupFile?: BackupScreenDeps['deliverBackupFile'];
  } = {},
) {
  const downloadFile = vi.fn<DownloadFile>();
  const readFile = vi.fn<ReadFile>(async () => '');
  const counters = new InMemoryRunIdCounterStore();
  const metadata = options.metadata ?? new InMemoryLocalMetadataRepository();
  const storageProtection =
    options.storageProtection ?? createStorageProtection({ available: false }).storageProtection;
  const deps: BackupScreenDeps = {
    repository,
    counters,
    knownCampaignIds: KNOWN_CAMPAIGN_IDS,
    today: TODAY,
    readFile,
    downloadFile,
    metadata,
    storageProtection,
    ...(options.deliverBackupFile !== undefined
      ? { deliverBackupFile: options.deliverBackupFile }
      : {}),
  };
  return { deps, counters, downloadFile, readFile, metadata, storageProtection };
}

type ScreenHarness = ReturnType<typeof createDeps>;

function selectReadableBackup(
  root: HTMLElement,
  readFile: ScreenHarness['readFile'],
  content: string,
): File {
  const file = new File([content], 'backup.json', { type: 'application/json' });
  readFile.mockResolvedValueOnce(content);
  selectBackupFile(root, file);
  return file;
}

function mount(element: HTMLElement): void {
  mounted = element;
  document.body.append(element);
}

function mountScreen(
  initialRuns: readonly CampaignRun[] = [],
  options: {
    metadata?: LocalMetadataRepository;
    storageProtection?: StorageProtection;
    deliverBackupFile?: BackupScreenDeps['deliverBackupFile'];
  } = {},
) {
  const repository = new InMemoryRunRepository([...initialRuns]);
  const harness = createDeps(repository, options);
  const screen = createBackupScreen(harness.deps);
  mount(screen.element);
  return { ...harness, repository, screen };
}

function mountScreenWithDelivery(
  outcome: BackupDeliveryResult | Error,
  initialRuns: readonly CampaignRun[] = [makeValidRun()],
) {
  const repository = new InMemoryRunRepository([...initialRuns]);
  const { deps, downloadFile } = createDeps(repository);
  const deliverBackupFile = vi.fn<DeliverBackup>(async () => {
    if (outcome instanceof Error) {
      throw outcome;
    }
    return outcome;
  });
  const screen = createBackupScreen({ ...deps, deliverBackupFile });
  mount(screen.element);
  return { screen, repository, downloadFile, deliverBackupFile };
}

async function expectDeliveredBackup(
  deliverBackupFile: Mock<DeliverBackup>,
  expectedRunCount: number,
): Promise<void> {
  await vi.waitFor(() => expect(deliverBackupFile).toHaveBeenCalledTimes(1));
  const call = deliverBackupFile.mock.calls[0];
  expect(call).toBeDefined();
  if (call === undefined) return;
  const [filename, content] = call;
  expect(filename).toBe(EXPECTED_FILENAME);
  expect(typeof content).toBe('string');
  const envelope = JSON.parse(content) as BackupEnvelope;
  expect(envelope.format).toBe(BACKUP_FORMAT);
  expect(envelope.schemaVersion).toBe(2);
  expect(envelope.runs).toHaveLength(expectedRunCount);
}

afterEach(() => {
  mounted?.remove();
  mounted = null;
});

describe('createBackupScreen structure', () => {
  it('renders the backup heading, actions, JSON file input and empty live feedback without acting', async () => {
    const { screen, repository, downloadFile, readFile } = mountScreen([makeValidRun()]);
    const root = screen.element;
    const initialRuns = await repository.getAll();

    expect(root.tagName).toBe('SECTION');
    expect(root.dataset.role).toBe('backup');

    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(textOf(required(root, 'h1'))).toBe('Copia de seguridad');

    const exportControl = exportButton(root);
    expect(exportControl.tagName).toBe('BUTTON');
    expect(exportControl.type).toBe('button');
    expect(textOf(exportControl)).toBe('Exportar');

    const importControl = importButton(root);
    expect(importControl.tagName).toBe('BUTTON');
    expect(importControl.type).toBe('button');
    expect(textOf(importControl)).toBe('Importar');

    const fileInput = required(root, '[data-role="backup-file"]');
    expect(fileInput.tagName).toBe('INPUT');
    expect(fileInput).toBeInstanceOf(HTMLInputElement);
    expect((fileInput as HTMLInputElement).type).toBe('file');
    expect((fileInput as HTMLInputElement).multiple).toBe(false);

    const accepted = (fileInput.getAttribute('accept') ?? '')
      .split(',')
      .map((token) => token.trim());
    expect(accepted).toContain('.json');
    expect(accepted).toContain('application/json');
    expect(root.querySelectorAll('input[type="file"]')).toHaveLength(1);

    const feedback = required(root, '[data-role="backup-feedback"]');
    expect(feedback.tagName).toBe('P');
    expect(textOf(feedback)).toBe('');
    expect(['status', 'alert']).toContain(feedback.getAttribute('role'));
    const ariaLive = feedback.getAttribute('aria-live');
    expect(ariaLive).not.toBeNull();
    expect(['polite', 'assertive']).toContain(ariaLive);

    const buttons = Array.from(root.querySelectorAll('button'));
    expect(buttons.some((button) => /Guardar/i.test(textOf(button)))).toBe(false);

    await Promise.resolve();
    expect(downloadFile).not.toHaveBeenCalled();
    expect(readFile).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual(initialRuns);
  });
});

describe('createBackupScreen export', () => {
  it('downloads every latest run with the local date file name and reports the download-started count', async () => {
    const firstRun = makeValidRun();
    const { screen, repository, downloadFile } = mountScreen([firstRun]);
    const secondRun = makeCompletedRun({ runId: '001-SMPP-LEADERSHIP-002' });
    await repository.put(secondRun);
    const expectedRuns = await repository.getAll();

    exportButton(screen.element).click();

    await vi.waitFor(() => expect(downloadFile).toHaveBeenCalledTimes(1));
    const call = downloadFile.mock.calls[0];
    expect(call).toBeDefined();
    if (call === undefined) return;

    const [filename, content] = call;
    expect(filename).toBe(EXPECTED_FILENAME);
    expect(typeof content).toBe('string');

    const envelope = JSON.parse(content) as BackupEnvelope;
    expect(envelope.format).toBe('marvel-champions-campaign-backup');
    expect(envelope.schemaVersion).toBe(2);
    expect(typeof envelope.exportedAt).toBe('string');
    expect(Number.isNaN(Date.parse(envelope.exportedAt))).toBe(false);
    expect(envelope.runs).toHaveLength(expectedRuns.length);
    expect(envelope.runs).toEqual(expect.arrayContaining(expectedRuns));
    expect(sortedRunIds(envelope.runs)).toEqual(sortedRunIds(expectedRuns));

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(downloadStartedMessage(2)),
    );
    await expect(repository.getAll()).resolves.toEqual(expectedRuns);
  });

  it('downloads an empty runs array and reports zero runs when the store is empty', async () => {
    const { screen, downloadFile } = mountScreen([]);

    exportButton(screen.element).click();

    await vi.waitFor(() => expect(downloadFile).toHaveBeenCalledTimes(1));
    const call = downloadFile.mock.calls[0];
    expect(call).toBeDefined();
    if (call === undefined) return;

    const [filename, content] = call;
    expect(filename).toBe(EXPECTED_FILENAME);

    const envelope = JSON.parse(content) as BackupEnvelope;
    expect(envelope.format).toBe('marvel-champions-campaign-backup');
    expect(envelope.schemaVersion).toBe(2);
    expect(envelope.runs).toEqual([]);

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(downloadStartedMessage(0)),
    );
  });

  it('reports the export error without success or a download when reading the runs fails', async () => {
    const repository = new InMemoryRunRepository([makeValidRun()]);
    const { deps, downloadFile } = createDeps(repository);
    const screen = createBackupScreen(deps);
    // The status block has already read the run count on open; reject the export read.
    vi.spyOn(repository, 'getAll').mockRejectedValueOnce(new Error('storage unavailable'));
    mount(screen.element);

    exportButton(screen.element).click();

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(EXPORT_ERROR));
    expect(feedbackText(screen.element)).not.toContain('Se ha exportado');
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('reports the export error without success when the download itself fails', async () => {
    const repository = new InMemoryRunRepository([makeValidRun()]);
    const { deps } = createDeps(repository);
    const downloadFile = vi.fn<DownloadFile>(() => {
      throw new Error('download blocked');
    });
    const screen = createBackupScreen({ ...deps, downloadFile });
    mount(screen.element);

    exportButton(screen.element).click();

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(EXPORT_ERROR));
    expect(feedbackText(screen.element)).not.toContain('Se ha exportado');
    expect(downloadFile).toHaveBeenCalledTimes(1);
  });

  for (const deliveryResult of ['saved', 'shared'] as const) {
    it(`reports export success after the injected delivery resolves with ${deliveryResult}`, async () => {
      const { screen, downloadFile, deliverBackupFile } =
        mountScreenWithDelivery(deliveryResult);

      exportButton(screen.element).click();

      await expectDeliveredBackup(deliverBackupFile, 1);
      await vi.waitFor(() =>
        expect(feedbackText(screen.element)).toBe(exportSuccessMessage(1)),
      );
      expect(downloadFile).not.toHaveBeenCalled();
    });
  }

  it('leaves feedback empty and does not download when the injected delivery is cancelled', async () => {
    const repository = new InMemoryRunRepository([makeValidRun()]);
    const { deps, downloadFile } = createDeps(repository);
    let resolveDelivery: ((result: BackupDeliveryResult) => void) | undefined;
    const deliverBackupFile = vi.fn<DeliverBackup>(
      () =>
        new Promise<BackupDeliveryResult>((resolve) => {
          resolveDelivery = resolve;
        }),
    );
    const screen = createBackupScreen({ ...deps, deliverBackupFile });
    mount(screen.element);

    exportButton(screen.element).click();

    await expectDeliveredBackup(deliverBackupFile, 1);
    resolveDelivery?.('cancelled');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(feedbackText(screen.element)).toBe('');
    expect(feedbackText(screen.element)).not.toContain('Se ha exportado');
    expect(feedbackText(screen.element)).not.toBe(EXPORT_ERROR);
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('reports the export error without success when the injected delivery rejects', async () => {
    const { screen, downloadFile, deliverBackupFile } = mountScreenWithDelivery(
      new Error('delivery failed'),
    );

    exportButton(screen.element).click();

    await expectDeliveredBackup(deliverBackupFile, 1);
    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(EXPORT_ERROR));
    expect(feedbackText(screen.element)).not.toContain('Se ha exportado');
    expect(downloadFile).not.toHaveBeenCalled();
  });
});

describe('createBackupScreen import validation', () => {
  it('opens the file chooser when Importar is clicked', () => {
    const { screen } = mountScreen();
    const input = backupFileInput(screen.element);
    const clickSpy = vi.spyOn(input, 'click');

    importButton(screen.element).click();

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('reports an unreadable file without preview, repository writes or counter updates', async () => {
    const initialRuns = [makeValidRun()];
    const { screen, repository, counters, readFile } = mountScreen(initialRuns);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');
    const reserveSpy = vi.spyOn(counters, 'reserve');
    const file = new File(
      ['{"format":"marvel-champions-campaign-backup"}'],
      'backup.json',
      { type: 'application/json' },
    );
    readFile.mockRejectedValueOnce(new Error('unreadable'));

    selectBackupFile(screen.element, file);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(READ_ERROR));
    expect(importPreview(screen.element)).toBeNull();
    expect(readFile).toHaveBeenCalledTimes(1);
    expect(readFile).toHaveBeenCalledWith(file);
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual(initialRuns);
    expect(observeSpy).not.toHaveBeenCalled();
    expect(reserveSpy).not.toHaveBeenCalled();
  });

  const invalidFileCases: ReadonlyArray<{
    readonly name: string;
    readonly content: string;
    readonly expectedMessage: string;
  }> = [
    {
      name: 'invalid JSON',
      content: '{bad',
      expectedMessage: INVALID_JSON_ERROR,
    },
    {
      name: 'a non-backup format',
      content: JSON.stringify({
        format: 'other',
        schemaVersion: 2,
        exportedAt: EXPORTED_AT,
        runs: [],
      }),
      expectedMessage: INVALID_FORMAT_ERROR,
    },
    {
      name: 'a newer schema version',
      content: JSON.stringify({
        format: BACKUP_FORMAT,
        schemaVersion: 3,
        exportedAt: EXPORTED_AT,
        runs: [],
      }),
      expectedMessage: UNSUPPORTED_VERSION_ERROR,
    },
    {
      name: 'a malformed envelope',
      content: JSON.stringify({
        format: BACKUP_FORMAT,
        schemaVersion: 2,
      }),
      expectedMessage: INVALID_STRUCTURE_ERROR,
    },
  ];

  for (const testCase of invalidFileCases) {
    it(`rejects ${testCase.name} with its message, no preview, writes or counter updates`, async () => {
      const initialRuns = [makeValidRun()];
      const { screen, repository, counters, readFile } = mountScreen(initialRuns);
      const putSpy = vi.spyOn(repository, 'put');
      const deleteSpy = vi.spyOn(repository, 'delete');
      const observeSpy = vi.spyOn(counters, 'observe');
      const file = new File([testCase.content], 'backup.json', { type: 'application/json' });
      readFile.mockResolvedValueOnce(testCase.content);

      selectBackupFile(screen.element, file);

      await vi.waitFor(() =>
        expect(feedbackText(screen.element)).toBe(testCase.expectedMessage),
      );
      expect(importPreview(screen.element)).toBeNull();
      expect(putSpy).not.toHaveBeenCalled();
      expect(deleteSpy).not.toHaveBeenCalled();
      await expect(repository.getAll()).resolves.toEqual(initialRuns);
      expect(observeSpy).not.toHaveBeenCalled();
    });
  }

  it('clears a previous error when a valid empty backup is selected next', async () => {
    const initialRuns = [makeValidRun()];
    const { screen, repository, counters, readFile } = mountScreen(initialRuns);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');
    const invalidFile = new File(['{bad'], 'invalid.json', { type: 'application/json' });
    readFile.mockResolvedValueOnce('{bad');
    selectBackupFile(screen.element, invalidFile);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(INVALID_JSON_ERROR));

    const validBackupText = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [],
    });
    const validFile = new File([validBackupText], 'empty-backup.json', {
      type: 'application/json',
    });
    readFile.mockResolvedValueOnce(validBackupText);
    selectBackupFile(screen.element, validFile);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(''));
    expect(readFile).toHaveBeenLastCalledWith(validFile);
    await expect(repository.getAll()).resolves.toEqual(initialRuns);
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
  });

  it('replaces a previous error when a second invalid file is selected', async () => {
    const initialRuns = [makeValidRun()];
    const { screen, repository, counters, readFile } = mountScreen(initialRuns);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');
    const invalidJsonFile = new File(['{bad'], 'invalid.json', { type: 'application/json' });
    readFile.mockResolvedValueOnce('{bad');
    selectBackupFile(screen.element, invalidJsonFile);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(INVALID_JSON_ERROR));

    const wrongFormatText = JSON.stringify({
      format: 'other',
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [],
    });
    const wrongFormatFile = new File([wrongFormatText], 'wrong-format.json', {
      type: 'application/json',
    });
    readFile.mockResolvedValueOnce(wrongFormatText);
    selectBackupFile(screen.element, wrongFormatFile);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(INVALID_FORMAT_ERROR));
    expect(feedbackText(screen.element)).not.toBe(INVALID_JSON_ERROR);
    expect(importPreview(screen.element)).toBeNull();
    await expect(repository.getAll()).resolves.toEqual(initialRuns);
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
  });
});

describe('createBackupScreen import preview and confirmation', () => {
  it('shows the preview counts, text and actions without writing or updating counters', async () => {
    const existingRun = makeValidRun();
    const firstNewRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const secondNewRun = makeCompletedRun({ runId: '001-SMPP-LEADERSHIP-003' });
    const unknownCampaignRun = makeValidRun({
      runId: '001-SMPP-LEADERSHIP-004',
      campaignId: '999',
    });
    const { screen, repository, counters, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');
    const reserveSpy = vi.spyOn(counters, 'reserve');
    const content = backupJson([
      firstNewRun,
      secondNewRun,
      existingRun,
      { runId: 'broken' },
      unknownCampaignRun,
    ]);

    const file = selectReadableBackup(screen.element, readFile, content);

    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 2, ignored: 1, discarded: 2 });

    const confirmButton = confirmImportButton(screen.element);
    expect(confirmButton.tagName).toBe('BUTTON');
    expect(confirmButton.type).toBe('button');
    expect(textOf(confirmButton)).toBe('Confirmar importación');

    const cancelButton = cancelImportButton(screen.element);
    expect(cancelButton.tagName).toBe('BUTTON');
    expect(cancelButton.type).toBe('button');
    expect(textOf(cancelButton)).toBe('Cancelar');

    expect(feedbackText(screen.element)).toBe('');
    expect(readFile).toHaveBeenCalledTimes(1);
    expect(readFile).toHaveBeenCalledWith(file);
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    expect(reserveSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });

  it('imports the first duplicate run id once and discards later duplicates', async () => {
    const firstOccurrence = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const duplicateOccurrence = makeCompletedRun({ runId: firstOccurrence.runId });
    const { screen, repository, readFile } = mountScreen();
    const putSpy = vi.spyOn(repository, 'put');

    selectReadableBackup(
      screen.element,
      readFile,
      backupJson([firstOccurrence, duplicateOccurrence]),
    );
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 1 });

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 1 importadas, 0 ignoradas y 1 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledWith(firstOccurrence);
    await expect(repository.getAll()).resolves.toEqual([firstOccurrence]);
  });

  it('previews and confirms an empty backup with zero counts and no writes', async () => {
    const existingRun = makeValidRun();
    const { screen, repository, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');

    selectReadableBackup(screen.element, readFile, backupJson([]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 0, ignored: 0, discarded: 0 });

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 0 importadas, 0 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });

  it('confirms only new runs, updates counters, shows the completion message and removes the preview', async () => {
    const existingRun = makeValidRun();
    const incomingExistingRun = makeCompletedRun({ runId: existingRun.runId });
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, counters, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');

    selectReadableBackup(
      screen.element,
      readFile,
      backupJson([incomingExistingRun, newRun]),
    );
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 1, discarded: 0 });

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 1 importadas, 1 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledWith(newRun);
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).toHaveBeenCalledTimes(1);
    const observedIds = observeSpy.mock.calls[0]?.[0] ?? [];
    expect([...observedIds].sort((left, right) => left.localeCompare(right))).toEqual([
      existingRun.runId,
      newRun.runId,
    ]);
    const stored = await repository.getAll();
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(expect.arrayContaining([existingRun, newRun]));
  });

  it('cancels a pending preview without writes, counter updates or completion message', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, counters, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');

    selectReadableBackup(screen.element, readFile, backupJson([existingRun, newRun]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 1, discarded: 0 });

    cancelImportButton(screen.element).click();

    await vi.waitFor(() => expect(importPreview(screen.element)).toBeNull());
    expect(feedbackText(screen.element)).toBe('');
    expect(feedbackText(screen.element)).not.toContain('Importación completada');
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });

  it('previews zero imports and writes nothing when the same backup is selected again', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const content = backupJson([existingRun, newRun]);

    selectReadableBackup(screen.element, readFile, content);
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 1, discarded: 0 });
    confirmImportButton(screen.element).click();
    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 1 importadas, 1 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();

    selectReadableBackup(screen.element, readFile, content);
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 0, ignored: 2, discarded: 0 });
    expect(feedbackText(screen.element)).toBe('');
    putSpy.mockClear();

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 0 importadas, 2 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    const stored = await repository.getAll();
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(expect.arrayContaining([existingRun, newRun]));
  });

  it('recomputes the merge at confirmation, ignores a locally created run and preserves local data', async () => {
    const incomingRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const localRun = makeCompletedRun({ runId: incomingRun.runId });
    const { screen, repository, counters, readFile } = mountScreen();
    const putSpy = vi.spyOn(repository, 'put');
    const observeSpy = vi.spyOn(counters, 'observe');

    selectReadableBackup(screen.element, readFile, backupJson([incomingRun]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });

    await repository.put(localRun);
    putSpy.mockClear();

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 0 importadas, 1 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([localRun]);
    const observedIds = observeSpy.mock.calls[0]?.[0] ?? [];
    expect([...observedIds].sort((left, right) => left.localeCompare(right))).toEqual([
      localRun.runId,
    ]);
  });

  it('keeps the preview after a persistence failure and succeeds on retry without duplicates', async () => {
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, readFile } = mountScreen();
    const originalPut = repository.put.bind(repository);
    let shouldFail = true;
    const putSpy = vi.spyOn(repository, 'put').mockImplementation(async (run) => {
      if (shouldFail) {
        shouldFail = false;
        throw new Error('storage full');
      }
      await originalPut(run);
    });

    selectReadableBackup(screen.element, readFile, backupJson([newRun]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });

    confirmImportButton(screen.element).click();

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(IMPORT_ERROR));
    expect(feedbackText(screen.element)).not.toContain('Importación completada');
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });
    expect(putSpy).toHaveBeenCalledTimes(1);
    await expect(repository.getAll()).resolves.toEqual([]);

    confirmImportButton(screen.element).click();

    await vi.waitFor(() =>
      expect(feedbackText(screen.element)).toBe(
        'Importación completada: 1 importadas, 0 ignoradas y 0 descartadas.',
      ),
    );
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).toHaveBeenCalledTimes(2);
    await expect(repository.getAll()).resolves.toEqual([newRun]);
  });

  it('removes a pending preview and shows the error when an invalid file is selected next', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, counters, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(counters, 'observe');

    selectReadableBackup(screen.element, readFile, backupJson([existingRun, newRun]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 1, discarded: 0 });

    const invalidFile = new File(['{bad'], 'invalid.json', { type: 'application/json' });
    readFile.mockResolvedValueOnce('{bad');
    selectBackupFile(screen.element, invalidFile);

    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(INVALID_JSON_ERROR));
    expect(importPreview(screen.element)).toBeNull();
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });

  it('shows the new preview and clears the error when a valid file is selected after an invalid one', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, repository, counters, readFile } = mountScreen([existingRun]);
    const putSpy = vi.spyOn(repository, 'put');
    const observeSpy = vi.spyOn(counters, 'observe');

    const invalidFile = new File(['{bad'], 'invalid.json', { type: 'application/json' });
    readFile.mockResolvedValueOnce('{bad');
    selectBackupFile(screen.element, invalidFile);
    await vi.waitFor(() => expect(feedbackText(screen.element)).toBe(INVALID_JSON_ERROR));
    expect(importPreview(screen.element)).toBeNull();

    selectReadableBackup(screen.element, readFile, backupJson([newRun]));
    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });
    expect(feedbackText(screen.element)).toBe('');
    expect(putSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });
});

describe('createBackupScreen file selection handling', () => {
  it('clears the file input value after handling a selection so the same file can be chosen again', async () => {
    const { screen, readFile } = mountScreen();
    const input = backupFileInput(screen.element);
    let inputValue = 'C:\\fakepath\\backup.json';
    Object.defineProperty(input, 'value', {
      configurable: true,
      get: () => inputValue,
      set: (next: string) => {
        inputValue = next;
      },
    });

    selectReadableBackup(screen.element, readFile, backupJson([]));

    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expect(input.value).toBe('');
  });

  it('ignores a slower earlier file selection that settles after a newer selection', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const { screen, readFile } = mountScreen([existingRun]);

    let resolveSlow: ((content: string) => void) | undefined;
    const slowRead = new Promise<string>((resolve) => {
      resolveSlow = resolve;
    });
    readFile.mockReturnValueOnce(slowRead);
    const slowFile = new File(['{"slow":true}'], 'slow.json', { type: 'application/json' });
    selectBackupFile(screen.element, slowFile);

    const fastContent = backupJson([newRun]);
    const fastFile = new File([fastContent], 'fast.json', { type: 'application/json' });
    readFile.mockResolvedValueOnce(fastContent);
    selectBackupFile(screen.element, fastFile);

    await vi.waitFor(() => expect(importPreview(screen.element)).not.toBeNull());
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });
    expect(feedbackText(screen.element)).toBe('');

    resolveSlow?.('{bad');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(readFile).toHaveBeenCalledTimes(2);
    expect(importPreview(screen.element)).not.toBeNull();
    expectImportPreview(screen.element, { imported: 1, ignored: 0, discarded: 0 });
    expect(feedbackText(screen.element)).toBe('');
    expect(feedbackText(screen.element)).not.toBe(INVALID_JSON_ERROR);
  });
});

describe('createBackupScreen data protection status block', () => {
  for (const scenario of [
    { label: 'with persisted runs', runs: [makeValidRun()] },
    { label: 'with an empty store', runs: [] },
  ]) {
    it(`renders the static status block ${scenario.label}`, async () => {
      const { screen } = mountScreen(scenario.runs);
      const root = screen.element;
      const status = requiredStatus(root);

      expect(status.querySelectorAll('h2')).toHaveLength(1);
      expect(textOf(required(status, 'h2'))).toBe('Protección de los datos');
      expect(textOf(lastExportField(root))).toBe(LAST_BACKUP_NEVER);
      expect(status.getAttribute('role')).toBeNull();
      expect(status.getAttribute('aria-live')).toBeNull();
      expect(status.querySelector('[role="status"]')).toBeNull();
      expect(status.querySelector('[role="alert"]')).toBeNull();
      expect(status.querySelector('[aria-live]')).toBeNull();
      expect(lastExportField(root).getAttribute('role')).toBeNull();
      expect(lastExportField(root).getAttribute('aria-live')).toBeNull();

      await vi.waitFor(() => expect(protectionField(root)).not.toBeNull());
      expect(protectionField(root)?.getAttribute('role')).toBeNull();
      expect(protectionField(root)?.getAttribute('aria-live')).toBeNull();
      expect(protectionFieldText(root)).toBe(PROTECTION_UNAVAILABLE);
    });
  }

  it('places the status block after the actions and before the file input and pending import preview', async () => {
    const { screen, readFile } = mountScreen([makeValidRun()]);
    const root = screen.element;
    const content = backupJson([makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' })]);
    selectReadableBackup(root, readFile, content);
    await vi.waitFor(() => expect(importPreview(root)).not.toBeNull());

    const actions = requiredParent(exportButton(root));
    const status = requiredStatus(root);
    const fileInput = backupFileInput(root);
    const preview = required(root, '[data-role="import-preview"]');
    const feedback = required(root, '[data-role="backup-feedback"]');

    expect(isFollowing(actions, status)).toBe(true);
    expect(isFollowing(status, fileInput)).toBe(true);
    expect(isFollowing(status, preview)).toBe(true);
    expect(isFollowing(preview, feedback)).toBe(true);
  });

  it('renders the granted protection message', async () => {
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => true,
    });
    const { screen } = mountScreen([makeValidRun()], { storageProtection });

    await vi.waitFor(() => expect(protectionField(screen.element)).not.toBeNull());

    expect(protectionFieldText(screen.element)).toBe(PROTECTION_GRANTED);
    expect(requestPersist).not.toHaveBeenCalled();
  });

  it('renders the not-granted protection message for a non-persistent origin without runs', async () => {
    const { storageProtection } = createStorageProtection({
      persisted: async () => false,
    });
    const { screen } = mountScreen([], { storageProtection });

    await vi.waitFor(() => expect(protectionField(screen.element)).not.toBeNull());

    expect(protectionFieldText(screen.element)).toBe(PROTECTION_NOT_GRANTED);
  });

  it('renders the not-granted protection message when the persisted check rejects', async () => {
    const { storageProtection } = createStorageProtection({
      persisted: async () => {
        throw new Error('persisted check failed');
      },
    });
    const { screen } = mountScreen([], { storageProtection });

    await vi.waitFor(() => expect(protectionField(screen.element)).not.toBeNull());

    expect(protectionFieldText(screen.element)).toBe(PROTECTION_NOT_GRANTED);
  });

  it('renders the unavailable protection message when the API is unavailable', async () => {
    const { storageProtection, requestPersist } = createStorageProtection({ available: false });
    const { screen } = mountScreen([makeValidRun()], { storageProtection });

    await vi.waitFor(() => expect(protectionField(screen.element)).not.toBeNull());

    expect(protectionFieldText(screen.element)).toBe(PROTECTION_UNAVAILABLE);
    expect(requestPersist).not.toHaveBeenCalled();
  });

  it('renders the last-backup date while protection is pending and stays operable', async () => {
    let resolvePersisted: ((value: boolean) => void) | undefined;
    const pendingPersisted = new Promise<boolean>((resolve) => {
      resolvePersisted = resolve;
    });
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: () => pendingPersisted,
    });
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
    const { screen } = mountScreen([makeValidRun()], { metadata, storageProtection });
    const root = screen.element;

    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-12-21'),
    );
    expect(protectionField(root)).toBeNull();
    expect(exportButton(root).disabled).toBe(false);
    expect(importButton(root).disabled).toBe(false);

    exportButton(root).click();
    await vi.waitFor(() => expect(feedbackText(root)).toBe(downloadStartedMessage(1)));
    expect(protectionField(root)).toBeNull();
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-12-21');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-12-21',
      persistenceRequested: true,
    });
    expect(requestPersist).not.toHaveBeenCalled();

    resolvePersisted?.(true);
    await vi.waitFor(() => expect(protectionField(root)).not.toBeNull());
    expect(protectionFieldText(root)).toBe(PROTECTION_GRANTED);
  });
});

describe('createBackupScreen export and backup date metadata', () => {
  it('stores and displays the local date on a successful export', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => 'saved');
    const { screen } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
      deliverBackupFile,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(feedbackText(root)).toBe(exportSuccessMessage(1)));
    await vi.waitFor(() => expect(textOf(lastExportField(root))).toBe(LAST_BACKUP_TODAY));
    expect(await metadata.read()).toEqual({
      lastBackupDate: TODAY,
      persistenceRequested: true,
    });
  });

  it('shows the download-started message and leaves the date unchanged on the download fallback', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { screen, downloadFile } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(downloadFile).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(feedbackText(root)).toBe(downloadStartedMessage(1)));
    expect(feedbackText(root)).not.toContain('Se ha exportado');
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('stores and displays the local date for a zero-run export without requesting persistence', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const { storageProtection, requestPersist } = createStorageProtection();
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => 'saved');
    const { screen } = mountScreen([], { metadata, storageProtection, deliverBackupFile });
    const root = screen.element;
    await vi.waitFor(() => expect(protectionField(root)).not.toBeNull());
    expect(protectionFieldText(root)).toBe(PROTECTION_NOT_GRANTED);
    expect(requestPersist).not.toHaveBeenCalled();

    exportButton(root).click();

    await vi.waitFor(() => expect(feedbackText(root)).toBe(exportSuccessMessage(0)));
    await vi.waitFor(() => expect(textOf(lastExportField(root))).toBe(LAST_BACKUP_TODAY));
    expect(await metadata.read()).toEqual({ lastBackupDate: TODAY, persistenceRequested: false });
  });

  it('ignores a second export activation while the first export is still pending', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { deps } = createDeps(new InMemoryRunRepository([makeValidRun()]), {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    let resolveDelivery: ((result: BackupDeliveryResult) => void) | undefined;
    const deliverBackupFile = vi.fn<DeliverBackup>(
      () =>
        new Promise<BackupDeliveryResult>((resolve) => {
          resolveDelivery = resolve;
        }),
    );
    const screen = createBackupScreen({ ...deps, deliverBackupFile });
    mount(screen.element);
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();
    await vi.waitFor(() => expect(deliverBackupFile).toHaveBeenCalledTimes(1));
    exportButton(root).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(deliverBackupFile).toHaveBeenCalledTimes(1);

    resolveDelivery?.('saved');
    await vi.waitFor(() => expect(feedbackText(root)).toBe(exportSuccessMessage(1)));
    await vi.waitFor(() => expect(textOf(lastExportField(root))).toBe(LAST_BACKUP_TODAY));
  });

  it('leaves feedback empty and the date unchanged when the native save dialog is cancelled', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const previousShowSaveFilePicker = window.showSaveFilePicker;
    const showSaveFilePicker = vi.fn<ShowSaveFilePicker>(async () => {
      throw new DOMException('cancelled', 'AbortError');
    });
    window.showSaveFilePicker = showSaveFilePicker;
    try {
      const { screen, downloadFile } = mountScreen([makeValidRun()], {
        metadata,
        storageProtection: createStorageProtection({ available: false }).storageProtection,
      });
      const root = screen.element;
      await vi.waitFor(() =>
        expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
      );

      exportButton(root).click();

      await vi.waitFor(() => expect(showSaveFilePicker).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(feedbackText(root)).toBe('');
      expect(downloadFile).not.toHaveBeenCalled();
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
      expect(await metadata.read()).toEqual({
        lastBackupDate: '2026-11-01',
        persistenceRequested: true,
      });
    } finally {
      if (previousShowSaveFilePicker === undefined) {
        delete window.showSaveFilePicker;
      } else {
        window.showSaveFilePicker = previousShowSaveFilePicker;
      }
    }
  });

  it('leaves the date unchanged when delivery is cancelled', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { deps } = createDeps(new InMemoryRunRepository([makeValidRun()]), {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => 'cancelled');
    const screen = createBackupScreen({ ...deps, deliverBackupFile });
    mount(screen.element);
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(deliverBackupFile).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(feedbackText(root)).toBe(''));
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('leaves the date unchanged when delivery rejects', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { deps } = createDeps(new InMemoryRunRepository([makeValidRun()]), {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => {
      throw new Error('delivery failed');
    });
    const screen = createBackupScreen({ ...deps, deliverBackupFile });
    mount(screen.element);
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(feedbackText(root)).toBe(EXPORT_ERROR));
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('leaves the date unchanged when the download fallback fails', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const repository = new InMemoryRunRepository([makeValidRun()]);
    const { deps } = createDeps(repository, {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const downloadFile = vi.fn<DownloadFile>(() => {
      throw new Error('download blocked');
    });
    const screen = createBackupScreen({ ...deps, downloadFile });
    mount(screen.element);
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(feedbackText(root)).toBe(EXPORT_ERROR));
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('leaves the date unchanged during import preview and cancellation', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { screen, readFile } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );
    const content = backupJson([makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' })]);

    selectReadableBackup(root, readFile, content);
    await vi.waitFor(() => expect(importPreview(root)).not.toBeNull());
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });

    cancelImportButton(root).click();
    await vi.waitFor(() => expect(importPreview(root)).toBeNull());
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('leaves the date unchanged after confirming an import', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { screen, readFile } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );
    const importedRun = makeValidRun({
      runId: '001-SMPP-LEADERSHIP-002',
      notes: 'imported run',
    });

    selectReadableBackup(root, readFile, backupJson([importedRun]));
    await vi.waitFor(() => expect(importPreview(root)).not.toBeNull());
    confirmImportButton(root).click();

    await vi.waitFor(() =>
      expect(feedbackText(root)).toBe('Importación completada: 1 importadas, 0 ignoradas y 0 descartadas.'),
    );
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('leaves the date unchanged when an invalid file is selected', async () => {
    const metadata = new InMemoryLocalMetadataRepository({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
    const { screen, readFile } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    selectReadableBackup(root, readFile, 'not json');

    await vi.waitFor(() => expect(feedbackText(root)).toBe(INVALID_JSON_ERROR));
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
    expect(await metadata.read()).toEqual({
      lastBackupDate: '2026-11-01',
      persistenceRequested: true,
    });
  });

  it('keeps the export success feedback and previous date when recording the date fails', async () => {
    const recordLastBackup = vi.fn(async () => {
      throw new Error('metadata write failed');
    });
    const metadata: LocalMetadataRepository = {
      read: vi.fn(async () => ({ lastBackupDate: '2026-11-01', persistenceRequested: true })),
      recordLastBackup,
      recordPersistenceRequest: vi.fn(async () => undefined),
    };
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => 'saved');
    const { screen } = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
      deliverBackupFile,
    });
    const root = screen.element;
    await vi.waitFor(() =>
      expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01'),
    );

    exportButton(root).click();

    await vi.waitFor(() => expect(feedbackText(root)).toBe(exportSuccessMessage(1)));
    await vi.waitFor(() => expect(recordLastBackup).toHaveBeenCalledWith(TODAY));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(feedbackText(root)).toBe(exportSuccessMessage(1));
    expect(textOf(lastExportField(root))).toBe('Última copia de seguridad: 2026-11-01');
  });
});

describe('createBackupScreen open storage protection', () => {
  it('triggers one persistence request and updates the protection field on open with persisted runs', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => false,
      persist: async () => true,
    });
    const { screen } = mountScreen([makeValidRun()], { metadata, storageProtection });
    const root = screen.element;

    await vi.waitFor(() => expect(protectionField(root)).not.toBeNull());

    expect(protectionFieldText(root)).toBe(PROTECTION_GRANTED);
    expect(requestPersist).toHaveBeenCalledTimes(1);
    expect(await metadata.read()).toEqual({ persistenceRequested: true });
    expect(feedbackText(root)).toBe('');
  });

  for (const outcome of ['denied', 'rejected'] as const) {
    it(`shows not-granted with no error when the open request is ${outcome}`, async () => {
      const metadata = new InMemoryLocalMetadataRepository();
      const persist =
        outcome === 'denied'
          ? async () => false
          : async () => {
              throw new Error('request failed');
            };
      const { storageProtection, requestPersist } = createStorageProtection({
        persisted: async () => false,
        persist,
      });
      const { screen } = mountScreen([makeValidRun()], { metadata, storageProtection });
      const root = screen.element;

      await vi.waitFor(() => expect(protectionField(root)).not.toBeNull());

      expect(protectionFieldText(root)).toBe(PROTECTION_NOT_GRANTED);
      expect(requestPersist).toHaveBeenCalledTimes(1);
      expect(feedbackText(root)).toBe('');
      expect(await metadata.read()).toEqual({ persistenceRequested: true });
    });
  }

  it('never repeats the request when the view is opened again after the attempt was recorded', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const { storageProtection, requestPersist } = createStorageProtection({
      persisted: async () => false,
      persist: async () => true,
    });
    const first = mountScreen([makeValidRun()], { metadata, storageProtection });
    await vi.waitFor(() => expect(protectionField(first.screen.element)).not.toBeNull());
    expect(requestPersist).toHaveBeenCalledTimes(1);
    first.screen.element.remove();

    const second = mountScreen([makeValidRun()], { metadata, storageProtection });
    await vi.waitFor(() => expect(protectionField(second.screen.element)).not.toBeNull());

    expect(protectionFieldText(second.screen.element)).toBe(PROTECTION_NOT_GRANTED);
    expect(requestPersist).toHaveBeenCalledTimes(1);
  });

  it('shows an export recorded by another view when the backup view opens later', async () => {
    const metadata = new InMemoryLocalMetadataRepository();
    const deliverBackupFile = vi.fn<DeliverBackup>(async () => 'saved');
    const first = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
      deliverBackupFile,
    });
    exportButton(first.screen.element).click();
    await vi.waitFor(() =>
      expect(feedbackText(first.screen.element)).toBe(exportSuccessMessage(1)),
    );
    await vi.waitFor(() => expect(textOf(lastExportField(first.screen.element))).toBe(LAST_BACKUP_TODAY));
    first.screen.element.remove();

    const second = mountScreen([makeValidRun()], {
      metadata,
      storageProtection: createStorageProtection({ available: false }).storageProtection,
    });

    await vi.waitFor(() =>
      expect(textOf(lastExportField(second.screen.element))).toBe(LAST_BACKUP_TODAY),
    );
  });
});
