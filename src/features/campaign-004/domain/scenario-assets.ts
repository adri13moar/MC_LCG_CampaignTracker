import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { SINISTER_ASSAULT_VILLAINS } from '../data/catalogs';
import type { Campaign004CatalogCard } from '../data/catalogs';
import { capReputationTrack, deriveReputationTrack } from './reputation';
import type { Campaign004MutationError, Campaign004MutationResult } from './reputation';

function scenarioEditError(run: CampaignRun, scenarioKey: string): Campaign004MutationError | undefined {
  if (run.status !== 'IN_PROGRESS') return 'RUN_NOT_IN_PROGRESS';
  return run.scenarios[scenarioKey]?.status === 'CURRENT' ? undefined : 'SCENARIO_NOT_CURRENT';
}

export function setWakingNightmareCount(
  run: CampaignRun,
  value: number,
): Campaign004MutationResult {
  const error = scenarioEditError(run, 'scenario3');
  if (error !== undefined) return { ok: false, error };
  if (!Number.isInteger(value) || value < 0) return { ok: false, error: 'INVALID_NIGHTMARE_COUNT' };

  const cloned = structuredClone(run);
  cloned.scenarios.scenario3.wakingNightmareCount = value;
  return { ok: true, run: cloned };
}

export function lightAtTheEndThreat(run: CampaignRun): number | undefined {
  if (run.scenarios.scenario3?.status !== 'SUCCESSFUL') return undefined;
  if (run.scenarios.scenario4?.status !== 'CURRENT') return undefined;
  const count = run.scenarios.scenario3.wakingNightmareCount;
  return typeof count === 'number' ? count : 0;
}

export function addLastOnesStandingVillain(
  run: CampaignRun,
  villainName: string,
  catalog: readonly Campaign004CatalogCard[] = SINISTER_ASSAULT_VILLAINS,
): Campaign004MutationResult {
  const error = scenarioEditError(run, 'scenario4');
  if (error !== undefined) return { ok: false, error };
  if (!catalog.some((villain) => villain.spanishName === villainName)) {
    return { ok: false, error: 'UNKNOWN_VILLAIN' };
  }

  const selected = run.scenarios.scenario4.lastOnesStanding;
  const villains = Array.isArray(selected) ? selected : [];
  if (villains.includes(villainName)) return { ok: false, error: 'VILLAIN_ALREADY_SELECTED' };
  if (villains.length >= 6) return { ok: false, error: 'VILLAIN_LIMIT_REACHED' };

  const cloned = structuredClone(run);
  cloned.scenarios.scenario4.lastOnesStanding = [...villains, villainName];
  return { ok: true, run: cloned };
}

export function removeLastOnesStandingVillain(
  run: CampaignRun,
  villainName: string,
): Campaign004MutationResult {
  const error = scenarioEditError(run, 'scenario4');
  if (error !== undefined) return { ok: false, error };
  const selected = run.scenarios.scenario4.lastOnesStanding;
  const villains = Array.isArray(selected) ? selected : [];

  const cloned = structuredClone(run);
  cloned.scenarios.scenario4.lastOnesStanding = villains.filter((name) => name !== villainName);
  return { ok: true, run: cloned };
}

export function inheritedLastOnesStanding(run: CampaignRun): readonly string[] {
  if (!['CURRENT', 'SUCCESSFUL'].includes(run.scenarios.scenario5?.status ?? '')) return [];
  const selected = run.scenarios.scenario4?.lastOnesStanding;
  return Array.isArray(selected) ? selected : [];
}

export function finalReputationScoreProposal(run: CampaignRun): number | undefined {
  const stored = run.scenarios.scenario5?.finalReputationScore;
  if (typeof stored === 'number') return stored;
  return run.scenarios.scenario5?.status === 'CURRENT'
    ? capReputationTrack(deriveReputationTrack(run))
    : undefined;
}

export function storeFinalReputationScoreProposal(run: CampaignRun): CampaignRun {
  if (run.scenarios.scenario5?.status !== 'CURRENT') return run;
  if (typeof run.scenarios.scenario5.finalReputationScore === 'number') return run;

  const cloned = structuredClone(run);
  cloned.scenarios.scenario5.finalReputationScore = capReputationTrack(deriveReputationTrack(run));
  return cloned;
}

export function setFinalReputationScore(
  run: CampaignRun,
  value: number | null,
): Campaign004MutationResult {
  const error = scenarioEditError(run, 'scenario5');
  if (error !== undefined) return { ok: false, error };

  const cloned = structuredClone(run);
  if (value === null) {
    delete cloned.scenarios.scenario5.finalReputationScore;
    return { ok: true, run: cloned };
  }
  if (!Number.isInteger(value)) return { ok: false, error: 'INVALID_FINAL_SCORE' };

  cloned.scenarios.scenario5.finalReputationScore = Math.min(25, Math.max(0, value));
  return { ok: true, run: cloned };
}

export type Campaign004PlayerAssetField = 'advantageAspectCard' | 'planningAheadCard';

export function setPlayerAssetCard(
  run: CampaignRun,
  playerNumber: number,
  field: Campaign004PlayerAssetField,
  value: string,
): Campaign004MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const requiredTrack = field === 'advantageAspectCard' ? 9 : 17;
  if (deriveReputationTrack(run) < requiredTrack) return { ok: false, error: 'ASSET_LOCKED' };
  const playerIndex = run.players.findIndex((player) => player.playerNumber === playerNumber);
  if (playerIndex < 0) return { ok: false, error: 'UNKNOWN_PLAYER' };
  if (value.length > 50) return { ok: false, error: 'ASSET_TOO_LONG' };

  const cloned = structuredClone(run);
  if (value.trim() === '') {
    delete cloned.players[playerIndex][field];
  } else {
    cloned.players[playerIndex][field] = value;
  }
  return { ok: true, run: cloned };
}
