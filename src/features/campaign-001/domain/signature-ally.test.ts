import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { signatureAllyRemovalOptions } from './signature-ally';

const LOOKUP: Record<string, { heroeName: string; heroeSpecificAlly: readonly string[] }> = {
  SMPP: { heroeName: 'Spider-Man', heroeSpecificAlly: ['Elektra'] },
  IRMN: { heroeName: 'Iron Man', heroeSpecificAlly: [] },
  THOR: { heroeName: 'Thor', heroeSpecificAlly: ['  '] },
  HULK: { heroeName: 'Hulk', heroeSpecificAlly: ['Shang-Chi'] },
  BISH: { heroeName: 'Bishop', heroeSpecificAlly: ['Randall', 'Malcolm'] },
  ICMA: {
    heroeName: 'Hombre de Hielo',
    heroeSpecificAlly: ['Duplicado de Nieve', 'Duplicado de Nieve'],
  },
};

function runWithHeroes(heroeIds: string[]) {
  return makeValidRun({
    playerCount: heroeIds.length,
    players: heroeIds.map((heroeId, index) => ({
      playerNumber: index + 1,
      playerName: `Player ${index + 1}`,
      heroeId,
      heroeName: LOOKUP[heroeId]?.heroeName ?? heroeId,
      aspects: ['LEADERSHIP'],
      currentHp: null,
    })),
  });
}

describe('campaign 001 signature-ally removal options', () => {
  it('derives unique heroName - allyName options in player order', () => {
    const run = runWithHeroes(['SMPP', 'IRMN', 'THOR', 'HULK', 'SMPP']);

    expect(signatureAllyRemovalOptions(run, (heroeId) => LOOKUP[heroeId])).toEqual([
      'Spider-Man - Elektra',
      'Hulk - Shang-Chi',
    ]);
  });

  it('creates one option per specific ally and collapses duplicate allies', () => {
    const run = runWithHeroes(['BISH', 'SMPP', 'BISH', 'ICMA']);

    expect(signatureAllyRemovalOptions(run, (heroeId) => LOOKUP[heroeId])).toEqual([
      'Bishop - Randall',
      'Bishop - Malcolm',
      'Spider-Man - Elektra',
      'Hombre de Hielo - Duplicado de Nieve',
    ]);
  });

  it('skips heroes without a specific ally or missing from the catalog', () => {
    const run = runWithHeroes(['IRMN', 'THOR', 'UNKNOWN']);

    expect(signatureAllyRemovalOptions(run, (heroeId) => LOOKUP[heroeId])).toEqual([]);
  });
});
