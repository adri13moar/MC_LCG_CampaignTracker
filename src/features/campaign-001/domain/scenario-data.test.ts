import { describe, expect, it } from 'vitest';

import type { CampaignRun, ScenarioEntry, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  SCENARIO_DATA_DEFAULTS,
  isScenarioDataEditable,
  prisonDefeatedWithRemovals,
  readScenarioData,
  updateScenarioData,
  withdrawnAllyWarnings,
} from './scenario-data';

function runWithScenario(
  scenarioKey: string,
  status: ScenarioStatus,
  data: Record<string, unknown> = {},
  overrides: Partial<CampaignRun> = {},
): CampaignRun {
  return makeValidRun({
    playerCount: 3,
    scenarios: { [scenarioKey]: { status, ...data } as ScenarioEntry },
    ...overrides,
  }) as CampaignRun;
}

describe('campaign 001 scenario data', () => {
  it('returns documented defaults for a missing or corrupt entry without mutating the run', () => {
    const run = runWithScenario('scenario1', 'CURRENT');

    expect(readScenarioData(run.scenarios.scenario1)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(readScenarioData(undefined)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(
      readScenarioData({
        status: 'CURRENT',
        experimentalWeaponsAdded: 'corrupt',
        delayCountersOnMainScheme: -1,
        hydraPrisonDefeated: 'corrupt',
      } as unknown as ScenarioEntry),
    ).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('enables fields only while the scenario is CURRENT in an IN_PROGRESS run', () => {
    expect(isScenarioDataEditable(runWithScenario('scenario2', 'CURRENT'), 'scenario2')).toBe(true);
    for (const status of ['PENDING', 'SUCCESSFUL', 'FAILED'] as const) {
      const run = runWithScenario('scenario2', status);
      expect(isScenarioDataEditable(run, 'scenario2')).toBe(false);
      expect(updateScenarioData(run, 'scenario2', { delayCountersOnMainScheme: 3 })).toEqual({
        ok: false,
        reason: 'SCENARIO_NOT_EDITABLE',
      });
    }
    for (const status of ['COMPLETED', 'ABANDONED', 'LOST'] as const) {
      const run = runWithScenario('scenario2', 'CURRENT', {}, { status });
      expect(isScenarioDataEditable(run, 'scenario2')).toBe(false);
      expect(updateScenarioData(run, 'scenario2', { delayCountersOnMainScheme: 3 })).toEqual({
        ok: false,
        reason: 'SCENARIO_NOT_EDITABLE',
      });
    }
    expect(updateScenarioData(runWithScenario('scenario2', 'CURRENT'), 'unknown', {})).toEqual({
      ok: false,
      reason: 'UNKNOWN_SCENARIO',
    });
  });

  it('stores at most four known weapons and uses [] when cleared', () => {
    const run = runWithScenario('scenario1', 'CURRENT');
    const first = updateScenarioData(run, 'scenario1', {
      experimentalWeaponsAdded: ['LASER_RIFLE', 'ENERGY_SHIELD', 'POWER_GAUNTLETS', 'EXO_SUIT', 'UNKNOWN' as never],
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(readScenarioData(first.run.scenarios.scenario1).experimentalWeaponsAdded).toEqual([
      'LASER_RIFLE',
      'ENERGY_SHIELD',
      'POWER_GAUNTLETS',
      'EXO_SUIT',
    ]);

    const cleared = updateScenarioData(first.run, 'scenario1', { experimentalWeaponsAdded: [] });
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(readScenarioData(cleared.run.scenarios.scenario1).experimentalWeaponsAdded).toEqual([]);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('normalizes negative and fractional counters and counts to non-negative integers', () => {
    const run = makeValidRun({
      playerCount: 3,
      scenarios: {
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'CURRENT' },
      },
    }) as CampaignRun;
    const first = updateScenarioData(run, 'scenario2', { delayCountersOnMainScheme: -3 });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(readScenarioData(first.run.scenarios.scenario2).delayCountersOnMainScheme).toBe(0);

    const rounded = updateScenarioData(first.run, 'scenario2', { delayCountersOnMainScheme: 2.6 });
    expect(rounded.ok).toBe(true);
    if (!rounded.ok) return;
    expect(readScenarioData(rounded.run.scenarios.scenario2).delayCountersOnMainScheme).toBe(3);

    const count = updateScenarioData(rounded.run, 'scenario3', { rescuedAlliesCount: -2 });
    expect(count.ok).toBe(true);
    if (!count.ok) return;
    expect(readScenarioData(count.run.scenarios.scenario3).rescuedAlliesCount).toBe(0);
  });

  it('stores a boolean prison flag and forces removed allies to [] when defeated', () => {
    const run = runWithScenario('scenario4', 'CURRENT', { alliesRemovedFromCampaign: ['ELEKTRA'] });

    expect(readScenarioData(run.scenarios.scenario4).hydraPrisonDefeated).toBe(false);

    const defeated = updateScenarioData(run, 'scenario4', { hydraPrisonDefeated: true });
    expect(defeated.ok).toBe(true);
    if (!defeated.ok) return;
    expect(readScenarioData(defeated.run.scenarios.scenario4).hydraPrisonDefeated).toBe(true);
    expect(readScenarioData(defeated.run.scenarios.scenario4).alliesRemovedFromCampaign).toEqual([]);
    expect(prisonDefeatedWithRemovals(run)).toBe(false);
  });

  it('ignores player numbers outside the active range in scenario 4 groups', () => {
    const run = runWithScenario('scenario4', 'CURRENT');
    const updated = updateScenarioData(run, 'scenario4', {
      playersEndedInHeroMode: [1, 3, 4, 9, 1],
      playersEngagedWithEnemy: [0, 2, 9],
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;

    const data = readScenarioData(updated.run.scenarios.scenario4);
    expect(data.playersEndedInHeroMode).toEqual([1, 3]);
    expect(data.playersEngagedWithEnemy).toEqual([2]);
  });

  it('stores up to four unique removed-ally strings, preserving legacy keys', () => {
    const run = runWithScenario('scenario4', 'CURRENT', {}, {
      players: [
        { playerNumber: 1, playerName: 'Ana', heroeId: 'SMPP', heroeName: 'Spider-Man', aspects: ['LEADERSHIP'], currentHp: null, rescuedAlly: ['ELEKTRA'] },
        { playerNumber: 2, playerName: 'Beto', heroeId: 'SMPP', heroeName: 'Spider-Man', aspects: ['LEADERSHIP'], currentHp: null },
        { playerNumber: 3, playerName: 'Cid', heroeId: 'SMPP', heroeName: 'Spider-Man', aspects: ['LEADERSHIP'], currentHp: null },
      ],
    });
    const updated = updateScenarioData(run, 'scenario4', {
      alliesRemovedFromCampaign: [
        'Spider-Man - Elektra',
        'Spider-Man - Shang-Chi',
        'Spider-Man - Elektra',
        '   ',
        'Spider-Man - Tigre Blanco',
        'Spider-Man - Caballero Luna',
        'ELEKTRA',
      ],
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(readScenarioData(updated.run.scenarios.scenario4).alliesRemovedFromCampaign).toEqual([
      'Spider-Man - Elektra',
      'Spider-Man - Shang-Chi',
      'Spider-Man - Tigre Blanco',
      'Spider-Man - Caballero Luna',
    ]);

    const legacy = runWithScenario('scenario4', 'CURRENT', {
      alliesRemovedFromCampaign: ['ELEKTRA'],
    }, {
      players: [
        { playerNumber: 1, playerName: 'Ana', heroeId: 'SMPP', heroeName: 'Spider-Man', aspects: ['LEADERSHIP'], currentHp: null, rescuedAlly: ['ELEKTRA'] },
      ],
    });
    expect(readScenarioData(legacy.scenarios.scenario4).alliesRemovedFromCampaign).toEqual(['ELEKTRA']);
    expect(withdrawnAllyWarnings(legacy)).toEqual(['Elektra']);

    const signatureWarning = runWithScenario('scenario4', 'CURRENT', {
      alliesRemovedFromCampaign: ['Spider-Man - Elektra'],
    }, {
      players: [
        { playerNumber: 1, playerName: 'Ana', heroeId: 'SMPP', heroeName: 'Spider-Man', aspects: ['LEADERSHIP'], currentHp: null, rescuedAlly: ['ELEKTRA'] },
      ],
    });
    expect(withdrawnAllyWarnings(signatureWarning)).toEqual(['Elektra']);

    const defeated = updateScenarioData(updated.run, 'scenario4', { hydraPrisonDefeated: true });
    expect(defeated.ok).toBe(true);
    if (!defeated.ok) return;
    expect(readScenarioData(defeated.run.scenarios.scenario4).alliesRemovedFromCampaign).toEqual([]);
    expect(withdrawnAllyWarnings(defeated.run)).toEqual([]);
    expect(updateScenarioData(defeated.run, 'scenario4', { alliesRemovedFromCampaign: ['Spider-Man - Elektra'] })).toEqual({
      ok: false,
      reason: 'SCENARIO_NOT_EDITABLE',
    });
  });

  it('preserves legacy removed allies while marking the prison defeated', () => {
    const run = runWithScenario('scenario4', 'CURRENT', {
      hydraPrisonDefeated: true,
      alliesRemovedFromCampaign: ['SHANG_CHI'],
    });

    expect(readScenarioData(run.scenarios.scenario4).alliesRemovedFromCampaign).toEqual(['SHANG_CHI']);
    expect(prisonDefeatedWithRemovals(run)).toBe(true);
  });


});
