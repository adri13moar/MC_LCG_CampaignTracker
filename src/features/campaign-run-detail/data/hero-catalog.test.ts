import { describe, expect, it } from 'vitest';

import { HERO_CATALOG, getHeroByHeroeId } from './hero-catalog';

describe('hero catalog', () => {
  it('exposes the transcribed hero catalog', () => {
    expect(HERO_CATALOG.length).toBeGreaterThan(0);
    expect(HERO_CATALOG.every((entry) => entry.heroeId !== '' && entry.heroePrintedHp > 0)).toBe(true);
  });

  it('looks up a hero by heroeId', () => {
    expect(getHeroByHeroeId('SMPP')).toEqual(
      expect.objectContaining({
        heroeId: 'SMPP',
        heroeName: 'Spiderman (Peter Parker)',
        heroeAlterEgo: 'Peter Parker',
        heroePrintedHp: 10,
      }),
    );
  });

  it('exposes heroeSpecificAlly arrays on every entry and mirrors the source JSON', async () => {
    const fs = await import('node:fs');
    const source = JSON.parse(
      fs.readFileSync('.sources/data/superheroes/superheroesData.json', 'utf8'),
    ) as Array<{ heroeId: string; heroeSpecificAlly: string[]; [key: string]: unknown }>;

    expect(HERO_CATALOG).toHaveLength(71);
    expect(
      HERO_CATALOG.every(
        (entry) =>
          Array.isArray(entry.heroeSpecificAlly) &&
          entry.heroeSpecificAlly.every((ally) => typeof ally === 'string' && ally.trim() !== ''),
      ),
    ).toBe(true);
    expect(source).toHaveLength(71);
    expect(source.every((entry) => Array.isArray(entry.heroeSpecificAlly))).toBe(true);
    expect(
      source.every(
        (entry) => !Object.keys(entry).some((key) => /^heroe(Signature|Specific)Ally\d+$/.test(key)),
      ),
    ).toBe(true);
    for (const entry of HERO_CATALOG) {
      const mirrored = source.find((candidate) => candidate.heroeId === entry.heroeId);
      expect(mirrored?.heroeSpecificAlly).toEqual(entry.heroeSpecificAlly);
    }
    expect(getHeroByHeroeId('BISH')?.heroeSpecificAlly).toEqual(['Randall', 'Malcolm']);
    expect(getHeroByHeroeId('CABL')?.heroeSpecificAlly).toEqual([]);
  });

  it('returns undefined for an unknown hero ID', () => {
    expect(getHeroByHeroeId('UNKNOWN')).toBeUndefined();
  });
});
