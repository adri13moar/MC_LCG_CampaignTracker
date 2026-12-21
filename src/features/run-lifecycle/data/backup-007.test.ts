import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run007(): CampaignRun {
  const run = makeValidRun({
    runId: '007-SMPP-LEADERSHIP-001',
    campaignId: '007',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT', healedPlayers: [1] },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
  run.sideMissions = [
    {
      missionKey: 'SEATTLE_CORE',
      missionNameEs: 'Liberar el Núcleo de Seattle',
      setNumber: 1,
      assignedScenario: 1,
      isDefeated: true,
      isNotDefeated: false,
    },
    {
      missionKey: 'EVACUATE',
      missionNameEs: 'Evacuar a los supervivientes',
      setNumber: 2,
      assignedScenario: 2,
      isDefeated: false,
      isNotDefeated: true,
    },
    {
      missionKey: 'SEA_WALL',
      missionNameEs: 'Sabotear la Muralla Marina',
      setNumber: 3,
      assignedScenario: null,
      isDefeated: false,
      isNotDefeated: false,
    },
    {
      missionKey: 'MISSING_MUTANTS',
      missionNameEs: 'Encontrar a los mutantes desaparecidos',
      setNumber: 4,
      assignedScenario: null,
      isDefeated: false,
      isNotDefeated: false,
    },
    {
      missionKey: 'PROTECT_PROFESSOR',
      missionNameEs: 'Proteger al Profesor',
      setNumber: 5,
      assignedScenario: 5,
      isDefeated: false,
      isNotDefeated: false,
    },
  ];
  run.overseers = { MISTER_SINISTER: true, ABYSS: false };
  run.campaignResult = null;
  return run;
}

describe('campaign 007 backup preservation and validation', () => {
  it('round-trips every campaign 007 field', () => {
    const run = run007();
    expect(isValidRun(run)).toBe(true);

    const encoded = encodeBackup([run], EXPORTED_AT);
    expect((JSON.parse(encoded) as { schemaVersion: number }).schemaVersion).toBe(2);
    expect(JSON.parse(encoded).runs).toEqual([run]);

    const imported = importBackup([], encoded, ['001', '007']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0].scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards a 007 run with invalid or duplicated healedPlayers while keeping valid runs', () => {
    for (const healedPlayers of [
      '1',
      42,
      null,
      {},
      [0],
      [5],
      [-1],
      [1.5],
      ['1'],
      [Number.NaN],
      [Number.POSITIVE_INFINITY],
      [1, 1],
      [1, 2, 2],
    ]) {
      const invalid = run007();
      invalid.scenarios.scenario2.healedPlayers = healedPlayers;
      expect(isValidRun(invalid)).toBe(false);
    }

    const valid = run007();
    const invalid = run007();
    invalid.runId = '007-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario2.healedPlayers = [1, 1];

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['001', '007']);
    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('rejects duplicate scenario assignments and a misassigned professor', () => {
    const duplicated = structuredClone(run007());
    duplicated.sideMissions![2].assignedScenario = 1;
    expect(isValidRun(duplicated)).toBe(false);

    const professor = structuredClone(run007());
    professor.sideMissions![4].assignedScenario = 3;
    expect(isValidRun(professor)).toBe(false);

    const competing = structuredClone(run007());
    competing.sideMissions![2].assignedScenario = 5;
    expect(isValidRun(competing)).toBe(false);
  });

  it('rejects ambiguous mission results and an unknown campaign result', () => {
    const ambiguous = structuredClone(run007());
    ambiguous.sideMissions![0].isNotDefeated = true;
    expect(isValidRun(ambiguous)).toBe(false);

    const result = structuredClone(run007());
    result.campaignResult = 'DRAW' as never;
    expect(isValidRun(result)).toBe(false);
  });

  it('rejects unknown mission and overseer keys', () => {
    const mission = structuredClone(run007());
    mission.sideMissions![0].missionKey = 'UNKNOWN' as never;
    expect(isValidRun(mission)).toBe(false);

    const overseer = structuredClone(run007());
    overseer.overseers = { NOBODY: true } as never;
    expect(isValidRun(overseer)).toBe(false);
  });

  it('preserves 007 fields when duplicating', async () => {
    const source = run007();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-11',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('007-SMPP-LEADERSHIP-002');
    expect(duplicated.sideMissions).toEqual(source.sideMissions);
    expect(duplicated.overseers).toEqual(source.overseers);
    expect(duplicated.campaignResult).toBeNull();
    expect(duplicated.scenarios).toEqual(source.scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([1]);
  });
});
