import aspectsSource from '../../../../.sources/data/player/aspects.json';

const HERO_ASPECTS = ['LEADERSHIP', 'JUSTICE', 'PROTECTION', 'AGGRESSION', 'POOL'] as const;

export type HeroAspect = (typeof HERO_ASPECTS)[number];

export interface AspectEntry {
  id: HeroAspect;
  englishName: string;
  spanishName: string;
}

export function isHeroAspect(value: unknown): value is HeroAspect {
  return typeof value === 'string' && HERO_ASPECTS.some((candidate) => candidate === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseAspectEntries(source: unknown): AspectEntry[] {
  if (!Array.isArray(source) || source.length === 0) {
    throw new Error('Aspect source must be a non-empty array.');
  }

  const entries: AspectEntry[] = [];
  const seen = new Set<HeroAspect>();

  source.forEach((raw, index) => {
    if (!isRecord(raw)) {
      throw new Error(`Aspect source entry ${index} must be an object.`);
    }

    const { aspectId, aspectEnglishName, aspectSpanishName } = raw;
    if (typeof aspectId !== 'string' || !isHeroAspect(aspectId)) {
      throw new Error(`Aspect source entry ${index} has an unknown aspectId.`);
    }
    if (typeof aspectEnglishName !== 'string' || aspectEnglishName.trim() === '') {
      throw new Error(`Aspect source entry ${index} is missing aspectEnglishName.`);
    }
    if (typeof aspectSpanishName !== 'string' || aspectSpanishName.trim() === '') {
      throw new Error(`Aspect source entry ${index} is missing aspectSpanishName.`);
    }
    if (seen.has(aspectId)) {
      throw new Error(`Aspect source entry ${index} duplicates aspectId ${aspectId}.`);
    }

    seen.add(aspectId);
    entries.push({
      id: aspectId,
      englishName: aspectEnglishName,
      spanishName: aspectSpanishName,
    });
  });

  return entries;
}

export const ASPECTS: readonly AspectEntry[] = parseAspectEntries(aspectsSource);

export const ASPECT_IDS: readonly HeroAspect[] = ASPECTS.map((entry) => entry.id);

function requireAspect(id: HeroAspect): AspectEntry {
  const entry = ASPECTS.find((candidate) => candidate.id === id);
  if (entry === undefined) {
    throw new Error(`Aspect source is missing ${id}.`);
  }
  return entry;
}

function buildLabelMap(
  select: (entry: AspectEntry) => string,
): Readonly<Record<HeroAspect, string>> {
  return {
    LEADERSHIP: select(requireAspect('LEADERSHIP')),
    JUSTICE: select(requireAspect('JUSTICE')),
    PROTECTION: select(requireAspect('PROTECTION')),
    AGGRESSION: select(requireAspect('AGGRESSION')),
    POOL: select(requireAspect('POOL')),
  };
}

export const ASPECT_LABELS: Readonly<Record<HeroAspect, string>> = buildLabelMap(
  (entry) => entry.spanishName,
);

export const ASPECT_ENGLISH_LABELS: Readonly<Record<HeroAspect, string>> = buildLabelMap(
  (entry) => entry.englishName,
);
