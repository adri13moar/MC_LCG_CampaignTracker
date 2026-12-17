/**
 * Additive campaign-001 run fields. The keys and shapes are transcribed from
 * `.sources/data/campaigns/001-the-rise-of-red-skull/` and the campaign data spec.
 * All fields are optional so runs created before this feature stay valid.
 */

export const TECH_UPGRADE_KEYS = [
  'LASER_CANNON',
  'EMERGENCY_TELEPORTER',
  'TACTICAL_SCANNER',
  'ADRENAL_STIMS',
] as const;
export type RedSkullTechUpgrade = (typeof TECH_UPGRADE_KEYS)[number];

export const BASIC_UPGRADE_KEYS = ['RECOVERY', 'DEFENSE', 'ATTACK', 'THWART'] as const;
export type RedSkullBasicUpgradeType = (typeof BASIC_UPGRADE_KEYS)[number];
export type RedSkullBasicUpgradeTier = 'BASIC' | 'IMPROVED';

export interface RedSkullBasicUpgrade {
  type: RedSkullBasicUpgradeType;
  tier: RedSkullBasicUpgradeTier;
}

export const OBLIGATION_KEYS = [
  'ZOLA_ALGORITHM',
  'MEDICAL_EMERGENCY',
  'MARTIAL_LAW',
  'ANTI_HERO_PROPAGANDA',
] as const;
export type RedSkullObligation = (typeof OBLIGATION_KEYS)[number];

export const RESCUED_ALLY_KEYS = ['SHANG_CHI', 'WHITE_TIGER', 'MOON_KNIGHT', 'ELEKTRA'] as const;
export type RedSkullRescuedAlly = (typeof RESCUED_ALLY_KEYS)[number];

export const EXPERIMENTAL_WEAPON_KEYS = [
  'LASER_RIFLE',
  'ENERGY_SHIELD',
  'POWER_GAUNTLETS',
  'EXO_SUIT',
] as const;
export type RedSkullExperimentalWeapon = (typeof EXPERIMENTAL_WEAPON_KEYS)[number];

export type DraftResolution =
  | { status: 'UNRESOLVED' }
  | { status: 'SELECTED'; value: string }
  | { status: 'SKIPPED' };

export interface UpgradeDraftState {
  kind: 'TECH' | 'BASIC';
  turnOrder: number[];
  resolutions: Record<number, DraftResolution>;
  finalized: boolean;
}

export interface Campaign001PlayerFields {
  obligations?: RedSkullObligation[];
  techUpgrade?: RedSkullTechUpgrade;
  basicUpgrade?: RedSkullBasicUpgrade;
  rescuedAlly?: RedSkullRescuedAlly[];
}

export interface Campaign001RunFields {
  drafts?: {
    techUpgrade?: UpgradeDraftState;
    basicUpgrade?: UpgradeDraftState;
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf(values: readonly string[], value: unknown): boolean {
  return typeof value === 'string' && values.includes(value);
}

function isValidKeyArray(values: readonly string[], value: unknown, max: number): boolean {
  return (
    Array.isArray(value) &&
    value.length <= max &&
    value.every((entry) => isOneOf(values, entry)) &&
    new Set(value).size === value.length
  );
}

function isValidRemovedAllyArray(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length <= 4 &&
    value.every((entry) => typeof entry === 'string' && entry.trim().length > 0) &&
    new Set(value).size === value.length
  );
}

function isValidPlayerNumbers(value: unknown, playerCount: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((entry) => Number.isInteger(entry) && (entry as number) >= 1 && (entry as number) <= (playerCount as number)) &&
    new Set(value).size === value.length
  );
}

function isValidResolution(value: unknown, keys: readonly string[]): boolean {
  if (!isRecord(value)) return false;
  if (value.status === 'UNRESOLVED' || value.status === 'SKIPPED') return true;
  return value.status === 'SELECTED' && isOneOf(keys, value.value);
}

function isValidDraft(value: unknown, kind: 'TECH' | 'BASIC', playerCount: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.kind !== kind || typeof value.finalized !== 'boolean') return false;
  if (!isValidPlayerNumbers(value.turnOrder, playerCount)) return false;
  if (!isRecord(value.resolutions)) return false;

  const turnOrder = value.turnOrder as number[];
  return Object.entries(value.resolutions).every(([key, resolution]) => {
    const playerNumber = Number(key);
    return (
      Number.isInteger(playerNumber) &&
      turnOrder.includes(playerNumber) &&
      isValidResolution(resolution, kind === 'TECH' ? TECH_UPGRADE_KEYS : BASIC_UPGRADE_KEYS)
    );
  });
}

function isValidPlayer(value: unknown): boolean {
  if (!isRecord(value)) return false;

  return (
    (value.obligations === undefined || isValidKeyArray(OBLIGATION_KEYS, value.obligations, 4)) &&
    (value.techUpgrade === undefined || isOneOf(TECH_UPGRADE_KEYS, value.techUpgrade)) &&
    (value.rescuedAlly === undefined || isValidKeyArray(RESCUED_ALLY_KEYS, value.rescuedAlly, 4)) &&
    (value.basicUpgrade === undefined ||
      (isRecord(value.basicUpgrade) &&
        isOneOf(BASIC_UPGRADE_KEYS, value.basicUpgrade.type) &&
        (value.basicUpgrade.tier === 'BASIC' || value.basicUpgrade.tier === 'IMPROVED')))
  );
}

function isValidScenario(value: unknown, playerCount: unknown): boolean {
  if (!isRecord(value)) return false;

  return (
    (value.experimentalWeaponsAdded === undefined ||
      isValidKeyArray(EXPERIMENTAL_WEAPON_KEYS, value.experimentalWeaponsAdded, 4)) &&
    (value.delayCountersOnMainScheme === undefined ||
      (Number.isInteger(value.delayCountersOnMainScheme) && (value.delayCountersOnMainScheme as number) >= 0)) &&
    (value.rescuedAlliesCount === undefined ||
      (Number.isInteger(value.rescuedAlliesCount) && (value.rescuedAlliesCount as number) >= 0)) &&
    (value.hydraPrisonDefeated === undefined || typeof value.hydraPrisonDefeated === 'boolean') &&
    (value.playersEndedInHeroMode === undefined || isValidPlayerNumbers(value.playersEndedInHeroMode, playerCount)) &&
    (value.playersEngagedWithEnemy === undefined || isValidPlayerNumbers(value.playersEngagedWithEnemy, playerCount)) &&
    (value.alliesRemovedFromCampaign === undefined ||
      isValidRemovedAllyArray(value.alliesRemovedFromCampaign))
  );
}

export function isValidAdditiveRunFields(value: unknown, playerCount: unknown): boolean {
  if (!isRecord(value)) return false;

  const players = value.players;
  if (!Array.isArray(players) || !players.every(isValidPlayer)) return false;

  const scenarios = value.scenarios;
  if (!isRecord(scenarios) || !Object.values(scenarios).every((entry) => isValidScenario(entry, playerCount))) {
    return false;
  }

  if (value.drafts === undefined) return true;
  if (!isRecord(value.drafts)) return false;

  const drafts = value.drafts;
  return (
    (drafts.techUpgrade === undefined || isValidDraft(drafts.techUpgrade, 'TECH', playerCount)) &&
    (drafts.basicUpgrade === undefined || isValidDraft(drafts.basicUpgrade, 'BASIC', playerCount))
  );
}
