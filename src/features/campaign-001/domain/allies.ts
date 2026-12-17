/**
 * Pure rescued-ally rules for Scenario 3. Editing is limited to the CURRENT
 * scenario and ally uniqueness is enforced across the whole player group.
 */
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { RESCUED_ALLY_KEYS, type RedSkullRescuedAlly } from './run-fields';

export type AllyFailureReason =
  | 'SCENARIO_NOT_CURRENT'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_ALLY'
  | 'LIMIT_REACHED'
  | 'ALREADY_RESCUED'
  | 'ALLY_HELD_BY_OTHER'
  | 'NOT_RESCUED';

export type AllyResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; reason: AllyFailureReason; holder?: number };

export function canEditAllies(run: CampaignRun): boolean {
  return run.status === 'IN_PROGRESS' && run.scenarios.scenario3?.status === 'CURRENT';
}

function findHolder(run: CampaignRun, ally: RedSkullRescuedAlly, exceptPlayerNumber: number): number | undefined {
  return run.players.find(
    (player) => player.playerNumber !== exceptPlayerNumber && player.rescuedAlly?.includes(ally),
  )?.playerNumber;
}

export function addRescuedAlly(run: CampaignRun, playerNumber: number, ally: RedSkullRescuedAlly): AllyResult {
  if (!canEditAllies(run)) return { ok: false, reason: 'SCENARIO_NOT_CURRENT' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!player) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  if (!RESCUED_ALLY_KEYS.includes(ally)) return { ok: false, reason: 'UNKNOWN_ALLY' };

  const held = player.rescuedAlly ?? [];
  if (held.length >= 4) return { ok: false, reason: 'LIMIT_REACHED' };
  if (held.includes(ally)) return { ok: false, reason: 'ALREADY_RESCUED' };

  const holder = findHolder(run, ally, playerNumber);
  if (holder !== undefined) return { ok: false, reason: 'ALLY_HELD_BY_OTHER', holder };

  const cloned = structuredClone(run);
  const target = cloned.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!target) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  target.rescuedAlly = [...held, ally];

  return { ok: true, run: cloned };
}

export function removeRescuedAlly(run: CampaignRun, playerNumber: number, ally: RedSkullRescuedAlly): AllyResult {
  if (!canEditAllies(run)) return { ok: false, reason: 'SCENARIO_NOT_CURRENT' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!player) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  if (!player.rescuedAlly?.includes(ally)) return { ok: false, reason: 'NOT_RESCUED' };

  const cloned = structuredClone(run);
  const target = cloned.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!target) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  target.rescuedAlly = (target.rescuedAlly ?? []).filter((candidate) => candidate !== ally);

  return { ok: true, run: cloned };
}

export function rescuedAlliesCountMismatch(run: CampaignRun): boolean {
  const recorded = run.scenarios.scenario3?.rescuedAlliesCount;
  const total = run.players.reduce((sum, player) => sum + (player.rescuedAlly?.length ?? 0), 0);
  return Number(recorded ?? 0) !== total;
}
