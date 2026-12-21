import { describe, expect, it } from 'vitest';

import { encodeBackup, isValidRun } from '../domain/backup-codec';
import { exportBackup, importBackup } from '../domain/backup';
import { duplicateRun } from '../domain/lifecycle';
import { InMemoryRunRepository } from './run-repository';
import { InMemoryRunIdCounterStore } from './run-id-counter';
import { EXPORTED_AT, makeValidRun } from '../domain/test-fixtures';

function run004() {
  const run = makeValidRun({
    runId: '004-SMPP-LEADERSHIP-001',
    campaignId: '004',
    osbornTechAdded: ['1'],
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        communityServiceCard: '1',
        reputationCalculator: {
          victoryPoints: 1,
          noMinionsInPlay: false,
          noSideSchemesInPlay: false,
          noMainSchemeThreat: false,
          under18AccelerationTokens: false,
          noHeroDefeated: false,
        },
        healedPlayers: [1],
      },
      scenario2: { status: 'CURRENT', healedPlayers: [2] },
      scenario3: { status: 'PENDING', wakingNightmareCount: 2, healedPlayers: [3] },
      scenario4: {
        status: 'PENDING',
        lastOnesStanding: ['Electro'],
        healedPlayers: [1, 4],
      },
      scenario5: {
        status: 'PENDING',
        finalReputationScore: 1,
        healedPlayers: [2, 4],
      },
    },
  });
  run.players[0].shieldTech = { cardId: '1', isUpgraded: false };
  run.players[0].advantageAspectCard = 'Carta';
  return run;
}

describe('campaign 004 backup preservation and validation', () => {
  it('round-trips every campaign 004 field without changing the envelope version', () => {
    const run = run004();
    const encoded = encodeBackup([run], EXPORTED_AT);
    const envelope = JSON.parse(encoded) as { schemaVersion: number };
    expect(envelope.schemaVersion).toBe(2);
    expect(isValidRun(run)).toBe(true);

    const imported = importBackup([], encoded, ['004']);
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(imported.runs).toEqual([run]);
    expect(JSON.parse(exportBackup(imported.runs)).runs).toEqual([run]);
  });

  it('discards an invalid 004 run before merging while keeping valid runs', () => {
    const valid = run004();
    const invalid = run004();
    invalid.runId = '004-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario3.wakingNightmareCount = -1;
    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['004']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it.each([
    { label: 'non-array', value: '1' },
    { label: 'non-integer', value: [1.5] },
    { label: 'out-of-range', value: [5] },
    { label: 'duplicate', value: [1, 1] },
  ])('discards a 004 run with $label healedPlayers before merging', ({ value }) => {
    const valid = run004();
    const invalid = run004();
    invalid.runId = '004-SMPP-LEADERSHIP-002';
    invalid.scenarios.scenario2.healedPlayers = value;
    const result = importBackup([], encodeBackup([valid, invalid], EXPORTED_AT), ['004']);

    expect(result.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(result.runs).toEqual([valid]);
  });

  it('preserves campaign 004 fields when duplicating a run', async () => {
    const repository = new InMemoryRunRepository([run004()]);
    const duplicated = await duplicateRun(repository, run004(), {
      today: '2026-12-10',
      counters: new InMemoryRunIdCounterStore(),
    });

    expect(duplicated.runId).toBe('004-SMPP-LEADERSHIP-002');
    expect(duplicated.startDate).toBe('2026-12-10');
    expect(duplicated.osbornTechAdded).toEqual(['1']);
    expect(duplicated.players[0].shieldTech).toEqual({ cardId: '1', isUpgraded: false });
    expect(duplicated.scenarios).toEqual(run004().scenarios);
    expect(duplicated.scenarios.scenario2.healedPlayers).toEqual([2]);
    expect(duplicated.scenarios.scenario5.healedPlayers).toEqual([2, 4]);
  });
});
