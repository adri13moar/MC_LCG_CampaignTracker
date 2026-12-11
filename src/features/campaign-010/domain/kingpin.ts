import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';
import { kingpinUnlocked, readKingpinDefeated } from './run-fields';

export type KingpinError = 'RUN_NOT_IN_PROGRESS' | 'KINGPIN_LOCKED';

export type KingpinResult = { ok: true; run: CampaignRun } | { ok: false; error: KingpinError };

export function setKingpinDefeated(
  run: CampaignRun,
  value: boolean,
  today: string,
): KingpinResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (value && !kingpinUnlocked(run)) return { ok: false, error: 'KINGPIN_LOCKED' };

  const next = structuredClone(run);
  next.kingpin = { isDefeated: value };
  if (value) {
    next.status = 'COMPLETED';
    next.endDate = today;
  } else {
    next.status = 'IN_PROGRESS';
    next.endDate = null;
  }
  return { ok: true, run: next };
}

/** Resets the Kingpin victory when the unlock condition stops holding. */
export function relockKingpin(run: CampaignRun): CampaignRun {
  if (!readKingpinDefeated(run) || kingpinUnlocked(run)) return run;
  const next = structuredClone(run);
  next.kingpin = { isDefeated: false };
  next.status = 'IN_PROGRESS';
  next.endDate = null;
  return next;
}

/** Reopens a terminal 010 run: the Kingpin victory is cleared with the status revert. */
export async function reopenCampaign010Run(
  repository: RunRepository,
  run: CampaignRun,
): Promise<CampaignRun> {
  if (run.status === 'IN_PROGRESS') {
    throw new Error('La partida ya está en curso.');
  }

  const next = structuredClone(run);
  next.status = 'IN_PROGRESS';
  next.endDate = null;
  next.kingpin = { isDefeated: false };

  await repository.put(next);
  return next;
}
