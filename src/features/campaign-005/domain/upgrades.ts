import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { findRole } from './roles';
import type { RoleCard } from './roles';
import { readScenarioDefeats, readRoleUpgradesForScenario } from './run-fields';
import type { ScenarioDefeatTrack } from './run-fields';

export type UpgradeError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_PLAYER'
  | 'NO_ROLE'
  | 'UNKNOWN_CARD'
  | 'UPGRADES_LOCKED'
  | 'SCENARIO_NOT_EDITABLE'
  | 'ALL_UPGRADES_USED';

export type UpgradeResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: UpgradeError };

export type RandomUpgradeResult =
  | { ok: true; run: CampaignRun; card: number }
  | { ok: false; error: UpgradeError };

const PREVIOUS_DEFEAT: Readonly<Record<number, keyof ScenarioDefeatTrack>> = {
  2: 'scaredPoliceDefeated',
  3: 'enemyOfMyEnemyDefeated',
  4: 'locatePrisonersDefeated',
  5: 'surpriseAttackDefeated',
};

/** Scenario 1 is unconditional; later scenarios need the previous defeat flag. */
export function isUpgradeUnlocked(run: CampaignRun, scenarioNumber: number): boolean {
  if (scenarioNumber === 1) return true;
  const field = PREVIOUS_DEFEAT[scenarioNumber];
  if (field === undefined) return false;
  return readScenarioDefeats(run)[field];
}

export function isUpgradeScenarioEditable(run: CampaignRun, scenarioNumber: number): boolean {
  if (run.status !== 'IN_PROGRESS') return false;
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  return status === 'CURRENT' || status === 'SUCCESSFUL';
}

export function availableUpgradeCards(
  run: CampaignRun,
  playerNumber: number,
  scenarioNumber: number,
): RoleCard[] {
  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player?.role === undefined) return [];
  const role = findRole(player.role);
  if (role === undefined) return [];
  const used = readRoleUpgradesForScenario(player, scenarioNumber);
  return role.cards.filter((card) => !used.includes(card.cardNumber));
}

function guardUpgrade(
  run: CampaignRun,
  playerNumber: number,
  scenarioNumber: number,
  cardNumber: number,
): { player: NonNullable<CampaignRun['players'][number]>; card: RoleCard } | UpgradeError {
  if (run.status !== 'IN_PROGRESS') return 'RUN_NOT_IN_PROGRESS';
  if (!isUpgradeUnlocked(run, scenarioNumber)) return 'UPGRADES_LOCKED';
  if (!isUpgradeScenarioEditable(run, scenarioNumber)) return 'SCENARIO_NOT_EDITABLE';

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return 'UNKNOWN_PLAYER';
  if (player.role === undefined) return 'NO_ROLE';
  const role = findRole(player.role);
  if (role === undefined) return 'NO_ROLE';
  const card = role.cards.find((candidate) => candidate.cardNumber === cardNumber);
  if (card === undefined) return 'UNKNOWN_CARD';
  return { player, card };
}

export function toggleUpgrade(
  run: CampaignRun,
  playerNumber: number,
  scenarioNumber: number,
  cardNumber: number,
): UpgradeResult {
  const guarded = guardUpgrade(run, playerNumber, scenarioNumber, cardNumber);
  if (typeof guarded === 'string') return { ok: false, error: guarded };

  const used = readRoleUpgradesForScenario(guarded.player, scenarioNumber);
  const nextUsed = used.includes(cardNumber)
    ? used.filter((card) => card !== cardNumber)
    : [...used, cardNumber];

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };
  target.roleUpgradesUsed = { ...(target.roleUpgradesUsed ?? {}), [scenarioNumber]: nextUsed };
  return { ok: true, run: next };
}

export function randomUpgrade(
  run: CampaignRun,
  playerNumber: number,
  scenarioNumber: number,
  random: () => number = Math.random,
): RandomUpgradeResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!isUpgradeUnlocked(run, scenarioNumber)) return { ok: false, error: 'UPGRADES_LOCKED' };
  if (!isUpgradeScenarioEditable(run, scenarioNumber)) {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };
  if (player.role === undefined) return { ok: false, error: 'NO_ROLE' };

  const available = availableUpgradeCards(run, playerNumber, scenarioNumber);
  if (available.length === 0) return { ok: false, error: 'ALL_UPGRADES_USED' };

  const index = Math.min(available.length - 1, Math.floor(random() * available.length));
  const card = available[index];
  const result = toggleUpgrade(run, playerNumber, scenarioNumber, card.cardNumber);
  return result.ok ? { ok: true, run: result.run, card: card.cardNumber } : result;
}
