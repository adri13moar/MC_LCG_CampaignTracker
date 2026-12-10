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
import { importBackupAction } from '../ui/backup-actions';
import { IndexedDbRunIdCounterStore } from './indexeddb-run-id-counter';
import { encodeBackup } from './backup-codec';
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

  it('advances the identifier counters from canonical imported ids only', async () => {
    const target = createRepository(targetName);
    const counters = new IndexedDbRunIdCounterStore({
      indexedDb: indexedDB,
      name: targetName,
    });
    const notify = vi.fn();
    const canonical = makeValidRun({ runId: '001-SMPP-LEADERSHIP-007' });
    const legacy = makeValidRun({ runId: 'legacy-uuid' });
    const backup = encodeBackup([canonical, legacy], EXPORTED_AT);

    const outcome = await importBackupAction(
      { repository: target, knownCampaignIds: KNOWN_CAMPAIGN_IDS, counters, notify },
      backup,
    );

    expect(outcome.error).toBeUndefined();
    const next = await counters.reserve('001', 'SMPP', 'LEADERSHIP');
    expect(next).toBe(8);
    expect(JSON.parse(exportBackup([canonical]))).not.toHaveProperty('counters');
  });
});
