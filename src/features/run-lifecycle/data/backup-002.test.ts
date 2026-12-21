import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run002(): CampaignRun {
  const run = makeValidRun({
    runId: '002-SMPP-LEADERSHIP-001',
    campaignId: '002',
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        earnedUnits: 3,
        headhunterDefeated: true,
        eliminatedPlayers: [],
      },
      scenario2: { status: 'CURRENT', earnedUnits: 0, evasionCounters: null, healedPlayers: [1] },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
  const extended = run as CampaignRun & {
    cardsInCollection: string[];
    galacticArtifacts: string[];
    hasPowerGemControl: string | null;
  };
  extended.cardsInCollection = ['Carta A'];
  extended.galacticArtifacts = ['6', '9'];
  extended.hasPowerGemControl = 'Spider-Man';
  extended.players[0].purchasedMarketCards = [{ cardId: '1' }];
  return extended;
}

describe('campaign 002 backup preservation and validation', () => {
  it('round-trips every campaign 002 field without changing the envelope version', () => {
    const run = run002();
    const encoded = encodeBackup([run], EXPORTED_AT);
    const envelope = JSON.parse(encoded) as { schemaVersion: number };
    expect(envelope.schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '002']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards an invalid 002 run before merging while keeping valid runs', () => {
    const valid = run002();
    const invalid = run002();
    invalid.runId = '002-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario1.earnedUnits = -1;

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['001', '002']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('discards a 002 run with invalid or duplicated healedPlayers', () => {
    for (const healedPlayers of [
      '1',
      42,
      null,
      [0],
      [5],
      [1.5],
      ['1'],
      [1, 1],
      [1, 2, 2],
    ]) {
      const invalid = run002();
      invalid.scenarios.scenario2.healedPlayers = healedPlayers;
      expect(isValidRun(invalid)).toBe(false);
    }

    const valid = run002();
    const invalid = run002();
    invalid.runId = '002-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario2.healedPlayers = [1, 1];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['001', '002']);
    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('ignores an imported duplicate run id and preserves the local healedPlayers', () => {
    const local = run002();
    const incoming = run002();
    incoming.scenarios.scenario2.healedPlayers = [2];

    const imported = importBackup([local], encodeBackup([incoming], EXPORTED_AT), ['001', '002']);

    expect(imported.outcome.result).toEqual({ imported: 0, ignored: 1, discarded: 0 });
    expect(imported.runs).toHaveLength(1);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
  });

  it('preserves unknown extra fields through export and import', () => {
    const run = run002() as CampaignRun & { extraUnknownField?: string };
    run.extraUnknownField = 'kept';

    const imported = importBackup([], encodeBackup([run], EXPORTED_AT), ['001', '002']);

    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs[0]).toMatchObject({ extraUnknownField: 'kept' });
  });

  it('discards campaign 002 runs when the campaign is not known', () => {
    const unknownCampaign = importBackup([], encodeBackup([run002()], EXPORTED_AT), ['001']);
    expect(unknownCampaign.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });

    const knownCampaign = importBackup([], encodeBackup([run002()], EXPORTED_AT), ['001', '002']);
    expect(knownCampaign.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
  });

  it('preserves campaign 002 fields when duplicating a run', async () => {
    const source = run002();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('002-SMPP-LEADERSHIP-002');
    expect(duplicated.startDate).toBe('2026-12-10');
    expect(duplicated.cardsInCollection).toEqual(['Carta A']);
    expect(duplicated.galacticArtifacts).toEqual(['6', '9']);
    expect(duplicated.hasPowerGemControl).toBe('Spider-Man');
    expect(duplicated.players[0].purchasedMarketCards).toEqual([{ cardId: '1' }]);
    expect(duplicated.scenarios).toEqual(source.scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([1]);
  });
});
