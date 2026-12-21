import { CAPTURED_ALLY_KEYS } from './captured-allies';
import { FUTURE_PAST_CARD_KEYS } from './future-past';
import { ROLES, findRole } from './roles';
import { CAMPAIGN_005_DEFEATS, CAMPAIGN_005_VICTORY_DISPLAY } from './run-fields';
import type { Campaign005PlayerFields, JubileeState } from './run-fields';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const ROLE_KEYS = new Set(ROLES.map((role) => role.role));
const ASPECT_KEYS = new Set(ROLES.flatMap((role) => role.aspects));
const FUTURE_PAST_KEYS = new Set(FUTURE_PAST_CARD_KEYS);
const CAPTURED_ALLY_KEY_SET = new Set(CAPTURED_ALLY_KEYS);
const JUBILEE_FIELDS: (keyof JubileeState)[] = [
  'scenario2InPlay',
  'scenario3InPlay',
  'scenario3Removed',
  'scenario4InPlay',
  'scenario4Removed',
];

function hasValidUpgrades(player: Record<string, unknown>, roleKey: string): boolean {
  const role = findRole(roleKey);
  if (role === undefined) return false;
  const upgrades = player.roleUpgradesUsed;
  if (upgrades === undefined) return true;
  if (!isRecord(upgrades)) return false;

  const cardNumbers = new Set(role.cards.map((card) => card.cardNumber));
  for (const [key, value] of Object.entries(upgrades)) {
    const scenarioNumber = Number(key);
    if (!Number.isInteger(scenarioNumber) || scenarioNumber < 1 || scenarioNumber > 5) {
      return false;
    }
    if (!Array.isArray(value) || value.length > 5) return false;
    if (!value.every((card) => Number.isInteger(card) && cardNumbers.has(card))) return false;
    if (new Set(value).size !== value.length) return false;
  }
  return true;
}

function hasValidPlayers(players: unknown): boolean {
  if (players === undefined) return true;
  if (!Array.isArray(players)) return false;

  const roles = new Set<string>();
  for (const player of players) {
    if (!isRecord(player)) return false;

    if (player.role !== undefined) {
      if (typeof player.role !== 'string' || !ROLE_KEYS.has(player.role as never)) return false;
      if (roles.has(player.role)) return false;
      roles.add(player.role);
    }

    if (player.roleAspects !== undefined) {
      if (!Array.isArray(player.roleAspects)) return false;
      if (!player.roleAspects.every((aspect) => typeof aspect === 'string' && ASPECT_KEYS.has(aspect))) {
        return false;
      }
    }

    if (player.roleUpgradesUsed !== undefined) {
      if (typeof player.role !== 'string' || !hasValidUpgrades(player, player.role)) return false;
    }
  }
  return true;
}

function hasValidBooleanFields(value: unknown, fields: readonly string[]): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return fields.every((field) => value[field] === undefined || typeof value[field] === 'boolean');
}

function hasValidFuturePast(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;

  for (const [key, entry] of Object.entries(value)) {
    const scenarioNumber = Number(key);
    // 1-5 is accepted for legacy runs; new records are written for scenarios 1-4 only.
    if (!Number.isInteger(scenarioNumber) || scenarioNumber < 1 || scenarioNumber > 5) return false;

    if (typeof entry === 'string') {
      if (!FUTURE_PAST_KEYS.has(entry as never)) return false;
      continue;
    }
    if (!Array.isArray(entry)) return false;
    if (entry.length === 0) continue;
    if (!entry.every((card) => typeof card === 'string' && FUTURE_PAST_KEYS.has(card as never))) {
      return false;
    }
    if (new Set(entry).size !== entry.length) return false;
  }
  return true;
}

function hasValidCapturedAllies(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;

  const allies = value.scenario2CapturedAllies;
  if (allies !== undefined) {
    if (!Array.isArray(allies)) return false;
    if (!allies.every((ally) => typeof ally === 'string' && CAPTURED_ALLY_KEY_SET.has(ally as never))) {
      return false;
    }
    if (new Set(allies).size !== allies.length) return false;
  }

  const note = value.scenario3RemovedAllies;
  if (note !== undefined && typeof note !== 'string') return false;
  return true;
}

function hasValidHealedPlayers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  if (!value.every((entry) => Number.isInteger(entry) && entry >= 1 && entry <= 4)) {
    return false;
  }
  return new Set(value).size === value.length;
}

function hasValidScenarioHealedPlayers(scenarios: unknown): boolean {
  if (!isRecord(scenarios)) return true;
  return Object.values(scenarios).every(
    (scenario) => !isRecord(scenario) || hasValidHealedPlayers(scenario.healedPlayers),
  );
}

/**
 * Validates only the optional campaign 005 fields of an imported run.
 * Runs from other campaigns are left to their own validators.
 */
export function isValidCampaign005Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '005') return true;

  const playerFields = value.players as Campaign005PlayerFields[] | undefined;
  if (!hasValidPlayers(playerFields)) return false;

  const defeatFields = CAMPAIGN_005_DEFEATS.map((defeat) => defeat.field);
  if (!hasValidBooleanFields(value.scenarioDefeats, defeatFields)) return false;

  if (!hasValidFuturePast(value.futurePastEncounterDeck)) return false;

  const victoryFields = CAMPAIGN_005_VICTORY_DISPLAY.map((flag) => flag.field);
  if (!hasValidBooleanFields(value.futurePastVictoryDisplay, victoryFields)) return false;

  if (!hasValidBooleanFields(value.jubileeState, JUBILEE_FIELDS)) return false;
  if (!hasValidCapturedAllies(value.capturedAllies)) return false;
  if (!hasValidScenarioHealedPlayers(value.scenarios)) return false;

  return true;
}
