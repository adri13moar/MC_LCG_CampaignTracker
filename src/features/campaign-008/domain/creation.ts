import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { generateMoleTruth } from './mole';
import { readRemainingSecrets } from './run-fields';

/** Initializes the hidden mole truth and the campaign-specific defaults at creation. */
export function initializeCampaign008Run(
  run: CampaignRun,
  random: () => number = Math.random,
): CampaignRun {
  if (run.campaignId !== '008') return run;
  const next = structuredClone(run);
  next.moleTruth = generateMoleTruth(random);
  next.moleRevealed = false;
  next.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  next.remainingSecrets = {
    1: { ...readRemainingSecrets(next, 1) },
    2: { ...readRemainingSecrets(next, 2) },
    3: { ...readRemainingSecrets(next, 3) },
    4: { ...readRemainingSecrets(next, 4) },
  };
  const scenario5 = next.scenarios.scenario5;
  if (scenario5 !== undefined) {
    scenario5.assignedEvidence = [];
    scenario5.guessedMole = null;
    scenario5.neededExtraAttempts = false;
  }
  return next;
}
