import { CAMPAIGN_010_SCENARIO_KEYS, VILLAIN_KEYS } from './catalogs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VILLAINS = new Set(VILLAIN_KEYS);
const SCENARIO_KEYS = new Set(CAMPAIGN_010_SCENARIO_KEYS);
const ATTEMPTS = new Set(['NONE', 'ATTEMPT_1', 'ATTEMPT_2', 'FAILED']);

function validRemovedCards(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const seen = new Set<string>();
  for (const card of value) {
    if (!isRecord(card)) return false;
    if (card.type !== 'ALLY' && card.type !== 'SUPPORT') return false;
    if (typeof card.name !== 'string') return false;
    const name = card.name.trim();
    if (name === '' || name.length > 100 || card.name !== name) return false;
    const key = `${card.type}:${name}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export function isValidCampaign010Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '010') return true;

  if (value.villainMode !== undefined && value.villainMode !== 'ORDER' && value.villainMode !== 'RANDOM') {
    return false;
  }

  if (value.players !== undefined) {
    if (!Array.isArray(value.players)) return false;
    for (const player of value.players) {
      if (!isRecord(player)) return false;
      if (player.heroeRec !== undefined) {
        if (
          typeof player.heroeRec !== 'number' ||
          !Number.isInteger(player.heroeRec) ||
          player.heroeRec < 1
        ) {
          return false;
        }
      }
    }
  }

  const scenarios = value.scenarios;
  if (scenarios !== undefined) {
    if (!isRecord(scenarios)) return false;
    const scenarioKeys = Object.keys(scenarios);
    if (scenarioKeys.length !== CAMPAIGN_010_SCENARIO_KEYS.length) return false;
    if (scenarioKeys.some((key) => !SCENARIO_KEYS.has(key))) return false;
    const villains = new Set<string>();
    for (const key of CAMPAIGN_010_SCENARIO_KEYS) {
      const entry = scenarios[key];
      if (!isRecord(entry)) return false;
      if (entry.isCompleted !== undefined && typeof entry.isCompleted !== 'boolean') return false;
      if (entry.attemptState !== undefined && !ATTEMPTS.has(entry.attemptState as string)) return false;
      const villain = entry.assignedVillain;
      if (villain !== undefined && villain !== null) {
        if (typeof villain !== 'string' || !VILLAINS.has(villain as never)) return false;
        if (villains.has(villain)) return false;
        villains.add(villain);
      }
      if (entry.isCompleted === true && (villain === null || villain === undefined)) return false;
      if (entry.isCompleted === true && entry.attemptState === 'FAILED') return false;
    }
  }

  if (value.kingpin !== undefined) {
    if (!isRecord(value.kingpin)) return false;
    if (value.kingpin.isDefeated !== undefined && typeof value.kingpin.isDefeated !== 'boolean') return false;
  }
  if (!validRemovedCards(value.removedCards)) return false;
  for (const field of ['trustEstablished', 'maryDefeated'] as const) {
    if (value[field] !== undefined && typeof value[field] !== 'boolean') return false;
  }
  return true;
}
