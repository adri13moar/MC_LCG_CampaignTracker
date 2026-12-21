import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { reopenCampaign002Scenario, revertCampaign002Scenario } from './reversion';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

function player(number: number): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer() };
}

function progressed(): CampaignRun {
  const run = makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [player(1), player(2)],
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        earnedUnits: 3,
        headhunterDefeated: true,
        endingHp: { 1: 8, 2: 9 },
        endingAspects: { 1: ['LEADERSHIP'], 2: ['LEADERSHIP'] },
      },
      scenario2: {
        status: 'SUCCESSFUL',
        earnedUnits: 2,
        endingHp: { 1: 7, 2: 8 },
        endingAspects: { 1: ['LEADERSHIP'], 2: ['LEADERSHIP'] },
      },
      scenario3: {
        status: 'SUCCESSFUL',
        earnedUnits: 1,
        endingHp: { 1: 6, 2: 7 },
        endingAspects: { 1: ['LEADERSHIP'], 2: ['LEADERSHIP'] },
      },
      scenario4: {
        status: 'CURRENT',
        earnedUnits: 4,
        headhunterDefeated: true,
        evasionCounters: 2,
        eliminatedPlayers: [],
        endingHp: { 1: 5, 2: 6 },
        endingAspects: { 1: ['LEADERSHIP'], 2: ['LEADERSHIP'] },
      },
      scenario5: { status: 'PENDING' },
    },
  });
  run.hasPowerGemControl = 'Spider-Man';
  return run;
}

function currentCount(run: CampaignRun): number {
  return SCENARIO_KEYS.filter((key) => run.scenarios[key]?.status === 'CURRENT').length;
}

describe('campaign 002 scenario reversion', () => {
  it('reopens the last successful scenario and resets later current data', () => {
    const run = progressed();

    const result = reopenCampaign002Scenario(run, 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario3.earnedUnits).toBe(1);
    expect(result.run.scenarios.scenario3.endingHp).toEqual({ 1: 6, 2: 7 });
    expect(result.run.scenarios.scenario3.endingAspects).toEqual({
      1: ['LEADERSHIP'],
      2: ['LEADERSHIP'],
    });
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.earnedUnits).toBe(0);
    expect(result.run.scenarios.scenario4.headhunterDefeated).toBe(false);
    expect(result.run.scenarios.scenario4.evasionCounters).toBeNull();
    expect(result.run.scenarios.scenario4.eliminatedPlayers).toEqual([]);
    expect(result.run.scenarios.scenario4.endingHp).toBeUndefined();
    expect(result.run.scenarios.scenario4.endingAspects).toBeUndefined();
    expect(result.run.hasPowerGemControl).toBeNull();
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(currentCount(result.run)).toBe(1);
    expect(run.scenarios.scenario3.status).toBe('SUCCESSFUL');
  });

  it('rejects reopening a non-last or non-successful scenario and terminal runs', () => {
    const run = progressed();
    run.scenarios.scenario4.status = 'SUCCESSFUL';

    expect(reopenCampaign002Scenario(run, 'scenario3')).toEqual({
      ok: false,
      error: 'NOT_LAST_SUCCESSFUL',
    });
    expect(reopenCampaign002Scenario(progressed(), 'scenario4')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_SUCCESSFUL',
    });
    expect(reopenCampaign002Scenario({ ...progressed(), status: 'COMPLETED' }, 'scenario3')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('resets the target and every later scenario with campaign 002 defaults', () => {
    const run = progressed();

    const result = revertCampaign002Scenario(run, 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario1.earnedUnits).toBe(0);
    expect(result.run.scenarios.scenario1.headhunterDefeated).toBe(false);
    expect(result.run.scenarios.scenario1.endingHp).toBeUndefined();
    expect(result.run.scenarios.scenario1.endingAspects).toBeUndefined();
    expect(result.run.scenarios.scenario2.status).toBe('PENDING');
    expect(result.run.scenarios.scenario2.earnedUnits).toBe(0);
    expect(result.run.scenarios.scenario2.endingAspects).toBeUndefined();
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.endingAspects).toBeUndefined();
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.evasionCounters).toBeNull();
    expect(result.run.scenarios.scenario4.endingAspects).toBeUndefined();
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(result.run.scenarios.scenario5.earnedUnits).toBeUndefined();
    expect(result.run.hasPowerGemControl).toBeNull();
    expect(currentCount(result.run)).toBe(1);
  });

  it('clears healedPlayers on every reverted scenario including scenario 5', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 2,
      players: [player(1), player(2)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, healedPlayers: [1] },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1, healedPlayers: [2] },
        scenario4: {
          status: 'SUCCESSFUL',
          earnedUnits: 1,
          evasionCounters: 2,
          healedPlayers: [1],
        },
        scenario5: { status: 'CURRENT', healedPlayers: [2] },
      },
    });

    const result = revertCampaign002Scenario(run, 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    for (const key of SCENARIO_KEYS) {
      expect(result.run.scenarios[key].healedPlayers).toEqual([]);
    }
    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(result.run.scenarios.scenario5.earnedUnits).toBeUndefined();
  });

  it('preserves the reopened target healedPlayers while clearing later current entries', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 2,
      players: [player(1), player(2)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, healedPlayers: [1, 2] },
        scenario3: { status: 'CURRENT', healedPlayers: [1] },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const result = reopenCampaign002Scenario(run, 'scenario2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1, 2]);
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([]);
  });

  it('clears scenario 5 healedPlayers when reopening resets it to pending', () => {
    const run = makeValidRun({
      campaignId: '002',
      playerCount: 2,
      players: [player(1), player(2)],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
        scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, healedPlayers: [1] },
        scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
        scenario4: {
          status: 'SUCCESSFUL',
          earnedUnits: 1,
          evasionCounters: 2,
          healedPlayers: [1],
        },
        scenario5: { status: 'CURRENT', healedPlayers: [2] },
      },
    });

    const result = reopenCampaign002Scenario(run, 'scenario4');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario4.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario4.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(result.run.scenarios.scenario5.healedPlayers).toEqual([]);
  });

  it('keeps earlier successful scenarios untouched when a later one resets', () => {
    const result = revertCampaign002Scenario(progressed(), 'scenario2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(result.run.scenarios.scenario1.earnedUnits).toBe(3);
    expect(result.run.scenarios.scenario1.headhunterDefeated).toBe(true);
    expect(result.run.scenarios.scenario1.endingHp).toEqual({ 1: 8, 2: 9 });
    expect(result.run.scenarios.scenario1.endingAspects).toEqual({
      1: ['LEADERSHIP'],
      2: ['LEADERSHIP'],
    });
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario2.earnedUnits).toBe(0);
    expect(result.run.scenarios.scenario2.endingAspects).toBeUndefined();
  });

  it('exempts the automatic reset from the units guard', () => {
    const run = progressed();
    run.scenarios.scenario1.earnedUnits = 1;
    run.players[0].purchasedMarketCards = [{ cardId: '25' }];

    const result = revertCampaign002Scenario(run, 'scenario1');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.run.scenarios.scenario1.earnedUnits).toBe(0);
      expect(result.run.players[0].purchasedMarketCards).toEqual([{ cardId: '25' }]);
    }
  });

  it('rejects non-successful scenarios and terminal runs', () => {
    expect(revertCampaign002Scenario(progressed(), 'scenario4')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_SUCCESSFUL',
    });
    expect(revertCampaign002Scenario({ ...progressed(), status: 'LOST' }, 'scenario1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
