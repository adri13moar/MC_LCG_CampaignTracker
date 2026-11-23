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

  it('returns undefined for an unknown hero ID', () => {
    expect(getHeroByHeroeId('UNKNOWN')).toBeUndefined();
  });
});
