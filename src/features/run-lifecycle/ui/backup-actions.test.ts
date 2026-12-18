import { describe, expect, it, vi } from 'vitest';

import { InMemoryRunIdCounterStore } from '../data/run-id-counter';
import { InMemoryRunRepository } from '../data/run-repository';
import {
  EXPORTED_AT,
  KNOWN_CAMPAIGN_IDS,
  makeCompletedRun,
  makeValidRun,
} from '../domain/test-fixtures';
import {
  confirmImportAction,
  exportBackupAction,
  previewImportAction,
} from './backup-actions';

interface BackupEnvelope {
  format: string;
  schemaVersion: number;
  exportedAt: string;
  runs: unknown[];
}

function createDeps(repository: InMemoryRunRepository) {
  return {
    repository,
    knownCampaignIds: KNOWN_CAMPAIGN_IDS,
    counters: new InMemoryRunIdCounterStore(),
    notify: vi.fn(),
  };
}

function sortedRunIds(runs: readonly unknown[]): string[] {
  return runs
    .map((run) => (run as { runId: string }).runId)
    .sort((left, right) => left.localeCompare(right));
}

function backupJson(runs: readonly unknown[]): string {
  return JSON.stringify({
    format: 'marvel-champions-campaign-backup',
    schemaVersion: 2,
    exportedAt: EXPORTED_AT,
    runs,
  });
}

describe('exportBackupAction', () => {
  it('returns a backup envelope with every persisted run without notifying or writing', async () => {
    const runs = [
      makeValidRun(),
      makeCompletedRun({ runId: '001-SMPP-LEADERSHIP-002' }),
    ];
    const repository = new InMemoryRunRepository(runs);
    const deps = createDeps(repository);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');

    const json = await exportBackupAction(deps);
    const envelope = JSON.parse(json) as BackupEnvelope;

    expect(envelope.format).toBe('marvel-champions-campaign-backup');
    expect(envelope.schemaVersion).toBe(2);
    expect(typeof envelope.exportedAt).toBe('string');
    expect(Number.isNaN(Date.parse(envelope.exportedAt))).toBe(false);
    expect(envelope.runs).toHaveLength(runs.length);
    expect(envelope.runs).toEqual(expect.arrayContaining(runs));
    expect(sortedRunIds(envelope.runs)).toEqual(sortedRunIds(runs));

    expect(deps.notify).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual(runs);
  });
});

describe('previewImportAction', () => {
  it('computes merge counts from local runs without notifying, writing or observing counters', async () => {
    const existingRun = makeValidRun();
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const unknownCampaignRun = makeValidRun({
      runId: '001-SMPP-LEADERSHIP-003',
      campaignId: '999',
    });
    const repository = new InMemoryRunRepository([existingRun]);
    const deps = createDeps(repository);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(deps.counters, 'observe');
    const backupText = JSON.stringify({
      format: 'marvel-champions-campaign-backup',
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [existingRun, newRun, { runId: 'broken' }, unknownCampaignRun],
    });

    const outcome = await previewImportAction(deps, backupText);

    expect(outcome.error).toBeUndefined();
    expect(outcome.result).toEqual({ imported: 1, ignored: 1, discarded: 2 });
    expect(deps.notify).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
    expect(observeSpy).not.toHaveBeenCalled();
  });

  it('reports invalid JSON with zero counts, notifies once and performs no writes or counter updates', async () => {
    const existingRun = makeValidRun();
    const repository = new InMemoryRunRepository([existingRun]);
    const deps = createDeps(repository);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(deps.counters, 'observe');

    const outcome = await previewImportAction(deps, '{bad');

    expect(outcome.error).toBe('INVALID_JSON');
    expect(outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 0 });
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'El archivo de copia de seguridad no contiene JSON válido.',
    );
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
    expect(observeSpy).not.toHaveBeenCalled();
  });
});

