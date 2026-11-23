/**
 * Static campaign-001 catalogs transcribed from
 * `.sources/data/campaigns/001-the-rise-of-red-skull/`. Source values are never
 * translated at runtime; `setNumber` is the display order.
 */
import type {
  RedSkullBasicUpgradeTier,
  RedSkullBasicUpgradeType,
  RedSkullExperimentalWeapon,
  RedSkullObligation,
  RedSkullRescuedAlly,
  RedSkullTechUpgrade,
} from '../domain/run-fields';

export interface CatalogOption<TKey extends string = string> {
  key: TKey;
  englishName: string;
  spanishName: string;
  setNumber: number;
}

export interface BasicUpgradeOption extends CatalogOption<RedSkullBasicUpgradeType> {
  basicLabel: string;
  upgradedLabel: string;
}

export interface ModularSetOption {
  modularSetId: number;
  englishName: string;
  spanishName: string;
}

function ordered<T extends { setNumber: number }>(options: readonly T[]): readonly T[] {
  return [...options].sort((left, right) => left.setNumber - right.setNumber);
}

const TECH_UPGRADES_SOURCE: readonly CatalogOption<RedSkullTechUpgrade>[] = [
  { key: 'LASER_CANNON', englishName: 'Laser Cannon', spanishName: 'Cañón láser', setNumber: 1 },
  { key: 'EMERGENCY_TELEPORTER', englishName: 'Emergency Teleporter', spanishName: 'Teletransportador de emergencia', setNumber: 2 },
  { key: 'TACTICAL_SCANNER', englishName: 'Tactical Scanner', spanishName: 'Escáner táctico', setNumber: 3 },
  { key: 'ADRENAL_STIMS', englishName: 'Adrenaline Stims', spanishName: 'Estimulantes adrenales', setNumber: 4 },
];

const BASIC_UPGRADES_SOURCE: readonly BasicUpgradeOption[] = [
  {
    key: 'DEFENSE',
    englishName: 'Basic Defense Upgrade',
    spanishName: 'Mejora básica de Defensa',
    basicLabel: 'Mejora básica de Defensa',
    upgradedLabel: 'Mejora superior de Defensa',
    setNumber: 3,
  },
  {
    key: 'RECOVERY',
    englishName: 'Basic Recovery Upgrade',
    spanishName: 'Mejora básica de Recuperación',
    basicLabel: 'Mejora básica de Recuperación',
    upgradedLabel: 'Mejora superior de Recuperación',
    setNumber: 4,
  },
  {
    key: 'THWART',
    englishName: 'Basic Thwart Upgrade',
    spanishName: 'Mejora básica de Intervención',
    basicLabel: 'Mejora básica de Intervención',
    upgradedLabel: 'Mejora superior de Intervención',
    setNumber: 1,
  },
  {
    key: 'ATTACK',
    englishName: 'Basic Attack Upgrade',
    spanishName: 'Mejora básica de Ataque',
    basicLabel: 'Mejora básica de Ataque',
    upgradedLabel: 'Mejora superior de Ataque',
    setNumber: 2,
  },
];

const OBLIGATIONS_SOURCE: readonly CatalogOption<RedSkullObligation>[] = [
  { key: 'ZOLA_ALGORITHM', englishName: "Zola's Algorithm", spanishName: 'Algoritmo de Zola', setNumber: 1 },
  { key: 'MEDICAL_EMERGENCY', englishName: 'Medical Emergency', spanishName: 'Emergencia médica', setNumber: 2 },
  { key: 'MARTIAL_LAW', englishName: 'Martial Law', spanishName: 'Ley marcial', setNumber: 3 },
  { key: 'ANTI_HERO_PROPAGANDA', englishName: 'Anti-Hero Propaganda', spanishName: 'Propaganda antiheroica', setNumber: 4 },
];

const RESCUED_ALLIES_SOURCE: readonly CatalogOption<RedSkullRescuedAlly>[] = [
  { key: 'WHITE_TIGER', englishName: 'White Tiger', spanishName: 'Tigre Blanco', setNumber: 1 },
  { key: 'ELEKTRA', englishName: 'Elektra', spanishName: 'Elektra', setNumber: 2 },
  { key: 'MOON_KNIGHT', englishName: 'Moon Knight', spanishName: 'Caballero Luna', setNumber: 3 },
  { key: 'SHANG_CHI', englishName: 'Shang-Chi', spanishName: 'Shang-Chi', setNumber: 4 },
];

const EXPERIMENTAL_WEAPONS_SOURCE: readonly CatalogOption<RedSkullExperimentalWeapon>[] = [
  { key: 'LASER_RIFLE', englishName: 'Laser Rifle', spanishName: 'Fusil láser', setNumber: 1 },
  { key: 'ENERGY_SHIELD', englishName: 'Energy Shield', spanishName: 'Escudo de energía', setNumber: 2 },
  { key: 'POWER_GAUNTLETS', englishName: 'Power Gauntlets', spanishName: 'Servopuños', setNumber: 3 },
  { key: 'EXO_SUIT', englishName: 'Exo-Suit', spanishName: 'Exoarmadura', setNumber: 4 },
];

export const TECH_UPGRADES = ordered(TECH_UPGRADES_SOURCE);
export const BASIC_UPGRADES = ordered(BASIC_UPGRADES_SOURCE);
export const OBLIGATIONS = ordered(OBLIGATIONS_SOURCE);
export const RESCUED_ALLIES = ordered(RESCUED_ALLIES_SOURCE);
export const EXPERIMENTAL_WEAPONS = ordered(EXPERIMENTAL_WEAPONS_SOURCE);

export const MODULAR_SETS: readonly ModularSetOption[] = [
  { modularSetId: 1, englishName: 'Experimental Weapons', spanishName: 'Armas experimentales' },
  { modularSetId: 2, englishName: 'Hydra Assault', spanishName: 'Asalto de Hydra' },
  { modularSetId: 3, englishName: 'Hydra Patrol', spanishName: 'Patrulla de Hydra' },
  { modularSetId: 4, englishName: 'Weapon Master', spanishName: 'Maestro de armas' },
  { modularSetId: 5, englishName: 'Under Attack', spanishName: 'Civiles en peligro' },
  { modularSetId: 6, englishName: 'Legions of Hydra', spanishName: 'Legiones de Hydra' },
];

export function getCatalogOption<TKey extends string>(
  options: readonly CatalogOption<TKey>[],
  key: string,
): CatalogOption<TKey> | undefined {
  return options.find((option) => option.key === key);
}

export function getBasicUpgradeLabel(type: RedSkullBasicUpgradeType, tier: RedSkullBasicUpgradeTier): string {
  const option = BASIC_UPGRADES.find((candidate) => candidate.key === type);
  if (!option) return '';
  return tier === 'IMPROVED' ? option.upgradedLabel : option.basicLabel;
}
