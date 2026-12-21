import {
  COMMUNITY_SERVICE_CARDS,
  OSBORN_TECH_ATTACHMENTS,
  SHIELD_TECH_CARDS,
  SINISTER_ASSAULT_VILLAINS,
} from '../data/catalogs';

const CONDITION_KEYS = [
  'noMinionsInPlay',
  'noSideSchemesInPlay',
  'noMainSchemeThreat',
  'under18AccelerationTokens',
  'noHeroDefeated',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isOptionalText(value: unknown, maximum: number): boolean {
  return value === undefined || (typeof value === 'string' && value.length <= maximum);
}

function hasValidCalculator(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  if (value.victoryPoints !== undefined && !isNonNegativeInteger(value.victoryPoints)) return false;
  return CONDITION_KEYS.every(
    (key) => value[key] === undefined || typeof value[key] === 'boolean',
  );
}

function hasValidHealedPlayers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  if (!value.every((entry) => Number.isInteger(entry) && entry >= 1 && entry <= 4)) {
    return false;
  }
  return new Set(value).size === value.length;
}

function hasValidScenarioAssets(key: string, scenario: Record<string, unknown>): boolean {
  if (!hasValidCalculator(scenario.reputationCalculator)) return false;
  if (!hasValidHealedPlayers(scenario.healedPlayers)) return false;
  if (key === 'scenario3' && scenario.wakingNightmareCount !== undefined) {
    if (!isNonNegativeInteger(scenario.wakingNightmareCount)) return false;
  }
  if (key === 'scenario4' && scenario.lastOnesStanding !== undefined) {
    const villains = scenario.lastOnesStanding;
    if (!Array.isArray(villains) || villains.length > 6) return false;
    if (new Set(villains).size !== villains.length) return false;
    if (!villains.every((name) => SINISTER_ASSAULT_VILLAINS.some((card) => card.spanishName === name))) {
      return false;
    }
  }
  if (key === 'scenario5' && scenario.finalReputationScore !== undefined) {
    const score = scenario.finalReputationScore;
    if (!isNonNegativeInteger(score) || score > 25) return false;
  }
  return true;
}

export function isValidCampaign004Fields(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.campaignId !== '004') return true;
  if (value.reputationTrackValue !== undefined) return false;
  if (!Array.isArray(value.players) || !isRecord(value.scenarios)) return false;

  const shieldCards = new Set<string>();
  for (const player of value.players) {
    if (!isRecord(player)) return false;
    if (!isOptionalText(player.advantageAspectCard, 50)) return false;
    if (!isOptionalText(player.planningAheadCard, 50)) return false;
    if (player.shieldTech !== undefined) {
      if (!isRecord(player.shieldTech)) return false;
      if (typeof player.shieldTech.isUpgraded !== 'boolean') return false;
      const cardId = player.shieldTech.cardId;
      if (!SHIELD_TECH_CARDS.some((card) => card.setNumber === cardId)) return false;
      if (shieldCards.has(cardId as string)) return false;
      shieldCards.add(cardId as string);
    }
  }

  if (value.osbornTechAdded !== undefined) {
    if (!Array.isArray(value.osbornTechAdded) || value.osbornTechAdded.length > 3) return false;
    if (new Set(value.osbornTechAdded).size !== value.osbornTechAdded.length) return false;
    if (!value.osbornTechAdded.every((cardId) => OSBORN_TECH_ATTACHMENTS.some((card) => card.setNumber === cardId))) {
      return false;
    }
  }

  const communityCards = new Set<string>();
  for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
    const scenario = value.scenarios[key];
    if (scenario === undefined) continue;
    if (!isRecord(scenario) || !hasValidScenarioAssets(key, scenario)) return false;
    if (scenario.status === 'FAILED') return false;
    if (scenario.communityServiceCard !== undefined) {
      const cardId = scenario.communityServiceCard;
      if (!COMMUNITY_SERVICE_CARDS.some((card) => card.setNumber === cardId)) return false;
      if (communityCards.has(cardId as string)) return false;
      communityCards.add(cardId as string);
    }
  }

  const scenario5 = value.scenarios.scenario5;
  return scenario5 === undefined || (isRecord(scenario5) && hasValidScenarioAssets('scenario5', scenario5));
}
