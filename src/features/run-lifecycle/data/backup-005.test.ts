import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run005(): CampaignRun {
  const run = makeValidRun({
    runId: '005-SMPP-LEADERSHIP-001',
    campaignId: '005',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT', healedPlayers: [1] },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
  run.players[0].role = 'BRAWLER';
  run.players[0].roleAspects = ['Aggression', 'Protection'];
  run.players[0].roleUpgradesUsed = { 1: [176] };
  run.scenarioDefeats = { scaredPoliceDefeated: true };
  run.futurePastEncounterDeck = { 1: ['NIMROD'] };
  run.futurePastVictoryDisplay = { nimrodInVictoryDisplay: true };
  run.jubileeState = { scenario2InPlay: true };
  run.capturedAllies = { scenario2CapturedAllies: ['RICTOR'] };
  return run;
}

describe('campaign 005 backup preservation and validation', () => {
  it('round-trips every campaign 005 field without changing the envelope version', () => {
    const run = run005();
    const encoded = encodeBackup([run], EXPORTED_AT);
    const envelope = JSON.parse(encoded) as { schemaVersion: number };
    expect(envelope.schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '005']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards a run with an invalid role while keeping valid runs', () => {
    const valid = run005();
    const invalid = run005();
    invalid.runId = '005-SMPP-LEADERSHIP-002';
    invalid.players[0].role = 'UNKNOWN' as never;

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['005']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('discards a run with invalid or duplicated healedPlayers while keeping valid runs', () => {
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
      const invalid = run005();
      invalid.scenarios.scenario2.healedPlayers = healedPlayers;
      expect(isValidRun(invalid)).toBe(false);
    }

    const valid = run005();
    const invalid = run005();
    invalid.runId = '005-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario2.healedPlayers = [1, 1];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['005']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('ignores an imported duplicate run id and preserves the local healedPlayers', () => {
    const local = run005();
    const incoming = run005();
    incoming.scenarios.scenario2.healedPlayers = [2];

    const imported = importBackup([local], encodeBackup([incoming], EXPORTED_AT), ['005']);

    expect(imported.outcome.result).toEqual({ imported: 0, ignored: 1, discarded: 0 });
    expect(imported.runs).toHaveLength(1);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
  });

  it('preserves unknown extra fields and discards unknown campaigns', () => {
    const run = run005() as CampaignRun & { extraUnknownField?: string };
    run.extraUnknownField = 'kept';
    const imported = importBackup([], encodeBackup([run], EXPORTED_AT), ['005']);
    expect(imported.runs[0]).toMatchObject({ extraUnknownField: 'kept' });

    const unknownCampaign = importBackup([], encodeBackup([run005()], EXPORTED_AT), ['001']);
    expect(unknownCampaign.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });
  });

  it('preserves campaign 005 fields when duplicating a run', async () => {
    const source = run005();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('005-SMPP-LEADERSHIP-002');
    expect(duplicated.startDate).toBe('2026-12-10');
    expect(duplicated.players[0].role).toBe('BRAWLER');
    expect(duplicated.players[0].roleUpgradesUsed).toEqual({ 1: [176] });
    expect(duplicated.scenarios).toEqual(source.scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([1]);
  });
});
