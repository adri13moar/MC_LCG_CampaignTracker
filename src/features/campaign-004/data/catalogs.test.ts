import { describe, expect, it } from 'vitest';

import {
  COMMUNITY_SERVICE_CARDS,
  OSBORN_TECH_ATTACHMENTS,
  REPUTATION_MILESTONES,
  SHIELD_TECH_CARDS,
  SINISTER_ASSAULT_VILLAINS,
} from './catalogs';

describe('campaign 004 source catalogs', () => {
  it('preserves community service order, stable keys and Spanish labels', () => {
    expect(COMMUNITY_SERVICE_CARDS.map((card) => card.setNumber)).toEqual(['1', '2', '3', '4', '5']);
    expect(COMMUNITY_SERVICE_CARDS.map((card) => card.spanishName)).toEqual([
      'Atraco en un callejón',
      'Gato subido a un árbol',
      'Secuaces atracadores',
      'Descarrilamiento',
      'Rescate entre los escombros',
    ]);
  });

  it('preserves the six Osborn Tech attachments', () => {
    expect(OSBORN_TECH_ATTACHMENTS.map((card) => card.spanishName)).toEqual([
      'Cañón de antebrazo',
      'Botas iónicas',
      'Blindaje cinético',
      'Malla de necarbono',
      'Guantelete con pinchos',
      'Visor de localización',
    ]);
  });

  it('preserves the six Sinister Assault villains and their source names', () => {
    expect(SINISTER_ASSAULT_VILLAINS.map((villain) => villain.englishName.trim())).toEqual([
      'Doctor Octopus',
      'Electro',
      'Hobgoblin',
      'Kraven the Hunter',
      'Scorpion',
      'Vulture',
    ]);
    expect(SINISTER_ASSAULT_VILLAINS.map((villain) => villain.spanishName)).toEqual([
      'Doctor Octopus',
      'Electro',
      'Duende',
      'Kraven el Cazador',
      'Escorpión',
      'Buitre',
    ]);
  });

  it('preserves the eight S.H.I.E.L.D. Tech cards in setNumber order', () => {
    expect(SHIELD_TECH_CARDS.map((card) => card.setNumber)).toEqual([
      '1', '2', '3', '4', '5', '6', '7', '8',
    ]);
    expect(SHIELD_TECH_CARDS[0].spanishName).toBe('Dardos compactos');
    expect(SHIELD_TECH_CARDS[7].spanishName).toBe('Rastreador de muñeca');
  });

  it('contains all sixteen advantage and handicap milestone texts', () => {
    expect(REPUTATION_MILESTONES).toHaveLength(16);
    expect(REPUTATION_MILESTONES.map((entry) => `${entry.level}:${entry.side}`)).toEqual([
      '1:ADVANTAGE', '1:HANDICAP', '1:HANDICAP',
      '5:ADVANTAGE', '5:HANDICAP',
      '9:ADVANTAGE', '9:HANDICAP',
      '13:ADVANTAGE', '13:HANDICAP',
      '17:ADVANTAGE', '17:ADVANTAGE', '17:HANDICAP',
      '21:ADVANTAGE', '21:HANDICAP',
      '25:ADVANTAGE', '25:HANDICAP',
    ]);
    expect(REPUTATION_MILESTONES.every((entry) => entry.spanishText.length > 0)).toBe(true);
    expect(REPUTATION_MILESTONES.find((entry) => entry.level === 5 && entry.side === 'ADVANTAGE')?.informational).toBe(true);
    expect(REPUTATION_MILESTONES.find((entry) => entry.level === 1 && entry.side === 'ADVANTAGE')?.informational).toBe(false);
    expect(REPUTATION_MILESTONES.find((entry) => entry.level === 9 && entry.side === 'HANDICAP')?.spanishText).toBe(
      'Inicio: Siguiendo el orden de jugadores, cada jugador debe buscar un Esbirro en el mazo y la pila de descartes de Encuentros, ponerlo en juego enfrentado a él y luego barajar el mazo. Cada jugador que no haya puesto en juego un Esbirro de este modo recibe 1 carta de Encuentro boca abajo.',
    );
  });
});
