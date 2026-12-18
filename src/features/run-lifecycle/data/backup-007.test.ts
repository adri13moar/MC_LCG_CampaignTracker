import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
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
      scenario2: { status: 'CURRENT' },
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
  });
});
