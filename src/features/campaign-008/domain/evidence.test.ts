import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { addScenario5Evidence, availableEvidence, revealEvidence } from './evidence';

function run008(): CampaignRun {
  const run = makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  return run;
}

describe('campaign 008 evidence', () => {
  it('excludes the truth cards from the pool and reveals one card per slot', () => {
    const run = run008();
    expect(availableEvidence(run).map((card) => card.id)).toEqual([
      'EVD-002','EVD-003','EVD-005','EVD-006','EVD-008','EVD-009',
    ]);

    const result = revealEvidence(run, 1, () => 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.card.id).toBe('EVD-002');
    expect(result.run.revealedEvidenceScenarios1To4?.[1]).toBe('EVD-002');

    expect(revealEvidence(result.run, 1, () => 0)).toEqual({
      ok: false,
      error: 'SLOT_ALREADY_FILLED',
    });
  });

  it('rejects pending scenarios and empty pools', () => {
    const run = run008();
    expect(revealEvidence(run, 2, () => 0)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });

    const filled = run008();
    filled.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-003', 3: null, 4: null };
    expect(revealEvidence(filled, 1, () => 0)).toEqual({
      ok: false,
      error: 'SLOT_ALREADY_FILLED',
    });
  });

  it('adds up to two scenario 5 cards when the earlier scenarios are successful', () => {
    const run = run008();
    for (const key of ['scenario1','scenario2','scenario3','scenario4']) {
      run.scenarios[key] = { status: 'SUCCESSFUL' };
    }
    run.scenarios.scenario5 = { status: 'CURRENT', guessedMole: null, assignedEvidence: [] };

    const first = addScenario5Evidence(run, () => 0);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = addScenario5Evidence(first.run, () => 0);
    if (second.ok) {
      expect(second.run.scenarios.scenario5.assignedEvidence).toHaveLength(2);
      expect(addScenario5Evidence(second.run, () => 0)).toEqual({
        ok: false,
        error: 'SCENARIO_FIVE_LIMIT',
      });
    }
  });
});
