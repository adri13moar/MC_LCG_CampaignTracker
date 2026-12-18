import { describe, expect, it } from 'vitest';

import { HERO_CATALOG } from '../../campaign-run-detail/data/hero-catalog';
import { ASPECT_IDS } from './aspect-catalog';
import type { HeroAspect } from './aspect-catalog';
import {
  MULTIASPECT_TAG,
  areAspectsValidForHero,
  getHeroAspectPolicy,
  orderAspects,
} from './hero-aspect-policy';

const ALL_ASPECTS: readonly HeroAspect[] = ASPECT_IDS;
const STANDARD_HERO = 'SMPP';
const MULTIASPECT_HERO = 'ADWA';
const DUAL_DISTINCT_HERO = 'SPWO';
const UNKNOWN_HERO = 'ZZZZ';

function asAspectList(value: unknown): readonly unknown[] {
  return value as readonly unknown[];
}

describe('MULTIASPECT_TAG', () => {
  it('exposes the frozen display-only multiaspect tag', () => {
    expect(MULTIASPECT_TAG).toEqual({
      id: 'MULTIASPECT',
      englishName: 'Multiaspect',
      spanishName: 'Multiaspecto',
    });
    expect(Object.isFrozen(MULTIASPECT_TAG)).toBe(true);
  });
});

describe('getHeroAspectPolicy', () => {
  it('assigns the multiaspect policy to Adam Warlock', () => {
    expect(getHeroAspectPolicy(MULTIASPECT_HERO)).toBe('MULTIASPECT');
  });

  it('assigns the dual-distinct policy to Spiderwoman', () => {
    expect(getHeroAspectPolicy(DUAL_DISTINCT_HERO)).toBe('DUAL_DISTINCT');
  });

  it('leaves only Adam Warlock and Spiderwoman outside the standard policy across the 71-hero catalog', () => {
    expect(HERO_CATALOG).toHaveLength(71);

    const exceptions = HERO_CATALOG.map((entry) => ({
      heroeId: entry.heroeId,
      policy: getHeroAspectPolicy(entry.heroeId),
    })).filter((entry) => entry.policy !== 'SINGLE');

    expect(exceptions).toEqual([
      { heroeId: 'ADWA', policy: 'MULTIASPECT' },
      { heroeId: 'SPWO', policy: 'DUAL_DISTINCT' },
    ]);
  });

  it.each([UNKNOWN_HERO, '', 'adwa', 'spwo'])(
    'falls back to the standard policy for unknown hero id %j',
    (heroeId) => {
      expect(getHeroAspectPolicy(heroeId)).toBe('SINGLE');
    },
  );
});

describe('areAspectsValidForHero for standard heroes', () => {
  it.each(ALL_ASPECTS)('accepts exactly one valid aspect (%s)', (aspect) => {
    expect(areAspectsValidForHero(STANDARD_HERO, [aspect])).toBe(true);
  });

  it.each([
    ['an empty list', []],
    ['two distinct valid aspects', ['LEADERSHIP', 'JUSTICE']],
    ['two duplicate valid aspects', ['LEADERSHIP', 'LEADERSHIP']],
    ['an unknown aspect', ['MYSTERY']],
    ['an unknown aspect alongside a valid one', ['LEADERSHIP', 'MYSTERY']],
    ['a non-string entry', [null]],
    ['a three-aspect list', ['LEADERSHIP', 'JUSTICE', 'POOL']],
  ] as const)('rejects %s', (_description, aspects) => {
    expect(areAspectsValidForHero(STANDARD_HERO, aspects)).toBe(false);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', 'LEADERSHIP'],
    ['a plain object', { length: 1, 0: 'LEADERSHIP' }],
  ])('rejects a non-array value (%s)', (_description, aspects) => {
    expect(areAspectsValidForHero(STANDARD_HERO, asAspectList(aspects))).toBe(false);
  });

  it('treats an unknown hero id with the standard policy', () => {
    expect(areAspectsValidForHero(UNKNOWN_HERO, ['LEADERSHIP'])).toBe(true);
    expect(areAspectsValidForHero(UNKNOWN_HERO, [])).toBe(false);
    expect(areAspectsValidForHero(UNKNOWN_HERO, ['LEADERSHIP', 'JUSTICE'])).toBe(false);
    expect(areAspectsValidForHero(UNKNOWN_HERO, ['MYSTERY'])).toBe(false);
  });
});

describe('areAspectsValidForHero for Adam Warlock', () => {
  it('accepts an empty aspect list', () => {
    expect(areAspectsValidForHero(MULTIASPECT_HERO, [])).toBe(true);
  });

  it.each([
    ['one valid aspect', ['LEADERSHIP']],
    ['two distinct valid aspects', ['LEADERSHIP', 'JUSTICE']],
    ['two duplicate valid aspects', ['LEADERSHIP', 'LEADERSHIP']],
    ['an unknown aspect', ['MYSTERY']],
    ['an unknown aspect alongside a valid one', ['LEADERSHIP', 'MYSTERY']],
  ] as const)('rejects %s', (_description, aspects) => {
    expect(areAspectsValidForHero(MULTIASPECT_HERO, aspects)).toBe(false);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', ''],
    ['a plain object', {}],
  ])('rejects a non-array value (%s)', (_description, aspects) => {
    expect(areAspectsValidForHero(MULTIASPECT_HERO, asAspectList(aspects))).toBe(false);
  });

  it('still requires zero aspects when legacy single dual aspects are allowed', () => {
    expect(
      areAspectsValidForHero(MULTIASPECT_HERO, [], { allowLegacySingleDual: true }),
    ).toBe(true);
    expect(
      areAspectsValidForHero(MULTIASPECT_HERO, ['LEADERSHIP'], {
        allowLegacySingleDual: true,
      }),
    ).toBe(false);
  });
});

