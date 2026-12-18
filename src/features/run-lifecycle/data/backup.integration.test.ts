import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { exportBackup, importBackup } from '../domain/backup';
import {
  EXPORTED_AT,
  KNOWN_CAMPAIGN_IDS,
  makeAbandonedRun,
  makeCompletedRun,
  makeValidRun,
} from '../domain/test-fixtures';
import { confirmImportAction, previewImportAction } from '../ui/backup-actions';
import { IndexedDbRunIdCounterStore } from './indexeddb-run-id-counter';
import { BACKUP_FORMAT, encodeBackup } from '../domain/backup-codec';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import type { CampaignRun } from '../domain/campaign-run';

let databaseCounter = 0;
let sourceName: string;
let targetName: string;

beforeEach(() => {
  databaseCounter += 1;
  sourceName = `mc-lcg-backup-source-${databaseCounter}`;
  targetName = `mc-lcg-backup-target-${databaseCounter}`;
});

function createRepository(name: string): IndexedDbRunRepository {
  return new IndexedDbRunRepository({ indexedDb: indexedDB, name });
}

async function persistAll(repository: IndexedDbRunRepository, runs: CampaignRun[]): Promise<void> {
  for (const run of runs) {
    await repository.put(run);
  }
}

function sortRuns(runs: CampaignRun[]): CampaignRun[] {
  return [...runs].sort((a, b) => a.runId.localeCompare(b.runId));
}

function makeLegacyPlayer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    playerNumber: 1,
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspect: 'LEADERSHIP',
    currentHp: null,
    ...overrides,
  };
}

function makeLegacyRun(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const base = makeValidRun();
  return {
    ...base,
    ...overrides,
    players: overrides.players ?? [makeLegacyPlayer()],
  };
}

