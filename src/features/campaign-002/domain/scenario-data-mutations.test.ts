import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  campaign002ResultGuard,
  setEliminatedPlayers,
  setEvasionCounters,
  setHeadhunterDefeated,
} from './scenario-data';

function player(number: number, expert = false): PlayerData {
  return { playerNumber: number, ...(expert ? makeValidExpertPlayer() : makeValidNormalPlayer()) };
}

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [player(1), player(2)],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT', evasionCounters: null },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 002 headhunter mutation', () => {
  it('toggles the headhunter while the scenario is current, including scenario 5', () => {
    const current = run002({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const first = setHeadhunterDefeated(current, 'scenario1', true);
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.run.scenarios.scenario1.headhunterDefeated).toBe(true);

    const informational = run002({ scenarios: { ...run002().scenarios, scenario4: { status: 'PENDING' }, scenario5: { status: 'CURRENT' } } });
    const fifth = setHeadhunterDefeated(informational, 'scenario5', true);
    expect(fifth.ok).toBe(true);
    if (fifth.ok) expect(fifth.run.scenarios.scenario5.headhunterDefeated).toBe(true);
  });

  it('rejects locked or terminal scenarios', () => {
    expect(setHeadhunterDefeated(run002(), 'scenario1', true)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_CURRENT',
    });
    expect(setHeadhunterDefeated({ ...run002(), status: 'COMPLETED' }, 'scenario4', true)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});

describe('campaign 002 evasion mutation', () => {
  it('records and clamps the counters on scenario 4 while it is current', () => {
    const recorded = setEvasionCounters(run002(), 2);
    expect(recorded.ok).toBe(true);
    if (recorded.ok) expect(recorded.run.scenarios.scenario4.evasionCounters).toBe(2);

    const high = setEvasionCounters(run002(), 8);
    if (high.ok) expect(high.run.scenarios.scenario4.evasionCounters).toBe(3);

    const low = setEvasionCounters(run002(), -3);
    if (low.ok) expect(low.run.scenarios.scenario4.evasionCounters).toBe(0);

    expect(setEvasionCounters(run002(), 1.5)).toEqual({
      ok: false,
      error: 'INVALID_EVASION_COUNTERS',
    });
  });

  it('rejects other scenarios, locked scenario 4 and terminal runs', () => {
    expect(setEvasionCounters(run002(), 2, 'scenario3')).toEqual({
      ok: false,
      error: 'EVASION_SCENARIO_ONLY',
    });
    expect(
      setEvasionCounters(
        run002({
          scenarios: { ...run002().scenarios, scenario4: { status: 'SUCCESSFUL', evasionCounters: 2 } },
        }),
        1,
      ),
    ).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
    expect(setEvasionCounters({ ...run002(), status: 'LOST' }, 2, 'scenario4')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});

describe('campaign 002 eliminated players mutation', () => {
  it('records eliminated players in Expert while the scenario is current', () => {
    const run = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, true), player(2, true)],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const result = setEliminatedPlayers(run, 'scenario1', [2, 1]);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.run.scenarios.scenario1.eliminatedPlayers).toEqual([2, 1]);

    expect(setEliminatedPlayers(run, 'scenario1', [0])).toEqual({
      ok: false,
      error: 'INVALID_PLAYER_NUMBER',
    });
    expect(setEliminatedPlayers(run, 'scenario1', [1, 1])).toEqual({
      ok: false,
      error: 'INVALID_PLAYER_NUMBER',
    });
    expect(setEliminatedPlayers(run, 'scenario1', [3])).toEqual({
      ok: false,
      error: 'INVALID_PLAYER_NUMBER',
    });
  });

  it('rejects Normal runs, scenario 5 and locked scenarios', () => {
    expect(setEliminatedPlayers(run002(), 'scenario1', [1])).toEqual({
      ok: false,
      error: 'ELIMINATED_PLAYERS_EXPERT_ONLY',
    });

    const expert = run002({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, true), player(2, true)],
    });
    expect(setEliminatedPlayers(expert, 'scenario5', [1])).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
    expect(setEliminatedPlayers(expert, 'scenario1', [1])).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_CURRENT',
    });
  });
});

describe('campaign 002 scenario 4 success guard', () => {
  it('requires evasion counters before marking scenario 4 successful', () => {
    expect(campaign002ResultGuard(run002(), 'scenario4', 'SUCCESSFUL')).toBe(
      'NO_EVASION_COUNTERS',
    );

    const recorded = setEvasionCounters(run002(), 0);
    if (!recorded.ok) throw new Error('expected a recorded value');
    expect(campaign002ResultGuard(recorded.run, 'scenario4', 'SUCCESSFUL')).toBeUndefined();
    expect(campaign002ResultGuard(run002(), 'scenario4', 'FAILED')).toBeUndefined();
    expect(campaign002ResultGuard(run002(), 'scenario3', 'SUCCESSFUL')).toBeUndefined();
  });
});
