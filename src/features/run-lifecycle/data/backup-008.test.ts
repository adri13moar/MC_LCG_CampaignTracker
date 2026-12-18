import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run008(): CampaignRun {
  const run = makeValidRun({
    runId: '008-SMPP-LEADERSHIP-001',
    campaignId: '008',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
      scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
      scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
      scenario4: { status: 'CURRENT', survivingThunderbolts: ['ATLAS', 'MOONSTONE'] },
      scenario5: { status: 'PENDING', guessedMole: null, neededExtraAttempts: false, assignedEvidence: [] },
    },
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-003', 3: 'EVD-005', 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 1, surveillanceDirector: 2, operationsDirector: 0 },
    3: { medicalDirector: 0, surveillanceDirector: 1, operationsDirector: 1 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

describe('campaign 008 backup preservation and validation', () => {
  it('round-trips every campaign 008 field', () => {
    const run = run008();
    const encoded = encodeBackup([run], EXPORTED_AT);
    expect((JSON.parse(encoded) as { schemaVersion: number }).schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '008']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards an invalid mole truth while keeping valid runs', () => {
    const valid = run008();
    const invalid = run008();
    invalid.runId = '008-SMPP-LEADERSHIP-002';
    invalid.moleTruth = { means: 'EVD-004', motive: 'EVD-004', opportunity: 'EVD-007' };

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['008']);
    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('discards unknown campaigns and preserves extra fields', () => {
    const run = run008() as CampaignRun & { extraUnknownField?: string };
    run.extraUnknownField = 'kept';
    const imported = importBackup([], encodeBackup([run], EXPORTED_AT), ['008']);
    expect(imported.runs[0]).toMatchObject({ extraUnknownField: 'kept' });

    const unknown = importBackup([], encodeBackup([run008()], EXPORTED_AT), ['001']);
    expect(unknown.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });
  });

  it('preserves 008 fields when duplicating', async () => {
    const source = run008();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });
    expect(duplicated.runId).toBe('008-SMPP-LEADERSHIP-002');
    expect(duplicated.moleTruth).toEqual(source.moleTruth);
    expect(duplicated.scenarios).toEqual(source.scenarios);
  });

  it('rejects duplicate evidence, invalid scenario fields and invalid guessedMole', () => {
    const duplicate = structuredClone(run008());
    duplicate.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-002', 3: null, 4: null };
    expect(isValidRun(duplicate)).toBe(false);

    const negativeThreat = structuredClone(run008());
    negativeThreat.scenarios.scenario1.totalThreat = -1;
    expect(isValidRun(negativeThreat)).toBe(false);

    const captives = structuredClone(run008());
    captives.scenarios.scenario2.rescuedCaptives = 5;
    expect(isValidRun(captives)).toBe(false);

    const thunderbolts = structuredClone(run008());
    thunderbolts.scenarios.scenario4.survivingThunderbolts = ['JOLT'] as never;
    expect(isValidRun(thunderbolts)).toBe(false);

    const guessed = structuredClone(run008());
    (guessed.scenarios.scenario5 as unknown as { guessedMole: unknown }).guessedMole = 'yes';
    expect(isValidRun(guessed)).toBe(false);

    const assigned = structuredClone(run008());
    assigned.scenarios.scenario5.assignedEvidence = ['EVD-002', 'EVD-002'];
    expect(isValidRun(assigned)).toBe(false);
  });

  it('rejects a secret above the difficulty maximum', () => {
    const normal = structuredClone(run008());
    normal.remainingSecrets![1]!.medicalDirector = 4;
    expect(isValidRun(normal)).toBe(false);

    const expert = structuredClone(run008());
    expert.campaignDifficulty = 'EXPERT';
    expert.remainingSecrets![1]!.medicalDirector = 3;
    expect(isValidRun(expert)).toBe(false);
  });
});
