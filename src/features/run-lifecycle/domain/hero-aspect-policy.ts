import { ASPECT_IDS, isHeroAspect, type HeroAspect } from './aspect-catalog';

export type HeroAspectPolicy = 'SINGLE' | 'MULTIASPECT' | 'DUAL_DISTINCT';

export interface AspectValidationOptions {
  allowLegacySingleDual?: boolean;
}

export const MULTIASPECT_TAG = Object.freeze({
  id: 'MULTIASPECT',
  englishName: 'Multiaspect',
  spanishName: 'Multiaspecto',
} as const);

export function getHeroAspectPolicy(heroeId: string): HeroAspectPolicy {
  if (heroeId === 'ADWA') return 'MULTIASPECT';
  if (heroeId === 'SPWO') return 'DUAL_DISTINCT';
  return 'SINGLE';
}

function isSingleValidAspect(aspects: readonly unknown[]): boolean {
  return aspects.length === 1 && isHeroAspect(aspects[0]);
}

function areDistinctValidAspects(aspects: readonly unknown[]): boolean {
  if (aspects.length !== 2) return false;
  const [first, second] = aspects;
  return isHeroAspect(first) && isHeroAspect(second) && first !== second;
}

export function areAspectsValidForHero(
  heroeId: string,
  aspects: unknown,
  options?: AspectValidationOptions,
): boolean {
  if (!Array.isArray(aspects)) return false;

  switch (getHeroAspectPolicy(heroeId)) {
    case 'SINGLE':
      return isSingleValidAspect(aspects);
    case 'MULTIASPECT':
      return aspects.length === 0;
    case 'DUAL_DISTINCT':
      return (
        areDistinctValidAspects(aspects) ||
        (options?.allowLegacySingleDual === true && isSingleValidAspect(aspects))
      );
  }
}

export function orderAspects(aspects: readonly HeroAspect[]): HeroAspect[] {
  return [...aspects].sort(
    (left, right) => ASPECT_IDS.indexOf(left) - ASPECT_IDS.indexOf(right),
  );
}
