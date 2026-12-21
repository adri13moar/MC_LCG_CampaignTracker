import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run006(): CampaignRun {
  const run = makeValidRun({
    runId: '006-SMPP-LEADERSHIP-001',
    campaignId: '006',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT', healedPlayers: [1] },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING', healedPlayers: [1] },
    },
  });
  run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
  run.marauderScenario2 = 'VERTIGO';
  run.savedMorlocks = 3;
  run.hopeSummersDamageScenario3 = 1;
  run.hopeSummersDamageScenario4 = 2;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'GEAR_UP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'MISSION_PREP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PRACTICE_MANEUVERS', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PREPARE_DEFENSES', chosenScenario: null, isAchieved: false, isLocked: false },
  ];
  return run;
}

describe('campaign 006 backup preservation and validation', () => {
  it('round-trips every campaign 006 field', () => {
    const run = run006();
    const encoded = encodeBackup([run], EXPORTED_AT);
    const envelope = JSON.parse(encoded) as { schemaVersion: number };
    expect(envelope.schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '006']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(imported.runs[0].scenarios.scenario5.healedPlayers).toEqual([1]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards a 006 run with invalid or duplicated healedPlayers while keeping valid runs', () => {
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
      for (const key of ['scenario2', 'scenario5'] as const) {
        const invalid = run006();
        invalid.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidRun(invalid)).toBe(false);
      }
    }

    const valid = run006();
    const invalid = run006();
    invalid.runId = '006-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario2.healedPlayers = [1, 1];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['006']);
    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('discards an invalid Marauder selection while keeping valid runs', () => {
    const valid = run006();
    const invalid = run006();
    invalid.runId = '006-SMPP-LEADERSHIP-002';
    invalid.defeatedMarauders = ['ARCLIGHT', 'ARCLIGHT', 'CHIMERA'];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['006']);
    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('preserves extra fields and discards unknown campaigns', () => {
    const run = run006() as CampaignRun & { extraUnknownField?: string };
    run.extraUnknownField = 'kept';
    const imported = importBackup([], encodeBackup([run], EXPORTED_AT), ['006']);
    expect(imported.runs[0]).toMatchObject({ extraUnknownField: 'kept' });

    const unknown = importBackup([], encodeBackup([run006()], EXPORTED_AT), ['001']);
    expect(unknown.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });
  });

  it('preserves campaign 006 fields when duplicating a run', async () => {
    const source = run006();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('006-SMPP-LEADERSHIP-002');
    expect(duplicated.defeatedMarauders).toEqual(['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA']);
    expect(duplicated.playerSideSchemes).toEqual(source.playerSideSchemes);
    expect(duplicated.scenarios).toEqual(source.scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(duplicated.scenarios.scenario5.healedPlayers).toEqual([1]);
  });
});
