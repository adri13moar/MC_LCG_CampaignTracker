import { MARAUDER_KEYS, PLAYER_SIDE_SCHEME_KEYS } from './catalogs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const MARAUDERS = new Set(MARAUDER_KEYS);
const SIDE_SCHEMES = new Set(PLAYER_SIDE_SCHEME_KEYS);

function hasValidMarauders(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > 3) return false;
  if (!value.every((marauder) => typeof marauder === 'string' && MARAUDERS.has(marauder as never))) {
    return false;
  }
  return new Set(value).size === value.length;
}

function hasValidSideSchemes(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length !== 6) return false;

  const keys = new Set<string>();
  for (const row of value) {
    if (!isRecord(row)) return false;
    if (typeof row.schemeKey !== 'string' || !SIDE_SCHEMES.has(row.schemeKey as never)) return false;
    if (keys.has(row.schemeKey)) return false;
    keys.add(row.schemeKey);

    const chosen = row.chosenScenario;
    if (chosen !== null && !(Number.isInteger(chosen) && (chosen as number) >= 1 && (chosen as number) <= 5)) {
      return false;
    }
    if (typeof row.isAchieved !== 'boolean' || typeof row.isLocked !== 'boolean') return false;
    if (row.isAchieved && chosen === null) return false;
    if (row.isLocked && chosen === null) return false;
  }
  return keys.size === 6;
}

function isPlayerNumber(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;
}

function hasValidHealedPlayers(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  if (!value.every(isPlayerNumber)) return false;
  return new Set(value).size === value.length;
}

function hasValidScenarioHealedPlayers(scenarios: unknown): boolean {
  if (!isRecord(scenarios)) return true;
  return Object.values(scenarios).every(
    (scenario) => !isRecord(scenario) || hasValidHealedPlayers(scenario.healedPlayers),
  );
}

export function isValidCampaign006Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '006') return true;

  if (!hasValidMarauders(value.defeatedMarauders)) return false;

  const draw = value.marauderScenario2;
  if (
    draw !== undefined &&
    draw !== null &&
    (typeof draw !== 'string' || !MARAUDERS.has(draw as never) ||
      (value.defeatedMarauders as unknown[] | undefined)?.includes(draw))
  ) {
    return false;
  }

  const morlocks = value.savedMorlocks;
  if (
    morlocks !== undefined &&
    morlocks !== null &&
    !(typeof morlocks === 'number' && Number.isInteger(morlocks) && morlocks >= 1 && morlocks <= 4)
  ) {
    return false;
  }

  for (const field of ['hopeSummersDamageScenario3', 'hopeSummersDamageScenario4'] as const) {
    const damage = value[field];
    if (
      damage !== undefined &&
      !(typeof damage === 'number' && Number.isInteger(damage) && damage >= 0 && damage <= 3)
    ) {
      return false;
    }
  }

  if (!hasValidScenarioHealedPlayers(value.scenarios)) return false;

  return hasValidSideSchemes(value.playerSideSchemes);
}
