import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from './catalogs';
import { initializeCampaign010Run } from './creation';
import { addRemovedCard, expertFailureMessage, maryAllyMessage, setMaryDefeated, setTrustEstablished } from './extras';
import { relockKingpin, setKingpinDefeated } from './kingpin';
import {
  assignVillain, randomizerAvailable, runScenarioRandomizer, setAttemptState, setCompleted, suggestedOrder,
} from './state';
import { freeVillains, kingpinUnlocked, readKingpinDefeated, readScenario } from './run-fields';

function run010(): CampaignRun {
  const run = makeValidRun({
    campaignId: '010',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }])),
  });
  return initializeCampaign010Run(run, 'ORDER');
}

function completeAll(run: CampaignRun): CampaignRun {
  let current = run;
  for (const scenario of CAMPAIGN_010_SCENARIOS) {
    const villain = freeVillains(current)[0];
    const assigned = assignVillain(current, scenario.key, villain);
    if (!assigned.ok) throw new Error(assigned.error);
    const completed = setCompleted(assigned.run, scenario.key, true);
    if (!completed.ok) throw new Error(completed.error);
    current = completed.run;
  }
  return current;
}

describe('campaign 010 non-linear state', () => {
  it('initializes five NONE scenarios and assigns unique villains', () => {
    const run = run010();
    expect(CAMPAIGN_010_SCENARIOS.map((scenario) => readScenario(run, scenario.key).attemptState)).toEqual([
      'NONE','NONE','NONE','NONE','NONE',
    ]);
    expect(freeVillains(run)).toHaveLength(5);
    expect(suggestedOrder(run)).toBe('HAMMERHEAD');

    const assigned = assignVillain(run, 'scenario205', 'HAMMERHEAD');
    expect(assigned.ok).toBe(true);
    if (assigned.ok) expect(freeVillains(assigned.run)).not.toContain('HAMMERHEAD');
  });

  it('rejects duplicate villains and freezes the villain after the first attempt', () => {
    const first = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!first.ok) return;
    expect(assignVillain(first.run, 'scenario206', 'HAMMERHEAD')).toEqual({ ok: false, error: 'VILLAIN_TAKEN' });

    const attempted = setAttemptState(first.run, 'scenario205', 'ATTEMPT_1');
    if (!attempted.ok) return;
    expect(assignVillain(attempted.run, 'scenario205', 'ELECTRO')).toEqual({ ok: false, error: 'VILLAIN_FROZEN' });
  });

  it('requires a villain for completion and blocks completion of a failed scenario', () => {
    expect(setCompleted(run010(), 'scenario205', true)).toEqual({ ok: false, error: 'NO_VILLAIN' });

    const assigned = assignVillain(run010(), 'scenario205', 'HAMMERHEAD');
    if (!assigned.ok) return;
    const failed = setAttemptState(assigned.run, 'scenario205', 'FAILED');
    if (!failed.ok) return;
    expect(setCompleted(failed.run, 'scenario205', true)).toEqual({ ok: false, error: 'COMPLETED_BLOCKED' });
  });

  it('advances two scenarios on a standard roll and one by two on the final roll', () => {
    let run = run010();
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      const assigned = assignVillain(run, scenario.key, freeVillains(run)[0]);
      if (!assigned.ok) return;
      run = assigned.run;
    }
    expect(randomizerAvailable(run)).toHaveLength(5);

    const first = runScenarioRandomizer(run, () => 0);
    expect(first.ok).toBe(true);
    if (first.ok) {
      const advanced = CAMPAIGN_010_SCENARIOS.filter((scenario) => readScenario(first.run, scenario.key).attemptState === 'ATTEMPT_1');
      expect(advanced).toHaveLength(2);
    }

    const single = run010();
    let assignedRun = single;
    for (const scenario of CAMPAIGN_010_SCENARIOS) {
      const assigned = assignVillain(assignedRun, scenario.key, freeVillains(assignedRun)[0]);
      if (!assigned.ok) return;
      assignedRun = assigned.run;
    }
    for (const scenario of CAMPAIGN_010_SCENARIOS.slice(0, 4)) {
      const completed = setCompleted(assignedRun, scenario.key, true);
      if (!completed.ok) return;
      assignedRun = completed.run;
    }
    expect(randomizerAvailable(assignedRun)).toHaveLength(1);
    const final = runScenarioRandomizer(assignedRun, () => 0);
    expect(final.ok).toBe(true);
    if (final.ok) {
      expect(readScenario(final.run, CAMPAIGN_010_SCENARIOS[4].key).attemptState).toBe('ATTEMPT_2');
    }
  });

  it('unlocks Kingpin only when all scenarios are completed or failed and re-locks on retry', () => {
    const completed = completeAll(run010());
    expect(kingpinUnlocked(completed)).toBe(true);

    const kingpin = setKingpinDefeated(completed, true, '2026-12-10');
    expect(kingpin.ok).toBe(true);
    if (!kingpin.ok) return;
    expect(kingpin.run.status).toBe('COMPLETED');
    expect(kingpin.run.endDate).toBe('2026-12-10');

    const retriedBase = structuredClone(completed);
    retriedBase.scenarios.scenario205.isCompleted = false;
    retriedBase.scenarios.scenario205.attemptState = 'FAILED';
    const prepared = structuredClone(retriedBase);
    const defeated = setKingpinDefeated(prepared, true, '2026-12-10');
    if (!defeated.ok) return;

    const retryable = structuredClone(retriedBase);
    retryable.kingpin = { isDefeated: true };
    retryable.status = 'IN_PROGRESS';
    retryable.endDate = null;
    const retried = setAttemptState(retryable, 'scenario205', 'ATTEMPT_2');
    expect(retried.ok).toBe(true);
    if (retried.ok) {
      expect(readKingpinDefeated(retried.run)).toBe(false);
      expect(retried.run.status).toBe('IN_PROGRESS');
      expect(retried.run.endDate).toBeNull();
    }
  });

  it('re-locks a defeated Kingpin when the lock condition is lost', () => {
    const completed = completeAll(run010());
    const kingpin = setKingpinDefeated(completed, true, '2026-12-10');
    if (!kingpin.ok) return;
    const reverted = structuredClone(kingpin.run);
    reverted.scenarios.scenario205.isCompleted = false;
    const relocked = relockKingpin(reverted);
    expect(readKingpinDefeated(relocked)).toBe(false);
    expect(relocked.status).toBe('IN_PROGRESS');
  });

  it('handles Mary and removed cards', () => {
    const trust = setTrustEstablished(run010(), true);
    if (!trust.ok) return;
    expect(maryAllyMessage(trust.run)).toContain('María Tifoidea');
    const defeated = setMaryDefeated(trust.run, true);
    if (defeated.ok) expect(maryAllyMessage(defeated.run)).toBeUndefined();

    const added = addRemovedCard(run010(), 'ALLY', '  Rictor  ');
    expect(added.ok).toBe(true);
    if (added.ok) expect(added.run.removedCards).toEqual([{ type: 'ALLY', name: 'Rictor' }]);
    expect(addRemovedCard(run010(), 'ALLY', ' ')).toEqual({ ok: false, error: 'INVALID_CARD' });
    expect(addRemovedCard({ ...run010(), removedCards: [{ type: 'ALLY', name: 'Rictor' }] }, 'ALLY', 'Rictor')).toEqual({ ok: false, error: 'DUPLICATE_CARD' });

    const expert = run010();
    expert.campaignDifficulty = 'EXPERT';
    expect(expertFailureMessage(expert, 'scenario205')).toContain('Robo al Museo de Arte');
  });

  it('initializes the villain mode and preserves it', () => {
    const run = initializeCampaign010Run(makeValidRun({ campaignId: '010', scenarios: Object.fromEntries(CAMPAIGN_010_SCENARIOS.map((s) => [s.key, { status: 'PENDING' }])) }), 'RANDOM');
    expect(run.villainMode).toBe('RANDOM');
  });
});

