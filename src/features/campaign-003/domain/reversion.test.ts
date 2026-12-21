import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { retryFailedScenario } from '../../campaign-run-detail/domain/scenario-progress';
import { isLastSuccessfulCampaign003Scenario, reopenCampaign003Scenario, revertCampaign003Scenario } from './reversion';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

function run003(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true, hasSecurityBreachBeenAdded: true },
      scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true },
      scenario3: { status: 'SUCCESSFUL', hasZapBeenAdded: true },
      scenario4: { status: 'CURRENT', hasNornStoneBeenAdded: true },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

function currentCount(run: CampaignRun): number {
  return SCENARIO_KEYS.filter((key) => run.scenarios[key]?.status === 'CURRENT').length;
}

describe('campaign 003 scenario reversion', () => {
  it('reopens the last successful scenario and preserves its flags', () => {
    const run = run003();

    const result = reopenCampaign003Scenario(run, 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario3.hasZapBeenAdded).toBe(true);
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.hasNornStoneBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(currentCount(result.run)).toBe(1);
    expect(run.scenarios.scenario3.status).toBe('SUCCESSFUL');
  });

  it('rejects reopening a non-last or non-successful scenario and terminal runs', () => {
    expect(reopenCampaign003Scenario(run003(), 'scenario1')).toEqual({
      ok: false,
      error: 'NOT_LAST_SUCCESSFUL',
    });
    expect(reopenCampaign003Scenario(run003(), 'scenario4')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_SUCCESSFUL',
    });
    expect(reopenCampaign003Scenario({ ...run003(), status: 'COMPLETED' }, 'scenario3')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('resets the target and every later scenario to explicit false', () => {
    const result = revertCampaign003Scenario(run003(), 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario1.hasCosmoBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario2.status).toBe('PENDING');
    expect(result.run.scenarios.scenario2.hasShawarmaBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.hasZapBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario4.status).toBe('PENDING');
    expect(result.run.scenarios.scenario4.hasNornStoneBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(currentCount(result.run)).toBe(1);
  });

  it('clears healedPlayers on every reverted scenario including scenario 5', () => {
    const run = run003({
      playerCount: 2,
      players: [
        { playerNumber: 1, ...makeValidNormalPlayer() },
        { playerNumber: 2, ...makeValidNormalPlayer({ playerName: 'Luis' }) },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true, healedPlayers: [1] },
        scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true, healedPlayers: [2] },
        scenario3: { status: 'SUCCESSFUL', hasZapBeenAdded: true, healedPlayers: [1] },
        scenario4: { status: 'SUCCESSFUL', hasNornStoneBeenAdded: true, healedPlayers: [2] },
        scenario5: { status: 'CURRENT', healedPlayers: [1, 2] },
      },
    });

    const result = revertCampaign003Scenario(run, 'scenario1');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    for (const key of SCENARIO_KEYS) {
      expect(result.run.scenarios[key].healedPlayers).toEqual([]);
    }
    expect(result.run.scenarios.scenario1.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
  });

  it('preserves the reopened target healedPlayers while clearing later current entries', () => {
    const run = run003({
      playerCount: 2,
      players: [
        { playerNumber: 1, ...makeValidNormalPlayer() },
        { playerNumber: 2, ...makeValidNormalPlayer({ playerName: 'Luis' }) },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true, healedPlayers: [1, 2] },
        scenario3: { status: 'CURRENT', healedPlayers: [1] },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const result = reopenCampaign003Scenario(run, 'scenario2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1, 2]);
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([]);
  });

  it('clears scenario 5 healedPlayers when reopening resets it to pending', () => {
    const run = run003({
      playerCount: 2,
      players: [
        { playerNumber: 1, ...makeValidNormalPlayer() },
        { playerNumber: 2, ...makeValidNormalPlayer({ playerName: 'Luis' }) },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
        scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true },
        scenario3: { status: 'SUCCESSFUL', hasZapBeenAdded: true },
        scenario4: { status: 'SUCCESSFUL', hasNornStoneBeenAdded: true, healedPlayers: [1] },
        scenario5: { status: 'CURRENT', healedPlayers: [2] },
      },
    });

    const result = reopenCampaign003Scenario(run, 'scenario4');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario4.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario4.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario5.status).toBe('PENDING');
    expect(result.run.scenarios.scenario5.healedPlayers).toEqual([]);
  });

  it('keeps earlier successful scenarios untouched when a later one resets', () => {
    const result = revertCampaign003Scenario(run003(), 'scenario2');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(result.run.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario2.hasShawarmaBeenAdded).toBe(false);
    expect(result.run.scenarios.scenario3.status).toBe('PENDING');
  });

  it('rejects non-successful scenarios, unknown keys and terminal runs', () => {
    expect(revertCampaign003Scenario(run003(), 'scenario4')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_SUCCESSFUL',
    });
    expect(revertCampaign003Scenario(run003(), 'unknown')).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
    expect(revertCampaign003Scenario({ ...run003(), status: 'ABANDONED' }, 'scenario1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('preserves flags when a failed scenario is retried', () => {
    const run = run003({
      scenarios: {
        scenario1: { status: 'FAILED', hasCosmoBeenAdded: true, hasSecurityBreachBeenAdded: false },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const retried = retryFailedScenario(run, 'scenario1');
    expect(retried.ok).toBe(true);
    if (retried.ok) {
      expect(retried.run.scenarios.scenario1.status).toBe('CURRENT');
      expect(retried.run.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
      expect(retried.run.scenarios.scenario1.hasSecurityBreachBeenAdded).toBe(false);
    }
  });

  it('identifies the last successful scenario', () => {
    expect(isLastSuccessfulCampaign003Scenario(run003(), 'scenario3')).toBe(true);
    expect(isLastSuccessfulCampaign003Scenario(run003(), 'scenario2')).toBe(false);
    expect(isLastSuccessfulCampaign003Scenario(run003(), 'scenario4')).toBe(false);
  });
});
