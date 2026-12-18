import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { HeroAspect } from './campaign-run';
import {
  ASPECTS,
  ASPECT_ENGLISH_LABELS,
  ASPECT_IDS,
  ASPECT_LABELS,
  isHeroAspect,
} from './aspect-catalog';

interface SourceAspectEntry {
  readonly aspectId: string;
  readonly aspectEnglishName: string;
  readonly aspectSpanishName: string;
}

const SOURCE_ASPECTS = JSON.parse(
  readFileSync('.sources/data/player/aspects.json', 'utf8'),
) as readonly SourceAspectEntry[];

const EXPECTED_ASPECT_IDS: readonly HeroAspect[] = [
  'LEADERSHIP',
  'JUSTICE',
  'PROTECTION',
  'AGGRESSION',
  'POOL',
];

const EXPECTED_SPANISH_LABELS: Readonly<Record<HeroAspect, string>> = {
  LEADERSHIP: 'Liderazgo',
  JUSTICE: 'Justicia',
  PROTECTION: 'Protección',
  AGGRESSION: 'Agresividad',
  POOL: 'Masacrismo',
};

const EXPECTED_ENGLISH_LABELS: Readonly<Record<HeroAspect, string>> = {
  LEADERSHIP: 'Leadership',
  JUSTICE: 'Justice',
  PROTECTION: 'Protection',
  AGGRESSION: 'Aggression',
  POOL: "'Pool",
};

describe('aspect catalog source parity', () => {
  it('mirrors .sources/data/player/aspects.json ids, names and order', () => {
    const sourceCatalog = SOURCE_ASPECTS.map((entry) => ({
      id: entry.aspectId,
      englishName: entry.aspectEnglishName,
      spanishName: entry.aspectSpanishName,
    }));

    expect(ASPECTS).toHaveLength(SOURCE_ASPECTS.length);
    expect(ASPECTS).toEqual(sourceCatalog);
    expect(ASPECTS.map((aspect) => aspect.id)).toEqual(
      SOURCE_ASPECTS.map((entry) => entry.aspectId),
    );
  });
});

describe('ASPECTS', () => {
  it('exposes the five approved aspects in source order', () => {
    expect(ASPECTS).toEqual([
      { id: 'LEADERSHIP', englishName: 'Leadership', spanishName: 'Liderazgo' },
      { id: 'JUSTICE', englishName: 'Justice', spanishName: 'Justicia' },
      { id: 'PROTECTION', englishName: 'Protection', spanishName: 'Protección' },
      { id: 'AGGRESSION', englishName: 'Aggression', spanishName: 'Agresividad' },
      { id: 'POOL', englishName: "'Pool", spanishName: 'Masacrismo' },
    ]);
    expect(ASPECTS.map((aspect) => aspect.id)).toEqual(EXPECTED_ASPECT_IDS);
  });
});

describe('ASPECT_IDS', () => {
  it('lists the source aspect ids in order', () => {
    expect(ASPECT_IDS).toEqual(EXPECTED_ASPECT_IDS);
  });
});

describe('ASPECT_LABELS', () => {
  it('maps each aspect id to its Spanish name', () => {
    expect(ASPECT_LABELS).toEqual(EXPECTED_SPANISH_LABELS);
  });

  it.each([
    ['AGGRESSION', 'Agresividad'],
    ['POOL', 'Masacrismo'],
  ] as const)('maps %s to "%s"', (aspect, label) => {
    expect(ASPECT_LABELS[aspect]).toBe(label);
  });
});

describe('ASPECT_ENGLISH_LABELS', () => {
  it('maps each aspect id to its English name', () => {
    expect(ASPECT_ENGLISH_LABELS).toEqual(EXPECTED_ENGLISH_LABELS);
  });
});

describe('isHeroAspect', () => {
  it.each(EXPECTED_ASPECT_IDS)('accepts %s', (aspect) => {
    expect(isHeroAspect(aspect)).toBe(true);
  });

  it.each(['UNKNOWN', '', null, undefined, 'Agression'])('rejects %j', (value) => {
    expect(isHeroAspect(value)).toBe(false);
  });
});
