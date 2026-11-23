import { describe, expect, it } from 'vitest';

import {
  BASIC_UPGRADES,
  EXPERIMENTAL_WEAPONS,
  MODULAR_SETS,
  OBLIGATIONS,
  RESCUED_ALLIES,
  TECH_UPGRADES,
  getBasicUpgradeLabel,
  getCatalogOption,
} from './catalogs';

describe('campaign 001 catalogs', () => {
  it('transcribes tech upgrades in setNumber order with source labels', () => {
    expect(TECH_UPGRADES.map((option) => option.key)).toEqual([
      'LASER_CANNON',
      'EMERGENCY_TELEPORTER',
      'TACTICAL_SCANNER',
      'ADRENAL_STIMS',
    ]);
    expect(TECH_UPGRADES.map((option) => option.spanishName)).toEqual([
      'Cañón láser',
      'Teletransportador de emergencia',
      'Escáner táctico',
      'Estimulantes adrenales',
    ]);
    expect(TECH_UPGRADES.map((option) => option.setNumber)).toEqual([1, 2, 3, 4]);
  });

  it('transcribes basic upgrades in setNumber order with both tier labels', () => {
    expect(BASIC_UPGRADES.map((option) => option.key)).toEqual(['THWART', 'ATTACK', 'DEFENSE', 'RECOVERY']);
    expect(BASIC_UPGRADES.map((option) => option.basicLabel)).toEqual([
      'Mejora básica de Intervención',
      'Mejora básica de Ataque',
      'Mejora básica de Defensa',
      'Mejora básica de Recuperación',
    ]);
    expect(getBasicUpgradeLabel('RECOVERY', 'IMPROVED')).toBe('Mejora superior de Recuperación');
    expect(getBasicUpgradeLabel('ATTACK', 'BASIC')).toBe('Mejora básica de Ataque');
  });

  it('transcribes obligations, allies and weapons from the source data', () => {
    expect(OBLIGATIONS.map((option) => option.spanishName)).toEqual([
      'Algoritmo de Zola',
      'Emergencia médica',
      'Ley marcial',
      'Propaganda antiheroica',
    ]);
    expect(RESCUED_ALLIES.map((option) => option.key)).toEqual([
      'WHITE_TIGER',
      'ELEKTRA',
      'MOON_KNIGHT',
      'SHANG_CHI',
    ]);
    expect(EXPERIMENTAL_WEAPONS.map((option) => option.spanishName)).toEqual([
      'Fusil láser',
      'Escudo de energía',
      'Servopuños',
      'Exoarmadura',
    ]);
  });

  it('transcribes modular sets with source Spanish names and stable ids', () => {
    expect(MODULAR_SETS.map((option) => option.modularSetId)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(MODULAR_SETS.map((option) => option.spanishName)).toEqual([
      'Armas experimentales',
      'Asalto de Hydra',
      'Patrulla de Hydra',
      'Maestro de armas',
      'Civiles en peligro',
      'Legiones de Hydra',
    ]);
  });

  it('looks up an option by key and returns undefined for an unknown key', () => {
    expect(getCatalogOption(TECH_UPGRADES, 'TACTICAL_SCANNER')).toEqual(
      expect.objectContaining({ key: 'TACTICAL_SCANNER', setNumber: 3 }),
    );
    expect(getCatalogOption(TECH_UPGRADES, 'UNKNOWN')).toBeUndefined();
  });
});
