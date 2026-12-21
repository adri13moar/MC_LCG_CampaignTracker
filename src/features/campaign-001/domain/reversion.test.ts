import { describe, expect, it } from 'vitest';

import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import { changeStatus } from '../../run-lifecycle/domain/lifecycle';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { SCENARIO_DATA_DEFAULTS, readScenarioData } from './scenario-data';
import { revertScenario, scenarioInvariantHolds } from './reversion';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

function completeRun(statuses: Partial<Record<(typeof SCENARIO_KEYS)[number], ScenarioStatus>> = {}): CampaignRun {
  const scenarios: Record<string, { status: ScenarioStatus; [key: string]: unknown }> = {};
  SCENARIO_KEYS.forEach((key, index) => {
    const defaultStatus: ScenarioStatus = index === SCENARIO_KEYS.length - 1 ? 'PENDING' : 'SUCCESSFUL';
    scenarios[key] = { status: statuses[key] ?? defaultStatus };
  });
  scenarios.scenario1.experimentalWeaponsAdded = ['LASER_RIFLE'];
  scenarios.scenario2.delayCountersOnMainScheme = 3;
  scenarios.scenario3.rescuedAlliesCount = 2;
  Object.assign(scenarios.scenario4, {
    hydraPrisonDefeated: true,
    playersEndedInHeroMode: [1, 2],
    playersEngagedWithEnemy: [1],
    alliesRemovedFromCampaign: [],
  });

  return makeValidRun({
    playerCount: 2,
    players: [1, 2].map((playerNumber) => ({
      playerNumber,
      playerName: `Player ${playerNumber}`,
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspects: ['LEADERSHIP'],
      currentHp: 10,
      obligations: ['ZOLA_ALGORITHM'],
      techUpgrade: 'LASER_CANNON',
      basicUpgrade: { type: 'ATTACK', tier: 'IMPROVED' },
      rescuedAlly: ['ELEKTRA'],
    })),
    drafts: {
      techUpgrade: {
        kind: 'TECH',
        turnOrder: [1, 2],
        resolutions: { 1: { status: 'SELECTED', value: 'LASER_CANNON' }, 2: { status: 'SKIPPED' } },
        finalized: true,
      },
      basicUpgrade: {
        kind: 'BASIC',
        turnOrder: [1, 2],
        resolutions: { 1: { status: 'SELECTED', value: 'ATTACK' }, 2: { status: 'SKIPPED' } },
        finalized: true,
      },
    },
    scenarios,
  }) as CampaignRun;
}