describe('confirmImportAction', () => {
  it('persists only new valid runs, preserves local runs, observes merged ids and reports actual counts', async () => {
    const existingRun = makeValidRun();
    const incomingExistingRun = makeCompletedRun({ runId: existingRun.runId });
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const unknownCampaignRun = makeValidRun({
      runId: '001-SMPP-LEADERSHIP-003',
      campaignId: '999',
    });
    const repository = new InMemoryRunRepository([existingRun]);
    const deps = createDeps(repository);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(deps.counters, 'observe');
    const backupText = backupJson([
      incomingExistingRun,
      newRun,
      { runId: 'broken' },
      unknownCampaignRun,
    ]);

    const outcome = await confirmImportAction(deps, backupText);

    expect(outcome.error).toBeUndefined();
    expect(outcome.result).toEqual({ imported: 1, ignored: 1, discarded: 2 });
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledWith(newRun);
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).toHaveBeenCalledTimes(1);
    const observedIds = observeSpy.mock.calls[0]?.[0] ?? [];
    expect([...observedIds].sort((left, right) => left.localeCompare(right))).toEqual([
      existingRun.runId,
      newRun.runId,
    ]);
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'Importación completada: 1 importadas, 1 ignoradas y 2 descartadas.',
    );
    const stored = await repository.getAll();
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(expect.arrayContaining([existingRun, newRun]));
    await expect(repository.get(existingRun.runId)).resolves.toEqual(existingRun);
  });

  it('rejects an invalid backup without writes, counter updates or completion notification', async () => {
    const existingRun = makeValidRun();
    const repository = new InMemoryRunRepository([existingRun]);
    const deps = createDeps(repository);
    const putSpy = vi.spyOn(repository, 'put');
    const deleteSpy = vi.spyOn(repository, 'delete');
    const observeSpy = vi.spyOn(deps.counters, 'observe');

    const outcome = await confirmImportAction(deps, '{bad');

    expect(outcome.error).toBe('INVALID_JSON');
    expect(outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 0 });
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'El archivo de copia de seguridad no contiene JSON válido.',
    );
    expect(putSpy).not.toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([existingRun]);
  });

  it('propagates a persistence failure without completing and retries without duplicating runs', async () => {
    const firstRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const secondRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-003' });
    const repository = new InMemoryRunRepository();
    const deps = createDeps(repository);
    const observeSpy = vi.spyOn(deps.counters, 'observe');
    const originalPut = repository.put.bind(repository);
    let failSecondRunWrite = true;
    const putSpy = vi.spyOn(repository, 'put').mockImplementation(async (run) => {
      if (run.runId === secondRun.runId && failSecondRunWrite) {
        failSecondRunWrite = false;
        throw new Error('storage full');
      }
      await originalPut(run);
    });
    const backupText = backupJson([firstRun, secondRun]);

    await expect(confirmImportAction(deps, backupText)).rejects.toThrow('storage full');

    expect(deps.notify).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    await expect(repository.getAll()).resolves.toEqual([firstRun]);

    putSpy.mockRestore();
    const retryPutSpy = vi.spyOn(repository, 'put');

    const outcome = await confirmImportAction(deps, backupText);

    expect(retryPutSpy).toHaveBeenCalledTimes(1);
    expect(retryPutSpy).toHaveBeenCalledWith(secondRun);
    expect(outcome.error).toBeUndefined();
    expect(outcome.result).toEqual({ imported: 1, ignored: 1, discarded: 0 });
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify).toHaveBeenCalledWith(
      'Importación completada: 1 importadas, 1 ignoradas y 0 descartadas.',
    );
    expect(observeSpy).toHaveBeenCalledTimes(1);
    const mergedIds = observeSpy.mock.calls[0]?.[0] ?? [];
    expect([...mergedIds].sort((left, right) => left.localeCompare(right))).toEqual([
      firstRun.runId,
      secondRun.runId,
    ]);
    const stored = await repository.getAll();
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(expect.arrayContaining([firstRun, secondRun]));
  });
});
