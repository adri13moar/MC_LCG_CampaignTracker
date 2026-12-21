import { CAMPAIGN_003_FLAGS } from './flags';
import { CAMPAIGN_003_SCENARIO_KEYS } from './scenarios';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlayerNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;
}

function hasValidHealedPlayers(scenario: Record<string, unknown>): boolean {
  if (scenario.healedPlayers === undefined) return true;
  const healed = scenario.healedPlayers;
  if (!Array.isArray(healed) || !healed.every(isPlayerNumber)) return false;
  return new Set(healed).size === healed.length;
}

/**
 * Validates only the optional campaign 003 fields of an imported run.
 * Runs from other campaigns are left to their own validators.
 */
export function isValidCampaign003Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '003') return true;

  const scenarios = value.scenarios;
  if (scenarios === undefined) return true;
  if (!isRecord(scenarios)) return false;

  for (const key of CAMPAIGN_003_SCENARIO_KEYS) {
    const scenario = scenarios[key];
    if (scenario === undefined) continue;
    if (!isRecord(scenario)) return false;
    if (!hasValidHealedPlayers(scenario)) return false;
  }

  for (const flag of CAMPAIGN_003_FLAGS) {
    const scenario = scenarios[flag.scenario];
    if (scenario === undefined) continue;
    if (!isRecord(scenario)) return false;
    if (scenario[flag.field] !== undefined && typeof scenario[flag.field] !== 'boolean') {
      return false;
    }
  }

  return true;
}
