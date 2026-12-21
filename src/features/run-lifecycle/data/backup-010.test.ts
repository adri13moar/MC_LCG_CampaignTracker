import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';
import type { CampaignRun } from '../domain/campaign-run';

function run010(): CampaignRun {
  const run = makeValidRun({
    runId: '010-SMPP-LEADERSHIP-001',
    campaignId: '010',
    scenarios: {
      scenario205: {
        status: 'SUCCESSFUL',
        scenarioId: 205,
        isCompleted: true,
        assignedVillain: 'HAMMERHEAD',
        attemptState: 'ATTEMPT_1',
      },
      scenario206: {
        status: 'SUCCESSFUL',
        scenarioId: 206,
        isCompleted: true,
        assignedVillain: 'BULLSEYE',
        attemptState: 'ATTEMPT_2',
      },
      scenario207: {
        status: 'PENDING',
        scenarioId: 207,
        isCompleted: false,
        assignedVillain: 'ELECTRO',
        attemptState: 'FAILED',
      },
      scenario208: {
        status: 'SUCCESSFUL',
        scenarioId: 208,
        isCompleted: true,
        assignedVillain: 'PURPLE_MAN',
        attemptState: 'ATTEMPT_1',
      },
      scenario209: {
        status: 'SUCCESSFUL',
        scenarioId: 209,
        isCompleted: true,
        assignedVillain: 'TYPHOID_MARY',
        attemptState: 'ATTEMPT_1',
      },
    },
  });
  run.villainMode = 'RANDOM';
  run.kingpin = { isDefeated: false };
  run.removedCards = [{ type: 'ALLY', name: 'Rictor' }];
  run.trustEstablished = true;
  run.maryDefeated = false;
  run.players[0].heroeRec = 3;
  return run;
}

describe('campaign 010 backup preservation and validation', () => {
  it('round-trips every campaign 010 field', () => {
    const run = run010();
    const encoded = encodeBackup([run], EXPORTED_AT);
    expect((JSON.parse(encoded) as { schemaVersion: number }).schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['001', '010']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(imported.runs[0]?.players[0]?.heroeRec).toBe(3);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards a run with invalid heroeRec while importing valid runs', () => {
    for (const invalidHeroeRec of [
      0,
      -1,
      1.5,
      '3',
      Number.NaN,
      Number.POSITIVE_INFINITY,
      null,
    ]) {
      const invalid = structuredClone(run010());
      invalid.players[0].heroeRec = invalidHeroeRec as never;
      expect(isValidRun(invalid)).toBe(false);
    }

    const valid = run010();
    const invalid = structuredClone(run010());
    invalid.runId = '010-SMPP-LEADERSHIP-002';
    invalid.players[0].heroeRec = 0;

    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['001', '010']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
    expect(result.runs[0]?.players[0]?.heroeRec).toBe(3);

    const local = run010();
    local.players[0].heroeRec = 5;
    const untouched = importBackup([local], encodeBackup([invalid], EXPORTED_AT), ['001', '010']);
    expect(untouched.outcome.result).toEqual({ imported: 0, ignored: 0, discarded: 1 });
    expect(untouched.runs).toEqual([local]);
    expect(untouched.runs[0]?.players[0]?.heroeRec).toBe(5);
  });

  it('discards an invalid villain mode or a duplicate villain', () => {
    const invalidMode = structuredClone(run010());
    invalidMode.villainMode = 'SEQUENTIAL' as never;
    expect(isValidRun(invalidMode)).toBe(false);

    const duplicate = structuredClone(run010());
    duplicate.scenarios.scenario206.assignedVillain = 'HAMMERHEAD';
    expect(isValidRun(duplicate)).toBe(false);
  });

  it('discards invalid attempt states and completed-without-villain scenarios', () => {
    const invalidAttempt = structuredClone(run010());
    invalidAttempt.scenarios.scenario205.attemptState = 'ATTEMPT_3' as never;
    expect(isValidRun(invalidAttempt)).toBe(false);

    const noVillain = structuredClone(run010());
    noVillain.scenarios.scenario205.assignedVillain = null;
    expect(isValidRun(noVillain)).toBe(false);

    const failedAndCompleted = structuredClone(run010());
    failedAndCompleted.scenarios.scenario207.isCompleted = true;
    expect(isValidRun(failedAndCompleted)).toBe(false);
  });

  it('discards missing or unknown scenario entries', () => {
    const missing = structuredClone(run010());
    delete missing.scenarios.scenario209;
    expect(isValidRun(missing)).toBe(false);

    const unknown = structuredClone(run010());
    unknown.scenarios.scenario210 = { status: 'PENDING' };
    expect(isValidRun(unknown)).toBe(false);
  });

  it('discards untrimmed removed-card names', () => {
    const untrimmed = structuredClone(run010());
    untrimmed.removedCards = [{ type: 'ALLY', name: ' Rictor ' }];
    expect(isValidRun(untrimmed)).toBe(false);
  });

  it('discards invalid Kingpin, Mary and removed-card shapes', () => {
    const invalidKingpin = structuredClone(run010());
    invalidKingpin.kingpin = { isDefeated: 'yes' as never };
    expect(isValidRun(invalidKingpin)).toBe(false);

    const invalidMary = structuredClone(run010());
    invalidMary.maryDefeated = 1 as never;
    expect(isValidRun(invalidMary)).toBe(false);

    const emptyName = structuredClone(run010());
    emptyName.removedCards = [{ type: 'ALLY', name: '   ' }];
    expect(isValidRun(emptyName)).toBe(false);

    const tooLong = structuredClone(run010());
    tooLong.removedCards = [{ type: 'SUPPORT', name: 'x'.repeat(101) }];
    expect(isValidRun(tooLong)).toBe(false);

    const duplicateCard = structuredClone(run010());
    duplicateCard.removedCards = [
      { type: 'ALLY', name: 'Rictor' },
      { type: 'ALLY', name: 'Rictor' },
    ];
    expect(isValidRun(duplicateCard)).toBe(false);

    const invalidType = structuredClone(run010());
    invalidType.removedCards = [{ type: 'EVENT' as never, name: 'Rictor' }];
    expect(isValidRun(invalidType)).toBe(false);
  });

  it('preserves 010 fields when duplicating', async () => {
    const source = run010();
    const repository = new InMemoryRunRepository([source]);
    const duplicated = await duplicateRun(repository, source, {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('010-SMPP-LEADERSHIP-002');
    expect(duplicated.villainMode).toBe('RANDOM');
    expect(duplicated.kingpin).toEqual(source.kingpin);
    expect(duplicated.removedCards).toEqual(source.removedCards);
    expect(duplicated.trustEstablished).toBe(true);
    expect(duplicated.maryDefeated).toBe(false);
    expect(duplicated.players[0].heroeRec).toBe(3);
    expect(duplicated.players[0]).not.toBe(source.players[0]);
    expect(duplicated.scenarios).toEqual(source.scenarios);
  });
});
