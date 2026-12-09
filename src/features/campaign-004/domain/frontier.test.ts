import { describe, expect, it } from 'vitest';

import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { deriveReputationTrack } from './reputation';
import {
  canResetScenario,
  resetLastSuccessfulScenario,
  retryCampaign004Scenario,
  startFirstPendingScenario,
} from './frontier';

function calculator(victoryPoints: number) {
  return {
    victoryPoints,
    noMinionsInPlay: false,
    noSideSchemesInPlay: false,
    noMainSchemeThreat: false,
    under18AccelerationTokens: false,
    noHeroDefeated: false,
  };
}

function run004(): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 8 }) }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(1), endingHp: { 1: 10 } },
      scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(8), endingHp: { 1: 9 } },
      scenario3: {
        status: 'SUCCESSFUL',
        reputationCalculator: calculator(8),
        communityServiceCard: '1',
        wakingNightmareCount: 4,
        endingHp: { 1: 8 },
      },
      scenario4: {
        status: 'CURRENT',
        reputationCalculator: calculator(3),
        communityServiceCard: '2',
        lastOnesStanding: ['Electro'],
        endingHp: { 1: 7 },
      },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('campaign 004 reset frontier', () => {
  it('offers reset only for the last successful scenario in an active run', () => {
    const run = run004();
    expect(canResetScenario(run, 'scenario2')).toBe(false);
    expect(canResetScenario(run, 'scenario3')).toBe(true);
    expect(canResetScenario(run, 'scenario4')).toBe(false);
    expect(canResetScenario({ ...run, status: 'COMPLETED' }, 'scenario3')).toBe(false);
  });

  it('clears the last success and a later current scenario, including ending HP, and reverses milestones', () => {
    const run = run004();
    expect(deriveReputationTrack(run)).toBe(17);
    const result = resetLastSuccessfulScenario(run);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.reputationCalculator).toEqual(calculator(0));
    expect(result.run.scenarios.scenario3.wakingNightmareCount).toBe(0);
    expect(result.run.scenarios.scenario3.endingHp).toBeUndefined();
    expect(result.run.scenarios.scenario3).not.toHaveProperty('communityServiceCard');
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.lastOnesStanding).toEqual([]);
    expect(result.run.scenarios.scenario4.endingHp).toBeUndefined();
    expect(result.run.scenarios.scenario4.reputationCalculator).toEqual(calculator(0));
    expect(result.run.scenarios.scenario1).toEqual(run.scenarios.scenario1);
    expect(result.run.scenarios.scenario2).toEqual(run.scenarios.scenario2);
    expect(deriveReputationTrack(result.run)).toBe(9);
    expect(result.events.map((event) => event.level)).toEqual([13, 17]);
    expect(run.scenarios.scenario3.status).toBe('SUCCESSFUL');
  });

  it('moves the reset frontier backwards one scenario on repeated resets', () => {
    const first = resetLastSuccessfulScenario(run004());
    if (!first.ok) throw new Error('First reset failed');
    const second = resetLastSuccessfulScenario(first.run);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.run.scenarios.scenario2.status).toBe('PENDING');
    expect(second.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(deriveReputationTrack(second.run)).toBe(1);

    const third = resetLastSuccessfulScenario(second.run);
    expect(third.ok).toBe(true);
    if (third.ok) expect(deriveReputationTrack(third.run)).toBe(0);
    expect(resetLastSuccessfulScenario(third.ok ? third.run : second.run)).toEqual({ ok: false, error: 'NO_SCENARIO_TO_RESET' });
  });
});

describe('campaign 004 start and retry', () => {
  it('starts the first pending scenario only when none is current and restores Expert HP', () => {
    const reset = resetLastSuccessfulScenario(run004());
    if (!reset.ok) throw new Error('Reset failed');
    const started = startFirstPendingScenario(reset.run);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(started.run.players[0].currentHp).toBe(9);
    expect(started.events).toEqual([]);
    expect(startFirstPendingScenario(started.run)).toEqual({ ok: false, error: 'SCENARIO_ALREADY_CURRENT' });
  });

  it('uses printed HP when no earlier successful ending HP exists and rejects a missing frontier', () => {
    const run = run004();
    for (const key of Object.keys(run.scenarios)) run.scenarios[key] = { status: 'PENDING' };
    const started = startFirstPendingScenario(run);
    expect(started.ok).toBe(true);
    if (started.ok) expect(started.run.players[0].currentHp).toBe(10);

    const allSuccessful = run004();
    for (const key of Object.keys(allSuccessful.scenarios)) allSuccessful.scenarios[key].status = 'SUCCESSFUL';
    allSuccessful.scenarios.scenario5.status = 'PENDING';
    allSuccessful.scenarios.scenario1.status = 'CURRENT';
    expect(startFirstPendingScenario({ ...allSuccessful, scenarios: {} })).toEqual({ ok: false, error: 'NO_SCENARIO_TO_START' });
  });

  it('clears campaign data before retrying a failed scenario', () => {
    const run = run004();
    run.campaignDifficulty = 'NORMAL';
    run.players[0].currentHp = null;
    run.scenarios.scenario3 = {
      status: 'FAILED',
      reputationCalculator: calculator(8),
      communityServiceCard: '1',
      wakingNightmareCount: 4,
    };
    const result = retryCampaign004Scenario(run, 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario3.reputationCalculator).toEqual(calculator(0));
    expect(result.run.scenarios.scenario3.wakingNightmareCount).toBe(0);
    expect(result.run.scenarios.scenario3).not.toHaveProperty('communityServiceCard');
    expect(deriveReputationTrack(result.run)).toBe(9);

    const finalRun = run004();
    finalRun.campaignDifficulty = 'NORMAL';
    finalRun.players[0].currentHp = null;
    finalRun.scenarios.scenario5 = { status: 'FAILED', finalReputationScore: 17 };
    const retriedFinal = retryCampaign004Scenario(finalRun, 'scenario5');
    expect(retriedFinal.ok).toBe(true);
    if (retriedFinal.ok) expect(retriedFinal.run.scenarios.scenario5).not.toHaveProperty('finalReputationScore');
  });
});
