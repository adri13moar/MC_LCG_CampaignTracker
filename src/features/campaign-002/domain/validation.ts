import { MARKET_CARDS, VICTORY_ARTIFACT_SET_NUMBERS } from '../data/catalogs';
import { CAMPAIGN_002_SCENARIO_KEYS } from './scenarios';


function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isEvasionCounters(value: unknown): boolean {
  return value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3);
}

function isPlayerNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;
}

function hasValidScenarioFields(scenario: Record<string, unknown>): boolean {
  if (scenario.earnedUnits !== undefined && !isNonNegativeInteger(scenario.earnedUnits)) {
    return false;
  }
  if (scenario.headhunterDefeated !== undefined && typeof scenario.headhunterDefeated !== 'boolean') {
    return false;
  }
  if (scenario.evasionCounters !== undefined && !isEvasionCounters(scenario.evasionCounters)) {
    return false;
  }
  if (scenario.eliminatedPlayers !== undefined) {
    const eliminated = scenario.eliminatedPlayers;
    if (!Array.isArray(eliminated) || !eliminated.every(isPlayerNumber)) return false;
    if (new Set(eliminated).size !== eliminated.length) return false;
  }
  if (scenario.healedPlayers !== undefined) {
    const healed = scenario.healedPlayers;
    if (!Array.isArray(healed) || !healed.every(isPlayerNumber)) return false;
    if (new Set(healed).size !== healed.length) return false;
  }
  return true;
}

function hasValidMarketCards(players: unknown): boolean {
  if (players === undefined) return true;
  if (!Array.isArray(players)) return false;

  const purchasedCardIds = new Set<string>();
  for (const player of players) {
    if (!isRecord(player)) return false;
    if (player.purchasedMarketCards === undefined) continue;

    const purchased = player.purchasedMarketCards;
    if (!Array.isArray(purchased)) return false;

    for (const card of purchased) {
      if (!isRecord(card) || typeof card.cardId !== 'string') return false;
      const cardId = card.cardId;
      if (!MARKET_CARDS.some((entry) => entry.cardId === cardId)) return false;
      if (purchasedCardIds.has(cardId)) return false;
      purchasedCardIds.add(cardId);
    }
  }
  return true;
}

function hasValidScenarios(scenarios: unknown): boolean {
  if (scenarios === undefined) return true;
  if (!isRecord(scenarios)) return false;

  return CAMPAIGN_002_SCENARIO_KEYS.every((key) => {
    const scenario = scenarios[key];
    return scenario === undefined || (isRecord(scenario) && hasValidScenarioFields(scenario));
  });
}

/**
 * Validates only the optional campaign 002 fields of an imported run.
 *
 * Runs from other campaigns are left to their own validators. Every campaign 002
 * field is optional, so legacy and freshly created runs remain importable.
 */
export function isValidCampaign002Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '002') return true;

  if (value.cardsInCollection !== undefined) {
    const cards = value.cardsInCollection;
    if (!Array.isArray(cards)) return false;
    if (!cards.every((card) => typeof card === 'string' && card.trim() !== '')) return false;
  }

  if (value.galacticArtifacts !== undefined) {
    const artifacts = value.galacticArtifacts;
    if (!Array.isArray(artifacts)) return false;
    if (new Set(artifacts).size !== artifacts.length) return false;
    if (!artifacts.every((setNumber) => VICTORY_ARTIFACT_SET_NUMBERS.some((eligible) => eligible === setNumber))) {
      return false;
    }
  }

  if (
    value.hasPowerGemControl !== undefined &&
    value.hasPowerGemControl !== null &&
    typeof value.hasPowerGemControl !== 'string'
  ) {
    return false;
  }

  return hasValidMarketCards(value.players) && hasValidScenarios(value.scenarios);
}