describe('areAspectsValidForHero for Spiderwoman', () => {
  it('accepts every pair of distinct valid aspects', () => {
    for (const first of ALL_ASPECTS) {
      for (const second of ALL_ASPECTS) {
        if (first === second) continue;
        expect(areAspectsValidForHero(DUAL_DISTINCT_HERO, [first, second])).toBe(true);
      }
    }
  });

  it.each([
    ['an empty list', []],
    ['a single valid aspect', ['LEADERSHIP']],
    ['duplicate valid aspects', ['LEADERSHIP', 'LEADERSHIP']],
    ['an unknown aspect', ['MYSTERY']],
    ['one valid and one unknown aspect', ['LEADERSHIP', 'MYSTERY']],
    ['two valid aspects with one duplicate', ['LEADERSHIP', 'JUSTICE', 'LEADERSHIP']],
    ['three distinct valid aspects', ['LEADERSHIP', 'JUSTICE', 'PROTECTION']],
  ] as const)('rejects %s by default', (_description, aspects) => {
    expect(areAspectsValidForHero(DUAL_DISTINCT_HERO, aspects)).toBe(false);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', 'LEADERSHIP, JUSTICE'],
    ['a plain object', { 0: 'LEADERSHIP', 1: 'JUSTICE' }],
  ])('rejects a non-array value (%s)', (_description, aspects) => {
    expect(areAspectsValidForHero(DUAL_DISTINCT_HERO, asAspectList(aspects))).toBe(false);
  });

  it.each(ALL_ASPECTS)(
    'accepts exactly one valid aspect (%s) when legacy single dual aspects are allowed',
    (aspect) => {
      expect(
        areAspectsValidForHero(DUAL_DISTINCT_HERO, [aspect], {
          allowLegacySingleDual: true,
        }),
      ).toBe(true);
    },
  );

  it('keeps accepting two distinct valid aspects when legacy single dual aspects are allowed', () => {
    expect(
      areAspectsValidForHero(DUAL_DISTINCT_HERO, ['POOL', 'LEADERSHIP'], {
        allowLegacySingleDual: true,
      }),
    ).toBe(true);
  });

  it.each([
    ['an empty list', []],
    ['duplicate valid aspects', ['LEADERSHIP', 'LEADERSHIP']],
    ['a single unknown aspect', ['MYSTERY']],
    ['one valid and one unknown aspect', ['LEADERSHIP', 'MYSTERY']],
    ['three distinct valid aspects', ['LEADERSHIP', 'JUSTICE', 'POOL']],
  ] as const)('still rejects %s when legacy single dual aspects are allowed', (_description, aspects) => {
    expect(
      areAspectsValidForHero(DUAL_DISTINCT_HERO, aspects, {
        allowLegacySingleDual: true,
      }),
    ).toBe(false);
  });

  it('keeps rejecting a single aspect when the legacy option is explicitly disabled', () => {
    expect(
      areAspectsValidForHero(DUAL_DISTINCT_HERO, ['LEADERSHIP'], {
        allowLegacySingleDual: false,
      }),
    ).toBe(false);
  });
});

describe('orderAspects', () => {
  it('returns a new array in aspect-catalog order without mutating the input', () => {
    const input: HeroAspect[] = ['POOL', 'LEADERSHIP'];
    const snapshot = [...input];

    const ordered = orderAspects(input);

    expect(ordered).toEqual(['LEADERSHIP', 'POOL']);
    expect(ordered).not.toBe(input);
    expect(input).toEqual(snapshot);
  });

  it('orders a reversed full aspect list into canonical catalog order', () => {
    const input: HeroAspect[] = [...ALL_ASPECTS].reverse();
    const snapshot = [...input];

    const ordered = orderAspects(input);

    expect(ordered).toEqual(ASPECT_IDS);
    expect(ordered).not.toBe(input);
    expect(input).toEqual(snapshot);
  });

  it.each([
    [['JUSTICE', 'AGGRESSION'], ['JUSTICE', 'AGGRESSION']],
    [['AGGRESSION', 'PROTECTION'], ['PROTECTION', 'AGGRESSION']],
    [['PROTECTION', 'JUSTICE'], ['JUSTICE', 'PROTECTION']],
    [['POOL', 'AGGRESSION'], ['AGGRESSION', 'POOL']],
  ] as const)('orders %j into %j', (input, expected) => {
    expect(orderAspects(input)).toEqual(expected);
  });

  it('returns a new array for empty and single-aspect inputs', () => {
    const empty: HeroAspect[] = [];
    const single: HeroAspect[] = ['JUSTICE'];

    const orderedEmpty = orderAspects(empty);
    const orderedSingle = orderAspects(single);

    expect(orderedEmpty).toEqual([]);
    expect(orderedEmpty).not.toBe(empty);
    expect(orderedSingle).toEqual(['JUSTICE']);
    expect(orderedSingle).not.toBe(single);
  });
});
