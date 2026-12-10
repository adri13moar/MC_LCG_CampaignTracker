import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { MARAUDER_KEYS, marauderSpanishName } from './catalogs';
import type { Marauder } from './catalogs';
import { readDefeatedMarauders, readMarauderScenario2 } from './run-fields';

export type MarauderError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'SCENARIO_NOT_EDITABLE'
  | 'UNKNOWN_MARAUDER'
  | 'MARAUDER_ALREADY_SELECTED'
  | 'INVALID_SLOT'
  | 'MARAUDERS_INCOMPLETE'
  | 'ALREADY_DRAWN'
  | 'NO_MARAUDERS_AVAILABLE';

export type MarauderResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: MarauderError };

export type DrawResult =
  | { ok: true; run: CampaignRun; marauder: Marauder; label: string }
  | { ok: false; error: MarauderError };

export function setDefeatedMarauder(
  run: CampaignRun,
  index: number,
  marauder: Marauder | null,
): MarauderResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (run.scenarios.scenario1?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  if (!Number.isInteger(index) || index < 0 || index > 2) {
    return { ok: false, error: 'INVALID_SLOT' };
  }

  const current = readDefeatedMarauders(run);
  if (marauder !== null && !MARAUDER_KEYS.includes(marauder)) {
    return { ok: false, error: 'UNKNOWN_MARAUDER' };
  }
  if (index > current.length) return { ok: false, error: 'INVALID_SLOT' };
  if (
    marauder !== null &&
    current.some((selected, position) => selected === marauder && position !== index)
  ) {
    return { ok: false, error: 'MARAUDER_ALREADY_SELECTED' };
  }

  const nextSelected = [...current];
  if (marauder === null) nextSelected.splice(index, 1);
  else if (index < nextSelected.length) nextSelected[index] = marauder;
  else nextSelected.push(marauder);

  const next = structuredClone(run);
  next.defeatedMarauders = nextSelected;
  return { ok: true, run: next };
}

export function resetDefeatedMarauders(run: CampaignRun): MarauderResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (run.scenarios.scenario1?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  const next = structuredClone(run);
  next.defeatedMarauders = [];
  next.marauderScenario2 = null;
  return { ok: true, run: next };
}

export function drawScenario2Marauder(
  run: CampaignRun,
  random: () => number = Math.random,
): DrawResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (run.scenarios.scenario2?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  if (readMarauderScenario2(run) !== null) return { ok: false, error: 'ALREADY_DRAWN' };

  const defeated = readDefeatedMarauders(run);
  if (defeated.length !== 3 || new Set(defeated).size !== 3) {
    return { ok: false, error: 'MARAUDERS_INCOMPLETE' };
  }

  const pool = MARAUDER_KEYS.filter((marauder) => !defeated.includes(marauder));
  if (pool.length === 0) return { ok: false, error: 'NO_MARAUDERS_AVAILABLE' };
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  const marauder = pool[index];

  const next = structuredClone(run);
  next.marauderScenario2 = marauder;
  return {
    ok: true,
    run: next,
    marauder,
    label: marauderSpanishName(marauder) ?? marauder,
  };
}
