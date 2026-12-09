import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { deriveReputationTrack } from './reputation';
import {
  addLastOnesStandingVillain,
  finalReputationScoreProposal,
  inheritedLastOnesStanding,
  lightAtTheEndThreat,
  removeLastOnesStandingVillain,
  setFinalReputationScore,
  setWakingNightmareCount,
  storeFinalReputationScoreProposal,
} from './scenario-assets';

function run004(): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', reputationCalculator: {
        victoryPoints: 20,
        noMinionsInPlay: true,
        noSideSchemesInPlay: true,
        noMainSchemeThreat: true,
        under18AccelerationTokens: true,
        noHeroDefeated: true,
      } },
      scenario2: { status: 'SUCCESSFUL', reputationCalculator: {
        victoryPoints: 10,
        noMinionsInPlay: false,
        noSideSchemesInPlay: false,
        noMainSchemeThreat: false,
        under18AccelerationTokens: false,
        noHeroDefeated: false,
      } },
      scenario3: { status: 'CURRENT', wakingNightmareCount: 2 },
      scenario4: { status: 'PENDING', lastOnesStanding: [] },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('Waking Nightmare and derived threat', () => {
  it('records a non-negative integer only while scenario 3 is current', () => {
    const run = run004();
    const changed = setWakingNightmareCount(run, 8);
    expect(changed.ok).toBe(true);
    if (changed.ok) expect(changed.run.scenarios.scenario3.wakingNightmareCount).toBe(8);
    expect(run.scenarios.scenario3.wakingNightmareCount).toBe(2);

    expect(setWakingNightmareCount(run, -1)).toEqual({ ok: false, error: 'INVALID_NIGHTMARE_COUNT' });
    expect(setWakingNightmareCount(run, 1.5)).toEqual({ ok: false, error: 'INVALID_NIGHTMARE_COUNT' });
    run.scenarios.scenario3.status = 'SUCCESSFUL';
    expect(setWakingNightmareCount(run, 4)).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
  });

  it('shows threat only for a current scenario 4 after a successful scenario 3', () => {
    const run = run004();
    expect(lightAtTheEndThreat(run)).toBeUndefined();
    run.scenarios.scenario3.status = 'SUCCESSFUL';
    run.scenarios.scenario4.status = 'CURRENT';
    expect(lightAtTheEndThreat(run)).toBe(2);
    run.scenarios.scenario4.status = 'SUCCESSFUL';
    expect(lightAtTheEndThreat(run)).toBeUndefined();
  });
});

describe('Last Ones Standing', () => {
  it('adds and removes unique source villains while scenario 4 is current', () => {
    const run = run004();
    run.scenarios.scenario3.status = 'SUCCESSFUL';
    run.scenarios.scenario4.status = 'CURRENT';
    const added = addLastOnesStandingVillain(run, 'Electro');
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.run.scenarios.scenario4.lastOnesStanding).toEqual(['Electro']);
    expect(addLastOnesStandingVillain(added.run, 'Electro')).toEqual({ ok: false, error: 'VILLAIN_ALREADY_SELECTED' });
    expect(addLastOnesStandingVillain(added.run, 'Unknown')).toEqual({ ok: false, error: 'UNKNOWN_VILLAIN' });

    const removed = removeLastOnesStandingVillain(added.run, 'Electro');
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.scenarios.scenario4.lastOnesStanding).toEqual([]);
  });

  it('enforces six villains and locks editing outside CURRENT', () => {
    const run = run004();
    run.scenarios.scenario4.status = 'CURRENT';
    run.scenarios.scenario4.lastOnesStanding = ['Doctor Octopus', 'Electro', 'Duende', 'Kraven el Cazador', 'Escorpión', 'Buitre'];
    expect(addLastOnesStandingVillain(run, 'Electro')).toEqual({ ok: false, error: 'VILLAIN_ALREADY_SELECTED' });
    run.scenarios.scenario4.lastOnesStanding = ['Doctor Octopus', 'Electro', 'Duende', 'Kraven el Cazador', 'Escorpión'];
    expect(addLastOnesStandingVillain(run, 'Buitre').ok).toBe(true);
    run.scenarios.scenario4.status = 'SUCCESSFUL';
    expect(removeLastOnesStandingVillain(run, 'Electro')).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
  });

  it('inherits the stored names only for current or successful scenario 5', () => {
    const run = run004();
    run.scenarios.scenario4.lastOnesStanding = ['Electro', 'Buitre'];
    expect(inheritedLastOnesStanding(run)).toEqual([]);
    run.scenarios.scenario5.status = 'CURRENT';
    expect(inheritedLastOnesStanding(run)).toEqual(['Electro', 'Buitre']);
    run.scenarios.scenario5.status = 'SUCCESSFUL';
    expect(inheritedLastOnesStanding(run)).toEqual(['Electro', 'Buitre']);
  });
});

describe('optional final reputation score', () => {
  it('proposes the derived track capped at 25 without persisting the proposal', () => {
    const run = run004();
    run.scenarios.scenario3.status = 'SUCCESSFUL';
    run.scenarios.scenario4.status = 'SUCCESSFUL';
    run.scenarios.scenario5.status = 'CURRENT';
    expect(deriveReputationTrack(run)).toBe(35);
    expect(finalReputationScoreProposal(run)).toBe(25);
    expect(run.scenarios.scenario5).not.toHaveProperty('finalReputationScore');

    const stored = storeFinalReputationScoreProposal(run);
    expect(stored.scenarios.scenario5.finalReputationScore).toBe(25);
    expect(run.scenarios.scenario5).not.toHaveProperty('finalReputationScore');
  });

  it('clamps integer limits, rejects fractions and allows clearing', () => {
    const run = run004();
    run.scenarios.scenario5.status = 'CURRENT';
    const high = setFinalReputationScore(run, 26);
    expect(high.ok).toBe(true);
    if (high.ok) expect(high.run.scenarios.scenario5.finalReputationScore).toBe(25);
    const low = setFinalReputationScore(run, -2);
    expect(low.ok).toBe(true);
    if (low.ok) expect(low.run.scenarios.scenario5.finalReputationScore).toBe(0);
    expect(setFinalReputationScore(run, 2.5)).toEqual({ ok: false, error: 'INVALID_FINAL_SCORE' });

    const cleared = setFinalReputationScore(high.ok ? high.run : run, null);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.scenarios.scenario5).not.toHaveProperty('finalReputationScore');
    expect(deriveReputationTrack(run)).toBe(35);
  });

  it('keeps a stored value on reopen and locks edits outside CURRENT', () => {
    const run = run004();
    run.scenarios.scenario5.status = 'CURRENT';
    run.scenarios.scenario5.finalReputationScore = 7;
    expect(finalReputationScoreProposal(run)).toBe(7);
    expect(storeFinalReputationScoreProposal(run)).toBe(run);
    run.scenarios.scenario5.status = 'SUCCESSFUL';
    expect(setFinalReputationScore(run, 9)).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
    expect(deriveReputationTrack(run)).toBe(35);
  });
});
