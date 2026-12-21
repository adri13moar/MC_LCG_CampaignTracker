import { CAMPAIGN_007_SCENARIO_KEYS, OVERSEER_KEYS, PROFESSOR_MISSION_KEY, SIDE_MISSION_KEYS } from '../data/catalogs';
import type { OverseerKey } from '../data/catalogs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPlayerNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;
}

function hasValidHealedPlayers(scenarios: unknown): boolean {
  if (scenarios === undefined) return true;
  if (!isRecord(scenarios)) return false;
  for (const key of CAMPAIGN_007_SCENARIO_KEYS) {
    const scenario = scenarios[key];
    if (scenario === undefined) continue;
    if (!isRecord(scenario)) return false;
    if (scenario.healedPlayers === undefined) continue;
    const healed = scenario.healedPlayers;
    if (!Array.isArray(healed) || !healed.every(isPlayerNumber)) return false;
    if (new Set(healed).size !== healed.length) return false;
  }
  return true;
}

const MISSIONS = new Set<string>(SIDE_MISSION_KEYS);
const OVERSEERS = new Set<string>(OVERSEER_KEYS);
const CAMPAIGN_RESULTS = new Set(['WIN', 'LOST']);

/** Validates the campaign 007 additions: mission table, assignments and Overseers. */
export function isValidCampaign007Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '007') return true;

  if (value.campaignResult !== undefined && value.campaignResult !== null) {
    if (typeof value.campaignResult !== 'string' || !CAMPAIGN_RESULTS.has(value.campaignResult)) {
      return false;
    }
  }

  if (!hasValidHealedPlayers(value.scenarios)) return false;

  if (value.sideMissions !== undefined) {
    if (!Array.isArray(value.sideMissions)) return false;
    if (value.sideMissions.length !== SIDE_MISSION_KEYS.length) return false;

    const missions = new Set<string>();
    const assignments = new Set<number>();
    for (const mission of value.sideMissions) {
      if (!isRecord(mission)) return false;
      const key = mission.missionKey;
      if (typeof key !== 'string' || !MISSIONS.has(key) || missions.has(key)) return false;
      missions.add(key);

      if (mission.assignedScenario !== null && mission.assignedScenario !== undefined) {
        const scenario = mission.assignedScenario;
        if (typeof scenario !== 'number' || !Number.isInteger(scenario) || scenario < 1 || scenario > 5) {
          return false;
        }
        if (assignments.has(scenario)) return false;
        assignments.add(scenario);
        if (key === PROFESSOR_MISSION_KEY && scenario !== 5) return false;
        if (key !== PROFESSOR_MISSION_KEY && scenario === 5) return false;
      } else if (key === PROFESSOR_MISSION_KEY) {
        return false;
      }

      if (mission.isDefeated !== undefined && typeof mission.isDefeated !== 'boolean') return false;
      if (mission.isNotDefeated !== undefined && typeof mission.isNotDefeated !== 'boolean') {
        return false;
      }
      if (mission.isDefeated === true && mission.isNotDefeated === true) return false;
    }
  }

  if (value.overseers !== undefined) {
    if (!isRecord(value.overseers)) return false;
    for (const [key, defeated] of Object.entries(value.overseers)) {
      if (!OVERSEERS.has(key as OverseerKey)) return false;
      if (typeof defeated !== 'boolean') return false;
    }
  }

  return true;
}
