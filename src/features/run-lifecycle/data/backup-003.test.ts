import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run003(): CampaignRun {
  return makeValidRun({
    runId: '003-SMPP-LEADERSHIP-001',
    campaignId: '003',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
      scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: false, healedPlayers: [1] },
      scenario3: { status: 'CURRENT', hasZapBeenAdded: true, healedPlayers: [] },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING', healedPlayers: [1] },
    },
  });
}

describe('campaign 003 backup preservation and validation', () => {
  it('round-trips every narrative flag and healedPlayers without changing the envelope version', () => {
    const run = run003();
    const encoded = encodeBackup([run], EXPORTED_AT);
    const envelope = JSON.parse(encoded) as { schemaVersion: number };
    expect(envelope.schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '003']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(imported.runs[0].scenarios.scenario3.healedPlayers).toEqual([]);
    expect(imported.runs[0].scenarios.scenario5.healedPlayers).toEqual([1]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards a run with a non-boolean flag while keeping valid runs', () => {
    const valid = run003();
    const invalid = run003();
    invalid.runId = '003-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario1.hasCosmoBeenAdded = 'yes' as never;

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['003']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('discards a 003 run with invalid or duplicated healedPlayers', () => {
    for (const healedPlayers of [
      '1',
      42,
      null,
      [0],
      [5],
      [1.5],
      ['1'],
      [Number.NaN],
      [Number.POSITIVE_INFINITY],
      [1, 1],
      [1, 2, 2],
    ]) {
      const invalid = run003();
      invalid.scenarios.scenario2.healedPlayers = healedPlayers;
      expect(isValidRun(invalid)).toBe(false);

      const invalidScenario5 = run003();
      invalidScenario5.scenarios.scenario5.healedPlayers = healedPlayers;
      expect(isValidRun(invalidScenario5)).toBe(false);
    }

    const valid = run003();
    const invalid = run003();
    invalid.runId = '003-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario5.healedPlayers = [1, 1];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['003']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('preserves unknown extra fields through export and import', () => {
    const run = run003() as CampaignRun & { extraUnknownField?: string };
    run.extraUnknownField = 'kept';

    const imported = importBackup([], encodeBackup([run], EXPORTED_AT), ['003']);

    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs[0]).toMatchObject({ extraUnknownField: 'kept' });
  });

  it('discards campaign 003 runs when the campaign is not known', () => {
    const unknownCampaign = importBackup([], encodeBackup([run003()], EXPORTED_AT), ['001']);
    expect(unknownCampaign.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });

    const knownCampaign = importBackup([], encodeBackup([run003()], EXPORTED_AT), ['001', '003']);
    expect(knownCampaign.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
  });

  it('preserves narrative flags and healedPlayers when duplicating a run', async () => {
    const source = run003();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('003-SMPP-LEADERSHIP-002');
    expect(duplicated.startDate).toBe('2026-12-10');
    expect(duplicated.scenarios).toEqual(source.scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(duplicated.scenarios.scenario5.healedPlayers).toEqual([1]);
  });
});
