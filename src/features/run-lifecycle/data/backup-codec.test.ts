import { describe, expect, it } from 'vitest';

import {
  BACKUP_FORMAT,
  CURRENT_SCHEMA_VERSION,
  decodeBackup,
  encodeBackup,
  isValidRun,
} from './backup-codec';
import { exportBackup, importBackup, mergeRuns } from '../domain/backup';
import { EXPORTED_AT, KNOWN_CAMPAIGN_IDS, cloneDeep, makeValidRun } from '../domain/test-fixtures';

describe('backup-codec', () => {
  it('encodes backup envelope with format, schema version, exportedAt and runs only', () => {
    const run = makeValidRun();
    const json = encodeBackup([run], EXPORTED_AT);
    const parsed = JSON.parse(json) as Record<string, unknown>;

    expect(parsed).toEqual({
      format: BACKUP_FORMAT,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: EXPORTED_AT,
      runs: [run],
    });
    expect(parsed).not.toHaveProperty('campaigns');
    expect(parsed).not.toHaveProperty('definitions');
  });

  it('decodeBackup accepts a valid envelope', () => {
    const json = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      runs: [makeValidRun()],
    });

    const result = decodeBackup(json);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.envelope.runs).toHaveLength(1);
  });

  it('rejects invalid JSON', () => {
    const result = decodeBackup('{not-json');
    expect(result).toEqual({ ok: false, reason: 'INVALID_JSON' });
  });

  it('rejects wrong format', () => {
    const result = decodeBackup(
      JSON.stringify({ format: 'other', schemaVersion: 1, exportedAt: EXPORTED_AT, runs: [] }),
    );
    expect(result).toEqual({ ok: false, reason: 'INVALID_FORMAT' });
  });

  it('rejects unsupported or newer schema version', () => {
    const result = decodeBackup(
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 999, exportedAt: EXPORTED_AT, runs: [] }),
    );
    expect(result).toEqual({ ok: false, reason: 'UNSUPPORTED_VERSION' });
  });

  it('rejects invalid envelope structure before any mutation', () => {
    const missingRuns = decodeBackup(JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 1, exportedAt: EXPORTED_AT }));
    expect(missingRuns).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' });

    const runsNotArray = decodeBackup(
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 1, exportedAt: EXPORTED_AT, runs: {} }),
    );
    expect(runsNotArray).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' });
  });

  it('mergeRuns ignores existing local IDs, imports new valid runs, and discards invalid/unknown/duplicate backup runs', () => {
    const local = [makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' })];
    const incoming = [
      makeValidRun({ runId: '001-SMPP-LEADERSHIP-001', status: 'COMPLETED', endDate: '2026-11-19' }),
      makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' }),
      makeValidRun({ runId: '001-SMPP-LEADERSHIP-002', status: 'ABANDONED', endDate: '2026-11-18' }),
      makeValidRun({ runId: '999-UNKNOWN-LEADERSHIP-001', campaignId: '999' }),
      { runId: 'broken' } as never,
    ];

    const result = mergeRuns(local, incoming, KNOWN_CAMPAIGN_IDS);

    expect(result.runs.map((run) => run.runId)).toEqual(['001-SMPP-LEADERSHIP-001', '001-SMPP-LEADERSHIP-002']);
    expect(result.runs[0]).toEqual(local[0]);
    expect(result.result).toEqual({ imported: 1, ignored: 1, discarded: 3 });
  });

  it('mergeRuns leaves local runs not present in the import untouched', () => {
    const local = [makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' }), makeValidRun({ runId: '001-CAPP-JUSTICE-001' })];
    const incoming = [makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' })];

    const result = mergeRuns(local, incoming, KNOWN_CAMPAIGN_IDS);

    expect(result.runs).toHaveLength(3);
    expect(result.runs).toEqual(expect.arrayContaining(local));
  });

  it('importBackup validates before mutation and returns original runs on failure', () => {
    const local = [makeValidRun()];
    const before = cloneDeep(local);

    const invalidJson = importBackup(local, '{bad', KNOWN_CAMPAIGN_IDS);
    expect(invalidJson.runs).toEqual(before);
    expect(invalidJson.outcome).toEqual({ result: { imported: 0, ignored: 0, discarded: 0 }, error: 'INVALID_JSON' });

    const wrongVersion = importBackup(
      local,
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 99, exportedAt: EXPORTED_AT, runs: [] }),
      KNOWN_CAMPAIGN_IDS,
    );
    expect(wrongVersion.runs).toEqual(before);
    expect(wrongVersion.outcome).toEqual({ result: { imported: 0, ignored: 0, discarded: 0 }, error: 'UNSUPPORTED_VERSION' });

    expect(local).toEqual(before);
  });

  it('importBackup merges valid runs and reports counts', () => {
    const local = [makeValidRun({ runId: '001-SMPP-LEADERSHIP-001' })];
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      runs: [makeValidRun({ runId: '001-SMPP-LEADERSHIP-002' })],
    });

    const outcome = importBackup(local, text, KNOWN_CAMPAIGN_IDS);

    expect(outcome.outcome.error).toBeUndefined();
    expect(outcome.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(outcome.runs).toHaveLength(2);
  });

  it('exportBackup delegates to encodeBackup', () => {
    const runs = [makeValidRun()];
    const encoded = exportBackup(runs);
    expect(JSON.parse(encoded).runs).toEqual(runs);
  });

  it('isValidRun validates required common CampaignRun fields', () => {
    expect(isValidRun(makeValidRun())).toBe(true);
    expect(isValidRun(null)).toBe(false);
    expect(isValidRun({})).toBe(false);
    expect(isValidRun({ ...makeValidRun(), runId: '' })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), campaignId: '' })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), status: 'UNKNOWN' })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), campaignDifficulty: 'HARD' })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), scenarioDifficulty: 'HARD' })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), playerCount: 2 })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), players: null })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), scenarios: null })).toBe(false);
  });

  it('isValidRun accepts optional notes up to 2000 characters', () => {
    expect(isValidRun({ ...makeValidRun(), notes: 'texto' })).toBe(true);
    expect(isValidRun({ ...makeValidRun(), notes: 'x'.repeat(2000) })).toBe(true);
    expect(isValidRun({ ...makeValidRun(), notes: undefined })).toBe(true);
    expect(isValidRun({ ...makeValidRun(), notes: 'x'.repeat(2001) })).toBe(false);
    expect(isValidRun({ ...makeValidRun(), notes: 123 })).toBe(false);
  });

  it('backup round-trip preserves campaign notes', () => {
    const run = { ...makeValidRun(), notes: 'Notas de campaña' };
    const decoded = decodeBackup(encodeBackup([run], EXPORTED_AT));

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(isValidRun(decoded.envelope.runs[0])).toBe(true);
    expect(decoded.envelope.runs[0]).toEqual(run);
  });
});
