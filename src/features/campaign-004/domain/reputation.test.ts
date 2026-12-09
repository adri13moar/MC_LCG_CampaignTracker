import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  calculateScenarioReputation,
  capReputationTrack,
  deriveReputationTrack,
} from './reputation';

function calculator(victoryPoints: number, checked = 0) {
  return {
    victoryPoints,
    noMinionsInPlay: checked >= 1,
    noSideSchemesInPlay: checked >= 2,
    noMainSchemeThreat: checked >= 3,
    under18AccelerationTokens: checked >= 4,
    noHeroDefeated: checked >= 5,
  };
}

function run004(): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(4, 2) },
      scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(3, 4) },
      scenario3: { status: 'CURRENT', reputationCalculator: calculator(20, 5) },
      scenario4: { status: 'FAILED', reputationCalculator: calculator(20, 5) },
      scenario5: { status: 'SUCCESSFUL', finalReputationScore: 25 },
    },
  });
}

describe('campaign 004 derived reputation', () => {
  it('adds victory points and the five condition flags with absent-field defaults', () => {
    expect(calculateScenarioReputation({})).toBe(0);
    expect(calculateScenarioReputation({ reputationCalculator: calculator(4, 2) })).toBe(6);
    expect(calculateScenarioReputation({ reputationCalculator: calculator(0, 5) })).toBe(5);
  });

  it('sums only successful scenarios 1-4 and excludes scenario 5 and all other statuses', () => {
    const run = run004();
    expect(deriveReputationTrack(run)).toBe(13);
    expect(run).not.toHaveProperty('reputationTrackValue');

    run.scenarios.scenario2.status = 'PENDING';
    expect(deriveReputationTrack(run)).toBe(6);
    run.scenarios.scenario1.status = 'CURRENT';
    expect(deriveReputationTrack(run)).toBe(0);
  });

  it('displays the actual sum above 25 while capping only milestone evaluation', () => {
    const run = run004();
    run.scenarios.scenario1.reputationCalculator = calculator(20, 5);
    run.scenarios.scenario2.reputationCalculator = calculator(20, 5);
    expect(deriveReputationTrack(run)).toBe(50);
    expect(capReputationTrack(deriveReputationTrack(run))).toBe(25);
    expect(capReputationTrack(12)).toBe(12);
    expect(capReputationTrack(-1)).toBe(0);
  });

  it('never derives a campaign 004 track from campaign 001 fields or runs', () => {
    const run = run004();
    run.campaignId = '001';
    run.players[0].basicUpgrade = { type: 'ATTACK', tier: 'IMPROVED' };
    run.scenarios.scenario1.hydraPrisonDefeated = true;
    expect(deriveReputationTrack(run)).toBe(0);
    expect(capReputationTrack(deriveReputationTrack(run))).toBe(0);
  });
});
