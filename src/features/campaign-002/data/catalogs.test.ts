import { describe, expect, it } from 'vitest';

import {
  GALACTIC_ARTIFACTS,
  HEADHUNTER_ENCOUNTER_CARDS,
  MARKET_CARDS,
  VICTORY_ARTIFACT_SET_NUMBERS,
} from './catalogs';

const EXPECTED_MARKET_CARDS = [
  { cardId: '1', englishName: 'Brainstorm', spanishName: 'Compartir ideas', resourceCost: 0, unitCost: 1, type: 'event' },
  { cardId: '2', englishName: 'By Any Means', spanishName: 'Por cualquier medio', resourceCost: 0, unitCost: 1, type: 'event' },
  { cardId: '3', englishName: 'Contingency Plan', spanishName: 'Plan de contingencia', resourceCost: 0, unitCost: 1, type: 'event' },
  { cardId: '4', englishName: 'In Defiance', spanishName: 'Actitud desafiante', resourceCost: 0, unitCost: 1, type: 'event' },
  { cardId: '5', englishName: 'Calculate the Odds', spanishName: 'Cálculo de probabilidades', resourceCost: 0, unitCost: 2, type: 'event' },
  { cardId: '6', englishName: 'Creative Solution', spanishName: 'Solución creativa', resourceCost: 0, unitCost: 2, type: 'event' },
  { cardId: '7', englishName: 'Grapple', spanishName: 'Forcejeo', resourceCost: 0, unitCost: 2, type: 'event' },
  { cardId: '8', englishName: 'Wing It', spanishName: 'Improvisar sobre la marcha', resourceCost: 0, unitCost: 2, type: 'event' },
  { cardId: '9', englishName: 'Close Call', spanishName: 'Por poco', resourceCost: 0, unitCost: 3, type: 'event' },
  { cardId: '10', englishName: 'Defy Danger', spanishName: 'Afrontar el peligro', resourceCost: 1, unitCost: 3, type: 'event' },
  { cardId: '11', englishName: "In Harm's Way", spanishName: 'Vidas en peligro', resourceCost: 1, unitCost: 3, type: 'event' },
  { cardId: '12', englishName: 'Take the Fight to Them', spanishName: 'Pasar la ofensiva', resourceCost: 0, unitCost: 3, type: 'event' },
  { cardId: '13', englishName: 'Armor Plating', spanishName: 'Blindaje', resourceCost: 0, unitCost: 4, type: 'upgrade' },
  { cardId: '14', englishName: 'Heavy Cannon', spanishName: 'Cañón pesado', resourceCost: 0, unitCost: 4, type: 'upgrade' },
  { cardId: '15', englishName: 'Hyper Thrusters', spanishName: 'Hiperpropulsores', resourceCost: 1, unitCost: 4, type: 'upgrade' },
  { cardId: '16', englishName: 'Reactor Core', spanishName: 'Núcleo del reactor', resourceCost: 1, unitCost: 4, type: 'upgrade' },
  { cardId: '17', englishName: 'Ardent Resolve', spanishName: 'Feroz determinación', resourceCost: 0, unitCost: 5, type: 'event' },
  { cardId: '18', englishName: 'Onrush', spanishName: 'Carga impetuosa', resourceCost: 0, unitCost: 5, type: 'event' },
  { cardId: '19', englishName: 'Safeguard', spanishName: 'Resguardo', resourceCost: 0, unitCost: 5, type: 'event' },
  { cardId: '20', englishName: 'Sure Gamble', spanishName: 'Apuesta segura', resourceCost: 0, unitCost: 5, type: 'event' },
  { cardId: '21', englishName: 'Cargo Hold', spanishName: 'Bodega de carga', resourceCost: 0, unitCost: 6, type: 'upgrade' },
  { cardId: '22', englishName: 'Mounted Laser', spanishName: 'Láser fijo', resourceCost: 1, unitCost: 6, type: 'upgrade' },
  { cardId: '23', englishName: 'Navigation Column', spanishName: 'Consola de navegación', resourceCost: 2, unitCost: 6, type: 'upgrade' },
  { cardId: '24', englishName: 'Targeting Screen', spanishName: 'Pantalla de selección de blancos', resourceCost: 2, unitCost: 6, type: 'upgrade' },
  { cardId: '25', englishName: 'Grand Strategy', spanishName: 'Gran estrategia', resourceCost: 0, unitCost: 7, type: 'event' },
  { cardId: '26', englishName: 'Power Unleashed', spanishName: 'Poder desatado', resourceCost: 0, unitCost: 7, type: 'event' },
  { cardId: '27', englishName: 'Tried and True', spanishName: 'Eficacia probada', resourceCost: 0, unitCost: 7, type: 'event' },
  { cardId: '28', englishName: 'Triple Threat', spanishName: 'Triple ventaja', resourceCost: 0, unitCost: 7, type: 'event' },
] as const;

