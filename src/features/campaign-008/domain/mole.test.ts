import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { applyMoleReveal, deriveDeduction, generateMoleTruth, revealedMole } from './mole';
import { setGuessedMole } from './scenario-fields';

function run008(truth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' }): CampaignRun {
  const run = makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT', guessedMole: null },
    },
  });
  run.moleTruth = truth;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  return run;
}

function revealAllExceptTruth(run: CampaignRun): CampaignRun {
  const truth = new Set([run.moleTruth!.means, run.moleTruth!.motive, run.moleTruth!.opportunity]);
  const others = ['EVD-001','EVD-002','EVD-003','EVD-004','EVD-005','EVD-006','EVD-007','EVD-008','EVD-009'].filter((id) => !truth.has(id));
  const next = structuredClone(run);
  next.revealedEvidenceScenarios1To4 = { 1: others[0], 2: others[1], 3: others[2], 4: others[3] };
  next.scenarios.scenario5.assignedEvidence = [others[4], others[5]];
  return next;
}

describe('campaign 008 mole deduction', () => {
  it('generates one card per type deterministically', () => {
    expect(generateMoleTruth(() => 0)).toEqual({
      means: 'EVD-001',
      motive: 'EVD-004',
      opportunity: 'EVD-007',
    });
    expect(generateMoleTruth(() => 0.99)).toEqual({
      means: 'EVD-003',
      motive: 'EVD-006',
      opportunity: 'EVD-009',
    });
  });

  it('has 27 remaining rows with no evidence and eliminates containing rows', () => {
    const run = run008();
    expect(deriveDeduction(run).remaining).toHaveLength(27);

    const withOne = structuredClone(run);
    withOne.revealedEvidenceScenarios1To4 = { 1: 'EVD-001', 2: null, 3: null, 4: null };
    const state = deriveDeduction(withOne);
    expect(state.remaining.length).toBeLessThan(27);
    expect(state.revealed).toEqual(['EVD-001']);
  });

  it('leaves one row when every non-truth card is revealed and reveals the mole', () => {
    const state = deriveDeduction(revealAllExceptTruth(run008()));
    expect(state.single?.row.id).toBe('MED-001');
    expect(state.single?.grid).toBe('MEDICAL');

    const revealed = applyMoleReveal(revealAllExceptTruth(run008()));
    expect(revealed.moleRevealed).toBe(true);
    expect(applyMoleReveal(revealed)).toBe(revealed);
  });

  it('reveals the mole on a failed accusation and keeps it permanent', () => {
    const result = setGuessedMole(run008(), false);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.run.moleRevealed).toBe(true);
  });

  it('keeps the revealed mole identity visible after the deduction changes', () => {
    const revealed = applyMoleReveal(revealAllExceptTruth(run008()));
    const reverted = structuredClone(revealed);
    reverted.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
    expect(deriveDeduction(reverted).single).toBeNull();
    expect(revealedMole(reverted)?.row.id).toBe('MED-001');
    expect(revealedMole(reverted)?.gridName).toBe('Director médico');
  });

  it('reports a single-grid inconsistency', () => {
    const run = run008();
    run.revealedEvidenceScenarios1To4 = { 1: 'EVD-001', 2: 'EVD-002', 3: 'EVD-003', 4: null };
    expect(deriveDeduction(run).inconsistentGrids).toContain('Director médico');
  });

  it('reports complete inconsistency when every row is eliminated', () => {
    const run = run008();
    run.revealedEvidenceScenarios1To4 = { 1: 'EVD-001', 2: 'EVD-002', 3: 'EVD-003', 4: 'EVD-004' };
    run.scenarios.scenario5.assignedEvidence = ['EVD-005', 'EVD-006', 'EVD-007', 'EVD-008', 'EVD-009'];
    const state = deriveDeduction(run);
    expect(state.remaining).toHaveLength(0);
    expect(state.completeInconsistency).toBe(true);
    expect(state.inconsistentGrids).toHaveLength(3);
  });
});
