import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { DEDUCTION_GRIDS, EVIDENCE_CARDS } from './catalogs';
import type { BoardMemberKey, DeductionGridRow } from './catalogs';
import { readAssignedEvidence, readMoleRevealed, readRevealedEvidenceMap } from './run-fields';

export type EvidenceType = 'MEANS' | 'MOTIVE' | 'OPPORTUNITY';

export interface MoleTruth {
  means: string;
  motive: string;
  opportunity: string;
}

export function generateMoleTruth(random: () => number = Math.random): MoleTruth {
  const pick = (type: EvidenceType): string => {
    const cards = EVIDENCE_CARDS.filter((card) => card.type === type);
    const index = Math.min(cards.length - 1, Math.floor(random() * cards.length));
    return cards[index].id;
  };
  return { means: pick('MEANS'), motive: pick('MOTIVE'), opportunity: pick('OPPORTUNITY') };
}

export interface RemainingSuspicion {
  grid: BoardMemberKey;
  gridName: string;
  row: DeductionGridRow;
}

export interface DeductionState {
  revealed: string[];
  grids: Array<{
    key: BoardMemberKey;
    nameEs: string;
    rows: Array<{ row: DeductionGridRow; eliminated: boolean }>;
  }>;
  remaining: RemainingSuspicion[];
  single: RemainingSuspicion | null;
  inconsistentGrids: string[];
  completeInconsistency: boolean;
}

export function deriveDeduction(run: CampaignRun): DeductionState {
  const revealed = [
    ...Object.values(readRevealedEvidenceMap(run)).filter((id): id is string => id !== null),
    ...readAssignedEvidence(run),
  ];
  const revealedSet = new Set(revealed);

  const grids = DEDUCTION_GRIDS.map((grid) => ({
    key: grid.key,
    nameEs: grid.nameEs,
    rows: grid.rows.map((row) => ({
      row,
      eliminated:
        revealedSet.has(row.means) ||
        revealedSet.has(row.motive) ||
        revealedSet.has(row.opportunity),
    })),
  }));

  const remaining: RemainingSuspicion[] = [];
  for (const grid of grids) {
    for (const entry of grid.rows) {
      if (!entry.eliminated) remaining.push({ grid: grid.key, gridName: grid.nameEs, row: entry.row });
    }
  }

  return {
    revealed,
    grids,
    remaining,
    single: remaining.length === 1 ? remaining[0] : null,
    inconsistentGrids: grids.filter((grid) => grid.rows.every((entry) => entry.eliminated)).map((grid) => grid.nameEs),
    completeInconsistency: remaining.length === 0,
  };
}

/** Applies the permanent mole reveal when the deduction is solved or the accusation failed. */
export function applyMoleReveal(run: CampaignRun): CampaignRun {
  if (readMoleRevealed(run)) return run;
  const state = deriveDeduction(run);
  if (state.single === null) return run;
  const next = structuredClone(run);
  next.moleRevealed = true;
  return next;
}

/** Rows that remain for the truth triple: used to display the revealed mole. */
export function revealedMole(run: CampaignRun): RemainingSuspicion | undefined {
  if (!readMoleRevealed(run)) return undefined;
  const truth = run.moleTruth;
  if (truth === undefined) return undefined;
  for (const grid of DEDUCTION_GRIDS) {
    for (const row of grid.rows) {
      if (
        row.means === truth.means &&
        row.motive === truth.motive &&
        row.opportunity === truth.opportunity
      ) {
        return { grid: grid.key, gridName: grid.nameEs, row };
      }
    }
  }
  return undefined;
}
