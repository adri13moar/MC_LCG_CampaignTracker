/**
 * Pure Expert-obligation rules. HP restoration happens here, before a scenario
 * result can capture ending HP (developer decision D-26).
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_001_SCENARIO_KEYS } from './scenarios';
import { OBLIGATIONS, type CatalogOption } from '../data/catalogs';
import { OBLIGATION_KEYS, type RedSkullObligation } from './run-fields';

export type PrintedHpLookup = (heroeId: string) => { heroePrintedHp: number } | undefined;

export type ObligationFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_OBLIGATION'
  | 'DUPLICATE'
  | 'LIMIT_REACHED';

export type ObligationResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; reason: ObligationFailureReason };

export interface ObligationOption extends CatalogOption<RedSkullObligation> {
  assigned: boolean;
}

export type HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'SCENARIO1_NOT_COMPLETE'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'LIMIT_REACHED'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED';

export type RandomObligationResult =
  | { ok: true; run: CampaignRun; obligation: RedSkullObligation }
  | { ok: false; reason: HealFailureReason };

const LIMIT_MESSAGE = 'Todas las obligaciones han sido añadidas al mazo del jugador';

function activeScenarioIndex(run: CampaignRun): number {
  return CAMPAIGN_001_SCENARIO_KEYS.findIndex((key) => run.scenarios[key]?.status === 'CURRENT');
}

function findPlayer(run: CampaignRun, playerNumber: number): PlayerData | undefined {
  return run.players.find((player) => player.playerNumber === playerNumber);
}

function numericPrintedHp(lookup: PrintedHpLookup, heroeId: string): number | undefined {
  const printed = lookup(heroeId)?.heroePrintedHp;
  return typeof printed === 'number' && Number.isFinite(printed) ? printed : undefined;
}

function remainingObligations(held: readonly RedSkullObligation[]): readonly CatalogOption<RedSkullObligation>[] {
  return OBLIGATIONS.filter((option) => !held.includes(option.key));
}

export function availableObligations(run: CampaignRun, playerNumber: number): readonly ObligationOption[] {
  if (run.campaignDifficulty !== 'EXPERT') return [];
  const held = findPlayer(run, playerNumber)?.obligations ?? [];
  return OBLIGATIONS.map((option) => ({ ...option, assigned: held.includes(option.key) }));
}

export function canAddObligation(run: CampaignRun, playerNumber: number): boolean {
  if (run.campaignDifficulty !== 'EXPERT') return false;
  if (activeScenarioIndex(run) < 1) return false;
  const player = findPlayer(run, playerNumber);
  return player !== undefined && (player.obligations?.length ?? 0) < 4;
}

export function obligationLimitMessage(run: CampaignRun, playerNumber: number): string | undefined {
  const player = findPlayer(run, playerNumber);
  return player && (player.obligations?.length ?? 0) >= 4 ? LIMIT_MESSAGE : undefined;
}

export function addObligation(
  run: CampaignRun,
  playerNumber: number,
  obligation: RedSkullObligation,
  lookup: PrintedHpLookup,
): ObligationResult {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (activeScenarioIndex(run) < 1) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  const player = findPlayer(run, playerNumber);
  if (!player) return { ok: false, reason: 'UNKNOWN_PLAYER' };
  if (!OBLIGATION_KEYS.includes(obligation)) return { ok: false, reason: 'UNKNOWN_OBLIGATION' };

  const held = player.obligations ?? [];
  if (held.length >= 4) return { ok: false, reason: 'LIMIT_REACHED' };
  if (held.includes(obligation)) return { ok: false, reason: 'DUPLICATE' };

  const cloned = structuredClone(run);
  const target = cloned.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!target) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  target.obligations = [...held, obligation];
  const printed = lookup(target.heroeId)?.heroePrintedHp;
  if (printed !== undefined && target.currentHp !== null && target.currentHp < printed) {
    target.currentHp = printed;
  }

  return { ok: true, run: cloned };
}

type HealEligibility =
  | {
      ok: true;
      player: PlayerData;
      printed: number;
      held: readonly RedSkullObligation[];
      remaining: readonly CatalogOption<RedSkullObligation>[];
    }
  | { ok: false; reason: HealFailureReason };

function checkHealEligibility(
  run: CampaignRun,
  playerNumber: number,
  lookup: PrintedHpLookup,
): HealEligibility {
  if (run.campaignDifficulty !== 'EXPERT') return { ok: false, reason: 'NORMAL_DIFFICULTY' };
  if (run.status !== 'IN_PROGRESS') return { ok: false, reason: 'RUN_NOT_EDITABLE' };
  if (run.scenarios.scenario1?.status !== 'SUCCESSFUL') return { ok: false, reason: 'SCENARIO1_NOT_COMPLETE' };
  if (activeScenarioIndex(run) < 1) return { ok: false, reason: 'SCENARIO_NOT_ACTIVE' };

  const player = findPlayer(run, playerNumber);
  if (!player) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  const held = player.obligations ?? [];
  const remaining = remainingObligations(held);
  if (held.length >= 4 || remaining.length === 0) return { ok: false, reason: 'LIMIT_REACHED' };

  const printed = numericPrintedHp(lookup, player.heroeId);
  if (printed === undefined) return { ok: false, reason: 'UNKNOWN_HERO' };

  if (typeof player.currentHp !== 'number' || player.currentHp >= printed) {
    return { ok: false, reason: 'HP_NOT_DAMAGED' };
  }

  return { ok: true, player, printed, held, remaining };
}

export function canHeal(run: CampaignRun, playerNumber: number, lookup: PrintedHpLookup): boolean {
  return checkHealEligibility(run, playerNumber, lookup).ok;
}

export function addRandomObligation(
  run: CampaignRun,
  playerNumber: number,
  lookup: PrintedHpLookup,
  random: () => number,
): RandomObligationResult {
  const eligibility = checkHealEligibility(run, playerNumber, lookup);
  if (!eligibility.ok) return eligibility;

  const index = Math.min(
    eligibility.remaining.length - 1,
    Math.max(0, Math.floor(random() * eligibility.remaining.length)),
  );
  const selected = eligibility.remaining[index];
  if (!selected) return { ok: false, reason: 'LIMIT_REACHED' };

  const cloned = structuredClone(run);
  const target = cloned.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (!target) return { ok: false, reason: 'UNKNOWN_PLAYER' };

  target.obligations = [...eligibility.held, selected.key];
  target.currentHp = eligibility.printed;

  return { ok: true, run: cloned, obligation: selected.key };
}