describe('export/import integration (SC-003, SC-004, SC-005)', () => {
  it('importing an exported backup into an empty store yields the same runs', async () => {
    const source = createRepository(sourceName);
    const sourceRuns = [
      makeValidRun(),
      makeCompletedRun({ runId: '001-CAPP-JUSTICE-001', campaignId: '002', endDate: '2026-11-19' }),
      makeAbandonedRun({ runId: '001-SMPP-AGGRESSION-001', endDate: '2026-11-18' }),
    ];
    await persistAll(source, sourceRuns);

    const backup = exportBackup(await source.getAll());
    const parsedBackup = JSON.parse(backup) as {
      schemaVersion: number;
      runs: Array<{ players: Array<Record<string, unknown>> }>;
    };
    expect(parsedBackup.schemaVersion).toBe(2);
    expect(parsedBackup.runs).toHaveLength(3);
    for (const run of parsedBackup.runs) {
      for (const player of run.players) {
        expect(Array.isArray(player.aspects)).toBe(true);
        expect(player).not.toHaveProperty('aspect');
      }
    }
    const target = createRepository(targetName);
    const local = await target.getAll();
    const imported = importBackup(local, backup, KNOWN_CAMPAIGN_IDS);

    expect(imported.outcome).toEqual({ result: { imported: 3, ignored: 0, discarded: 0 } });
    await persistAll(target, imported.runs);
    expect(sortRuns(await target.getAll())).toEqual(sortRuns(sourceRuns));
  });

  it('re-importing the same backup into the same store adds zero runs', async () => {
    const source = createRepository(sourceName);
    const sourceRuns = [makeValidRun(), makeCompletedRun({ runId: '001-CAPP-JUSTICE-001' })];
    await persistAll(source, sourceRuns);
    const backup = exportBackup(await source.getAll());

    const target = createRepository(targetName);
    const first = importBackup(await target.getAll(), backup, KNOWN_CAMPAIGN_IDS);
    await persistAll(target, first.runs);
    const beforeSecondImport = await target.getAll();

    const freshTarget = createRepository(targetName);
    const putSpy = vi.spyOn(freshTarget, 'put');
    const second = importBackup(beforeSecondImport, backup, KNOWN_CAMPAIGN_IDS);

    expect(second.outcome).toEqual({ result: { imported: 0, ignored: 2, discarded: 0 } });
    expect(second.runs).toEqual(beforeSecondImport);
    expect(putSpy).not.toHaveBeenCalled();
    await expect(freshTarget.getAll()).resolves.toEqual(beforeSecondImport);
  });

  it('rejects invalid backup before touching local IndexedDB data', async () => {
    const target = createRepository(targetName);
    const localRun = makeValidRun();
    await persistAll(target, [localRun]);
    const putSpy = vi.spyOn(target, 'put');

    const result = importBackup(await target.getAll(), '{invalid-json', KNOWN_CAMPAIGN_IDS);

    expect(result.outcome.error).toBe('INVALID_JSON');
    expect(result.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 0 });
    expect(result.runs).toEqual([localRun]);
    expect(putSpy).not.toHaveBeenCalled();
    await expect(target.getAll()).resolves.toEqual([localRun]);
  });

  it('discards invalid, unknown-campaign and duplicate runs while importing valid runs', async () => {
    const target = createRepository(targetName);
    const localRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
    await persistAll(target, [localRun]);
    const newRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const backup = encodeBackup(
      [
        localRun,
        newRun,
        newRun,
        makeValidRun({ runId: '999-UNKNOWN-LEADERSHIP-001', campaignId: '999' }),
        { runId: 'invalid' } as never,
      ],
      EXPORTED_AT,
    );

    const result = importBackup(await target.getAll(), backup, KNOWN_CAMPAIGN_IDS);

    expect(result.outcome).toEqual({ result: { imported: 1, ignored: 1, discarded: 3 } });
    await persistAll(target, result.runs);
    await expect(target.getAll()).resolves.toEqual([localRun, newRun]);
  });

  it('imports a v1 backup using legacy aspect conversion and discards invalid runs', async () => {
    const target = createRepository(targetName);
    const localRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
    await persistAll(target, [localRun]);
    const legacyLocalDuplicate = makeLegacyRun({ runId: localRun.runId });
    const legacyNormal = makeLegacyRun({
      runId: '001-SMPP-JUSTICE-002',
      notes: 'legacy normal',
      players: [makeLegacyPlayer({ aspect: 'JUSTICE' })],
    });
    const legacyAdam = makeLegacyRun({
      runId: '001-ADWA-LEADERSHIP-003',
      notes: 'legacy adam',
      players: [
        makeLegacyPlayer({ heroeId: 'ADWA', heroeName: 'Adam Warlock', aspect: 'LEADERSHIP' }),
      ],
    });
    const legacySpiderWoman = makeLegacyRun({
      runId: '001-SPWO-PROTECTION-004',
      notes: 'legacy spiderwoman',
      players: [
        makeLegacyPlayer({ heroeId: 'SPWO', heroeName: 'Spiderwoman', aspect: 'PROTECTION' }),
      ],
    });
    const invalidLegacy = makeLegacyRun({
      runId: '001-SMPP-LEADERSHIP-005',
      players: [makeLegacyPlayer({ aspect: 'UNKNOWN' })],
    });
    const backup = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      runs: [
        legacyLocalDuplicate,
        legacyNormal,
        legacyAdam,
        legacySpiderWoman,
        invalidLegacy,
        { runId: 'broken' },
      ],
    });

    const result = importBackup(await target.getAll(), backup, KNOWN_CAMPAIGN_IDS);

    expect(result.outcome.error).toBeUndefined();
    expect(result.outcome.result).toEqual({ imported: 3, ignored: 1, discarded: 2 });
    await persistAll(target, result.runs);

    const stored = await target.getAll();
    const byRunId = new Map(stored.map((run) => [run.runId, run]));
    expect(stored).toHaveLength(4);
    expect(byRunId.get('001-SMPP-LEADERSHIP-001')).toEqual(localRun);
    expect(byRunId.get('001-SMPP-JUSTICE-002')?.notes).toBe('legacy normal');
    expect(byRunId.get('001-SMPP-JUSTICE-002')?.players[0].aspects).toEqual(['JUSTICE']);
    expect(byRunId.get('001-ADWA-LEADERSHIP-003')?.notes).toBe('legacy adam');
    expect(byRunId.get('001-ADWA-LEADERSHIP-003')?.players[0].aspects).toEqual([]);
    expect(byRunId.get('001-SPWO-PROTECTION-004')?.notes).toBe('legacy spiderwoman');
    expect(byRunId.get('001-SPWO-PROTECTION-004')?.players[0].aspects).toEqual(['PROTECTION']);
    for (const run of stored) {
      for (const player of run.players) {
        expect(Array.isArray(player.aspects)).toBe(true);
        expect(player).not.toHaveProperty('aspect');
      }
    }
  });

  it('advances the identifier counters from canonical imported ids only', async () => {
    const target = createRepository(targetName);
    const counters = new IndexedDbRunIdCounterStore({
      indexedDb: indexedDB,
      name: targetName,
    });
    const notify = vi.fn();
    const deps = { repository: target, knownCampaignIds: KNOWN_CAMPAIGN_IDS, counters, notify };
    const canonical = makeValidRun({ runId: '001-SMPP-LEADERSHIP-007' });
    const legacy = makeValidRun({ runId: 'legacy-uuid' });
    const backup = encodeBackup([canonical, legacy], EXPORTED_AT);

    const preview = await previewImportAction(deps, backup);
    expect(preview.error).toBeUndefined();
    expect(preview.result).toEqual({ imported: 2, ignored: 0, discarded: 0 });
    expect(notify).not.toHaveBeenCalled();

    const outcome = await confirmImportAction(deps, backup);

    expect(outcome.error).toBeUndefined();
    expect(outcome.result).toEqual({ imported: 2, ignored: 0, discarded: 0 });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(
      'Importación completada: 2 importadas, 0 ignoradas y 0 descartadas.',
    );
    const next = await counters.reserve('001', 'SMPP', 'LEADERSHIP');
    expect(next).toBe(8);
    expect(JSON.parse(exportBackup([canonical]))).not.toHaveProperty('counters');
  });

  it('previews without writing or advancing counters, then confirms only new valid runs', async () => {
    const target = createRepository(targetName);
    const counters = new IndexedDbRunIdCounterStore({
      indexedDb: indexedDB,
      name: targetName,
    });
    const notify = vi.fn();
    const deps = { repository: target, knownCampaignIds: KNOWN_CAMPAIGN_IDS, counters, notify };
    const existingRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
    const localOnlyRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    await persistAll(target, [existingRun, localOnlyRun]);
    const existingVariant = makeCompletedRun({ runId: existingRun.runId });
    const newRun = makeValidRun({ runId: '001-SMPP-JUSTICE-005' });
    const unknownCampaignRun = makeValidRun({
      runId: '999-UNKNOWN-LEADERSHIP-001',
      campaignId: '999',
    });
    const backup = encodeBackup(
      [existingVariant, newRun, { runId: 'invalid' } as never, unknownCampaignRun],
      EXPORTED_AT,
    );
    const putSpy = vi.spyOn(target, 'put');
    const observeSpy = vi.spyOn(counters, 'observe');

    const preview = await previewImportAction(deps, backup);

    expect(preview.error).toBeUndefined();
    expect(preview.result).toEqual({ imported: 1, ignored: 1, discarded: 2 });
    expect(notify).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
    expect(sortRuns(await target.getAll())).toEqual(sortRuns([existingRun, localOnlyRun]));
    await expect(counters.reserve('001', 'SMPP', 'JUSTICE')).resolves.toBe(1);

    observeSpy.mockClear();
    putSpy.mockClear();
    const confirmed = await confirmImportAction(deps, backup);

    expect(confirmed.error).toBeUndefined();
    expect(confirmed.result).toEqual({ imported: 1, ignored: 1, discarded: 2 });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(
      'Importación completada: 1 importadas, 1 ignoradas y 2 descartadas.',
    );
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledWith(newRun);
    expect(sortRuns(await target.getAll())).toEqual(
      sortRuns([existingRun, localOnlyRun, newRun]),
    );
    await expect(counters.reserve('001', 'SMPP', 'JUSTICE')).resolves.toBe(6);

    notify.mockClear();
    putSpy.mockClear();
    observeSpy.mockClear();

    const secondPreview = await previewImportAction(deps, backup);

    expect(secondPreview.error).toBeUndefined();
    expect(secondPreview.result).toEqual({ imported: 0, ignored: 2, discarded: 2 });
    expect(notify).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
    expect(observeSpy).not.toHaveBeenCalled();
  });

  it('keeps already written runs and avoids duplicates when retrying after a persistence failure', async () => {
    const target = createRepository(targetName);
    const counters = new IndexedDbRunIdCounterStore({
      indexedDb: indexedDB,
      name: targetName,
    });
    const notify = vi.fn();
    const deps = { repository: target, knownCampaignIds: KNOWN_CAMPAIGN_IDS, counters, notify };
    const firstRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' });
    const secondRun = makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' });
    const backup = encodeBackup([firstRun, secondRun], EXPORTED_AT);
    const originalPut = target.put.bind(target);
    let writeCount = 0;
    const putSpy = vi.spyOn(target, 'put').mockImplementation(async (run) => {
      writeCount += 1;
      if (writeCount === 2) {
        throw new Error('storage full');
      }
      await originalPut(run);
    });

    await expect(confirmImportAction(deps, backup)).rejects.toThrow('storage full');

    expect(notify).not.toHaveBeenCalled();
    expect(sortRuns(await target.getAll())).toEqual([firstRun]);

    putSpy.mockRestore();
    const retryPutSpy = vi.spyOn(target, 'put');

    const retried = await confirmImportAction(deps, backup);

    expect(retried.error).toBeUndefined();
    expect(retried.result).toEqual({ imported: 1, ignored: 1, discarded: 0 });
    expect(retryPutSpy).toHaveBeenCalledTimes(1);
    expect(retryPutSpy).toHaveBeenCalledWith(secondRun);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(
      'Importación completada: 1 importadas, 1 ignoradas y 0 descartadas.',
    );
    expect(sortRuns(await target.getAll())).toEqual(sortRuns([firstRun, secondRun]));
  });
});
