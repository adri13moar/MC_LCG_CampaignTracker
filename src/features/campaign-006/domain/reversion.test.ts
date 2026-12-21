import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  isLastSuccessful006Scenario,
  reopenCampaign006Scenario,
  revertCampaign006Scenario,
} from './reversion';

function progressed(): CampaignRun {
  const run = makeValidRun({
    campaignId: '006',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    },
  });
  run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
  run.marauderScenario2 = 'VERTIGO';
  run.savedMorlocks = 3;
  run.hopeSummersDamageScenario3 = 2;
  run.hopeSummersDamageScenario4 = 3;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 3, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: 3, isAchieved: false, isLocked: false },
    { schemeKey: 'GEAR_UP', chosenScenario: 4, isAchieved: false, isLocked: false },
  ];
  return run;
}

describe('campaign 006 reversion', () => {
  it('reopens the last successful scenario without resetting it or locking its schemes', () => {
    const result = reopenCampaign006Scenario(progressed(), 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.hopeSummersDamageScenario3).toBe(2);
    expect(result.run.playerSideSchemes?.[0]).toEqual({
      schemeKey: 'GATHER_THE_TEAM',
      chosenScenario: 3,
      isAchieved: true,
      isLocked: false,
    });
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.hopeSummersDamageScenario4).toBe(0);
    expect(result.run.playerSideSchemes?.[2]?.isLocked).toBe(true);
    expect(result.run.marauderScenario2).toBe('VERTIGO');
  });

  it('resets the reverted scenario, later scenarios and their side schemes', () => {
    const result = revertCampaign006Scenario(progressed(), 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.hopeSummersDamageScenario3).toBe(0);
    expect(result.run.playerSideSchemes?.[0]).toEqual({
      schemeKey: 'GATHER_THE_TEAM',
      chosenScenario: null,
      isAchieved: false,
      isLocked: false,
    });
    expect(result.run.playerSideSchemes?.[1]).toEqual({
      schemeKey: 'ESTABLISH_SAFE_HAVEN',
      chosenScenario: 3,
      isAchieved: false,
      isLocked: true,
    });
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.marauderScenario2).toBe('VERTIGO');
  });

  it('resets the scenario 2 draw but preserves the defeated Marauders on a scenario 1 revert', () => {
    const result = revertCampaign006Scenario(progressed(), 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.marauderScenario2).toBeNull();
    expect(result.run.defeatedMarauders).toEqual(['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA']);
    expect(result.run.savedMorlocks).toBe(3);
  });

  it('clears the draw when scenario 2 is reopened', () => {
    const run = progressed();
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'PENDING' };
    run.scenarios.scenario2 = { status: 'SUCCESSFUL' };

    const result = reopenCampaign006Scenario(run, 'scenario2');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
      expect(result.run.marauderScenario2).toBeNull();
    }
  });

  it('clears the draw when scenario 2 is fully reverted', () => {
    const run = progressed();
    run.scenarios.scenario3 = { status: 'CURRENT' };
    run.scenarios.scenario4 = { status: 'PENDING' };

    const result = revertCampaign006Scenario(run, 'scenario2');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
      expect(result.run.marauderScenario2).toBeNull();
    }
  });

  it('rejects invalid targets and terminal runs', () => {
    expect(reopenCampaign006Scenario(progressed(), 'scenario1')).toEqual({
      ok: false,
      error: 'NOT_LAST_SUCCESSFUL',
    });
    expect(reopenCampaign006Scenario(progressed(), 'scenario4')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_SUCCESSFUL',
    });
    expect(revertCampaign006Scenario({ ...progressed(), status: 'LOST' }, 'scenario1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
    expect(isLastSuccessful006Scenario(progressed(), 'scenario3')).toBe(true);
    expect(isLastSuccessful006Scenario(progressed(), 'scenario2')).toBe(false);
  });

  it('clears healedPlayers on every reverted scenario including scenario 5', () => {
    const run = progressed();
    run.scenarios.scenario1.healedPlayers = [1];
    run.scenarios.scenario2.healedPlayers = [1];
    run.scenarios.scenario3.healedPlayers = [1];
    run.scenarios.scenario4 = { status: 'SUCCESSFUL', healedPlayers: [1] };
    run.scenarios.scenario5 = { status: 'CURRENT', healedPlayers: [1] };

    const result = revertCampaign006Scenario(run, 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    for (const key of [
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ] as const) {
      expect(result.run.scenarios[key].healedPlayers).toEqual([]);
    }
    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
  });

  it('clears healedPlayers on the reverted target and later reset entries while keeping earlier scenarios', () => {
    const run = progressed();
    run.scenarios.scenario1.healedPlayers = [1];
    run.scenarios.scenario2.healedPlayers = [1];
    run.scenarios.scenario3.healedPlayers = [1];
    run.scenarios.scenario4 = { status: 'CURRENT', healedPlayers: [1] };

    const result = revertCampaign006Scenario(run, 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([]);
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.healedPlayers).toEqual([]);
  });

  it('preserves the reopened target healedPlayers while clearing later current entries', () => {
    const run = progressed();
    run.scenarios.scenario2 = { status: 'SUCCESSFUL', healedPlayers: [1] };
    run.scenarios.scenario3 = { status: 'CURRENT', healedPlayers: [1] };
    run.scenarios.scenario4 = { status: 'PENDING' };
    run.scenarios.scenario5 = { status: 'PENDING' };

    const result = reopenCampaign006Scenario(run, 'scenario2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([]);
  });

  it('clears scenario 5 healedPlayers when reopening resets it to pending', () => {
    const run = progressed();
    run.scenarios.scenario4 = { status: 'SUCCESSFUL', healedPlayers: [1] };
    run.scenarios.scenario5 = { status: 'CURRENT', healedPlayers: [1] };

    const result = reopenCampaign006Scenario(run, 'scenario4');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario4.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario4.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(result.run.scenarios.scenario5.healedPlayers).toEqual([]);
  });
});