describe('campaign 001 scenario reversion', () => {
  it('reopens a SUCCESSFUL scenario as CURRENT without changing data', () => {
    const run = completeRun({ scenario3: 'SUCCESSFUL', scenario4: 'CURRENT' });

    const result = revertScenario(run, 'scenario3', 'CURRENT');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario3.rescuedAlliesCount).toBe(2);
    expect(result.run.players.map((player) => player.rescuedAlly)).toEqual([['ELEKTRA'], ['ELEKTRA']]);
    expect(result.run).not.toBe(run);
  });

  it('rejects targets that cannot be reverted', () => {
    const run = completeRun({ scenario1: 'CURRENT' });

    expect(revertScenario(run, 'scenario1', 'PENDING')).toEqual({ ok: false, reason: 'NOT_SUCCESSFUL' });
    expect(revertScenario(run, 'unknown', 'PENDING')).toEqual({ ok: false, reason: 'UNKNOWN_SCENARIO' });
  });

  it('reverting scenario 1 resets weapons, tech upgrades and the tech draft', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario1', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const reverted = result.run;

    expect(reverted.scenarios.scenario1.status).toBe('CURRENT');
    expect(readScenarioData(reverted.scenarios.scenario1)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(reverted.players.map((player) => player.techUpgrade)).toEqual([undefined, undefined]);
    expect(reverted.drafts?.techUpgrade).toEqual({
      kind: 'TECH',
      turnOrder: [1, 2],
      resolutions: { 1: { status: 'UNRESOLVED' }, 2: { status: 'UNRESOLVED' } },
      finalized: false,
    });
    expect(scenarioInvariantHolds(reverted)).toBe(true);
  });

  it('reverting scenario 2 resets the delay, basic upgrades and the basic draft', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario2', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(readScenarioData(result.run.scenarios.scenario2)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(result.run.players.map((player) => player.basicUpgrade)).toEqual([undefined, undefined]);
    expect(result.run.drafts?.basicUpgrade).toEqual({
      kind: 'BASIC',
      turnOrder: [1, 2],
      resolutions: { 1: { status: 'UNRESOLVED' }, 2: { status: 'UNRESOLVED' } },
      finalized: false,
    });
  });

  it('reverting scenario 3 clears rescued allies and the recorded count', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario3', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(readScenarioData(result.run.scenarios.scenario3)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(result.run.players.map((player) => player.rescuedAlly)).toEqual([[], []]);
  });

  it('reverting scenario 4 reverts its fields and re-evaluates the tier without clearing it', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario4', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario4.status).toBe('CURRENT');
    expect(readScenarioData(result.run.scenarios.scenario4)).toEqual(SCENARIO_DATA_DEFAULTS);
    expect(result.run.players.map((player) => player.basicUpgrade)).toEqual([
      { type: 'ATTACK', tier: 'BASIC' },
      { type: 'ATTACK', tier: 'BASIC' },
    ]);
  });

  it('forces later successful scenarios to PENDING with reverted data', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario1', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(Object.fromEntries(SCENARIO_KEYS.map((key) => [key, result.run.scenarios[key].status]))).toEqual({
      scenario1: 'CURRENT',
      scenario2: 'PENDING',
      scenario3: 'PENDING',
      scenario4: 'PENDING',
      scenario5: 'PENDING',
    });
    for (const key of SCENARIO_KEYS) {
      expect(readScenarioData(result.run.scenarios[key])).toEqual(SCENARIO_DATA_DEFAULTS);
    }
    expect(result.run.players.map((player) => player.techUpgrade)).toEqual([undefined, undefined]);
    expect(result.run.players.map((player) => player.basicUpgrade)).toEqual([undefined, undefined]);
    expect(result.run.players.map((player) => player.rescuedAlly)).toEqual([[], []]);
  });

  it('preserves obligations and common data through the cascade', () => {
    const run = completeRun();

    const result = revertScenario(run, 'scenario2', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.players.map((player) => player.obligations)).toEqual([
      ['ZOLA_ALGORITHM'],
      ['ZOLA_ALGORITHM'],
    ]);
    expect(result.run.runId).toBe(run.runId);
    expect(result.run.playerCount).toBe(run.playerCount);
    expect(result.run.campaignDifficulty).toBe(run.campaignDifficulty);
    expect(result.run.notes).toBe(run.notes);
    expect(scenarioInvariantHolds(result.run)).toBe(true);
  });

  it('preserves endingAspects when a SUCCESSFUL scenario is reopened as CURRENT', () => {
    const run = completeRun({ scenario3: 'SUCCESSFUL', scenario4: 'CURRENT' });
    run.scenarios.scenario3.endingHp = { 1: 8 };
    run.scenarios.scenario3.endingAspects = { 1: ['LEADERSHIP'] };

    const result = revertScenario(run, 'scenario3', 'CURRENT');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.run.scenarios.scenario3).toEqual({
      status: 'CURRENT',
      rescuedAlliesCount: 2,
      endingHp: { 1: 8 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });
  });

  it('clears endingAspects together with endingHp on a generic reset to PENDING', () => {
    const run = completeRun();
    run.scenarios.scenario1.endingHp = { 1: 10 };
    run.scenarios.scenario1.endingAspects = { 1: ['LEADERSHIP'] };
    run.scenarios.scenario2.endingHp = { 1: 9 };
    run.scenarios.scenario2.endingAspects = { 1: ['LEADERSHIP'] };

    const result = revertScenario(run, 'scenario1', 'PENDING');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    for (const key of SCENARIO_KEYS) {
      expect(result.run.scenarios[key]).not.toHaveProperty('endingHp');
      expect(result.run.scenarios[key]).not.toHaveProperty('endingAspects');
    }
    expect(run.scenarios.scenario1.endingAspects).toEqual({ 1: ['LEADERSHIP'] });
  });

  it('preserves campaign 001 per-player data when a terminal run is reopened', async () => {
    const run = {
      ...completeRun(),
      status: 'COMPLETED' as const,
      endDate: '2026-11-22',
    };
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', '2026-11-23');

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.players.map((player) => player.techUpgrade)).toEqual(['LASER_CANNON', 'LASER_CANNON']);
    expect(reopened.players.map((player) => player.basicUpgrade)).toEqual([
      { type: 'ATTACK', tier: 'IMPROVED' },
      { type: 'ATTACK', tier: 'IMPROVED' },
    ]);
    expect(reopened.players.map((player) => player.rescuedAlly)).toEqual([['ELEKTRA'], ['ELEKTRA']]);
    expect(reopened.players.map((player) => player.obligations)).toEqual([
      ['ZOLA_ALGORITHM'],
      ['ZOLA_ALGORITHM'],
    ]);
  });
});
