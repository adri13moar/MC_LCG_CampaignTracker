import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { EVIDENCE_CARDS } from './catalogs';
import type { EvidenceCard } from './catalogs';
import { applyMoleReveal } from './mole';
import { readAssignedEvidence, readMoleTruth, readRevealedEvidenceMap } from './run-fields';

export type EvidenceError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'SCENARIO_NOT_EDITABLE'
  | 'SLOT_ALREADY_FILLED'
  | 'POOL_EMPTY'
  | 'SCENARIO_FIVE_LOCKED'
  | 'SCENARIO_FIVE_LIMIT';

export type EvidenceResult =
  | { ok: true; run: CampaignRun; card: EvidenceCard }
  | { ok: false; error: EvidenceError };

function pool(run: CampaignRun): EvidenceCard[] {
  const truth = readMoleTruth(run);
  const excluded = new Set<string>();
  if (truth) {
    excluded.add(truth.means);
    excluded.add(truth.motive);
    excluded.add(truth.opportunity);
  }
  for (const id of Object.values(readRevealedEvidenceMap(run))) {
    if (id !== null) excluded.add(id);
  }
  for (const id of readAssignedEvidence(run)) excluded.add(id);
  return EVIDENCE_CARDS.filter((card) => !excluded.has(card.id));
}

export function availableEvidence(run: CampaignRun): EvidenceCard[] {
  return pool(run);
}

export function revealEvidence(
  run: CampaignRun,
  scenarioNumber: number,
  random: () => number = Math.random,
): EvidenceResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  if (readRevealedEvidenceMap(run)[scenarioNumber] !== null) {
    return { ok: false, error: 'SLOT_ALREADY_FILLED' };
  }
  const cards = pool(run);
  if (cards.length === 0) return { ok: false, error: 'POOL_EMPTY' };

  const index = Math.min(cards.length - 1, Math.floor(random() * cards.length));
  const card = cards[index];
  const next = structuredClone(run);
  next.revealedEvidenceScenarios1To4 = {
    ...(next.revealedEvidenceScenarios1To4 ?? {}),
    [scenarioNumber]: card.id,
  };
  return { ok: true, run: applyMoleReveal(next), card };
}

export function addScenario5Evidence(
  run: CampaignRun,
  random: () => number = Math.random,
): EvidenceResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (run.scenarios.scenario5?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_FIVE_LOCKED' };
  }
  const earlierSuccessful = ['scenario1', 'scenario2', 'scenario3', 'scenario4'].every(
    (key) => run.scenarios[key]?.status === 'SUCCESSFUL',
  );
  if (!earlierSuccessful) return { ok: false, error: 'SCENARIO_FIVE_LOCKED' };
  if (readAssignedEvidence(run).length >= 2) {
    return { ok: false, error: 'SCENARIO_FIVE_LIMIT' };
  }
  const cards = pool(run);
  if (cards.length === 0) return { ok: false, error: 'POOL_EMPTY' };

  const index = Math.min(cards.length - 1, Math.floor(random() * cards.length));
  const card = cards[index];
  const next = structuredClone(run);
  next.scenarios.scenario5.assignedEvidence = [...readAssignedEvidence(run), card.id];
  return { ok: true, run: applyMoleReveal(next), card };
}