const EXPECTED_ARTIFACTS = [
  { setNumber: '1', englishName: 'Cloak of Hercules', spanishName: 'Manto de Hércules', type: 'attachment', victory: false },
  { setNumber: '2', englishName: 'Obedience Potion', spanishName: 'Poción de obediencia', type: 'attachment', victory: false },
  { setNumber: '3', englishName: "The Beyonder's Blazer", spanishName: 'Chaqueta del Todopoderoso', type: 'attachment', victory: false },
  { setNumber: '4', englishName: 'The Poison', spanishName: 'El Veneno', type: 'attachment', victory: false },
  { setNumber: '5', englishName: 'Vandarian Power Stone', spanishName: 'Piedra de poder vandariana', type: 'attachment', victory: false },
  { setNumber: '6', englishName: 'Hujadarian Monarch Egg', spanishName: 'Huevo de monarca hujahdariano', type: 'side_scheme', victory: true },
  { setNumber: '7', englishName: 'Magical Teapot', spanishName: 'Tetera mágica', type: 'side_scheme', victory: true },
  { setNumber: '8', englishName: "Philosopher's Stone", spanishName: 'Piedra filosofal', type: 'side_scheme', victory: true },
  { setNumber: '9', englishName: 'Crystal Ball', spanishName: 'Bola de cristal', type: 'side_scheme', victory: true },
] as const;

const EXPECTED_HEADHUNTER = [
  { key: 'HEADHUNTER', label: 'El Cazador de cabezas (siempre presente)', minDefeats: 0 },
  { key: 'ON_THE_HUNT', label: 'De cacería', minDefeats: 1 },
  { key: 'DEAD_TO_RIGHTS', label: 'Culpable de un delito', minDefeats: 2 },
  { key: 'HEADHUNTERS_HENCHMAN', label: 'Secuaz de cazador de cabezas', minDefeats: 3 },
  { key: 'FUGITIVE_RECOVERY', label: 'Captura de fugitivos', minDefeats: 4 },
] as const;

describe('campaign 002 source catalogs', () => {
  it('preserves all twenty-eight market cards in source order', () => {
    expect(MARKET_CARDS).toEqual(EXPECTED_MARKET_CARDS);
  });

  it('uses unique ids, non-negative resource costs and the expected unit cost curve', () => {
    expect(MARKET_CARDS).toHaveLength(28);
    expect(new Set(MARKET_CARDS.map((card) => card.cardId)).size).toBe(28);
    expect(new Set(MARKET_CARDS.map((card) => card.cardId))).toEqual(
      new Set(EXPECTED_MARKET_CARDS.map((card) => card.cardId)),
    );
    expect(MARKET_CARDS.every((card) => Number.isInteger(card.resourceCost) && card.resourceCost >= 0)).toBe(true);
    expect(MARKET_CARDS.reduce((sum, card) => sum + card.unitCost, 0)).toBe(112);
    expect(Math.max(...MARKET_CARDS.map((card) => card.unitCost))).toBe(7);
    expect(MARKET_CARDS.every((card) => card.type === 'event' || card.type === 'upgrade')).toBe(true);
  });

  it('preserves the nine galactic artifacts and their victory eligibility', () => {
    expect(GALACTIC_ARTIFACTS).toEqual(EXPECTED_ARTIFACTS);
    expect(new Set(GALACTIC_ARTIFACTS.map((artifact) => artifact.setNumber)).size).toBe(
      GALACTIC_ARTIFACTS.length,
    );
    expect(GALACTIC_ARTIFACTS.every((artifact) => artifact.type === 'attachment' || artifact.type === 'side_scheme')).toBe(true);
  });

  it('exposes exactly the four victory artifacts as set numbers 6 through 9', () => {
    expect(VICTORY_ARTIFACT_SET_NUMBERS).toEqual(['6', '7', '8', '9']);
    expect(GALACTIC_ARTIFACTS.filter((artifact) => artifact.victory).map((artifact) => artifact.setNumber)).toEqual([
      '6', '7', '8', '9',
    ]);
    expect(GALACTIC_ARTIFACTS.filter((artifact) => artifact.victory)).toHaveLength(4);
    expect(GALACTIC_ARTIFACTS.filter((artifact) => artifact.victory).every((artifact) => artifact.type === 'side_scheme')).toBe(true);
    expect(GALACTIC_ARTIFACTS.filter((artifact) => !artifact.victory).every((artifact) => artifact.type === 'attachment')).toBe(true);
  });

  it('preserves the five headhunter encounter cards and their defeat thresholds', () => {
    expect(HEADHUNTER_ENCOUNTER_CARDS).toEqual(EXPECTED_HEADHUNTER);
    expect(HEADHUNTER_ENCOUNTER_CARDS.map((card) => card.key)).toEqual([
      'HEADHUNTER',
      'ON_THE_HUNT',
      'DEAD_TO_RIGHTS',
      'HEADHUNTERS_HENCHMAN',
      'FUGITIVE_RECOVERY',
    ]);
    expect(HEADHUNTER_ENCOUNTER_CARDS.map((card) => card.minDefeats)).toEqual([0, 1, 2, 3, 4]);
  });
});
