import { describe, expect, it } from 'vitest';

import type { CampaignStatus, Difficulty, HeroAspect } from './campaign-run';
import { ASPECT_LABELS, DIFFICULTY_LABELS, STATUS_LABELS } from './run-labels';

const STATUSES: readonly CampaignStatus[] = ['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST'];
const DIFFICULTIES: readonly Difficulty[] = ['NORMAL', 'EXPERT'];
const ASPECTS: readonly HeroAspect[] = [
  'LEADERSHIP',
  'JUSTICE',
  'AGGRESSION',
  'PROTECTION',
  'POOL',
];

const EXPECTED_STATUS_LABELS = {
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  ABANDONED: 'Abandonada',
  LOST: 'Derrotada',
} as const satisfies Readonly<Record<CampaignStatus, string>>;

const EXPECTED_DIFFICULTY_LABELS = {
  NORMAL: 'Normal',
  EXPERT: 'Experto',
} as const satisfies Readonly<Record<Difficulty, string>>;

const EXPECTED_ASPECT_LABELS = {
  LEADERSHIP: 'Liderazgo',
  JUSTICE: 'Justicia',
  AGGRESSION: 'Agresividad',
  PROTECTION: 'Protección',
  POOL: 'Masacrismo',
} as const satisfies Readonly<Record<HeroAspect, string>>;

/**
 * Compile-time exhaustiveness guard: a partial map, or one whose labels are
 * not strings, does not satisfy `Record<Union, string>` and fails to type-check.
 */
function expectExhaustive<Union extends string>(labels: Readonly<Record<Union, string>>): void {
  expect(labels).toBeTypeOf('object');
}

function labelsInKeyOrder<Union extends string>(
  labels: Readonly<Record<Union, string>>,
  keys: readonly Union[],
): string[] {
  return keys.map((key) => labels[key]);
}

function expectNonEmptyTrimmedLabels(values: readonly string[]): void {
  for (const value of values) {
    expect(typeof value).toBe('string');
    expect(value.length).toBeGreaterThan(0);
    expect(value).toBe(value.trim());
  }
}

function expectUniqueLabels(values: readonly string[]): void {
  expect(new Set(values).size).toBe(values.length);
}

describe('run label records', () => {
  it('exposes an exhaustive record for each union type', () => {
    expectExhaustive<CampaignStatus>(STATUS_LABELS);
    expectExhaustive<Difficulty>(DIFFICULTY_LABELS);
    expectExhaustive<HeroAspect>(ASPECT_LABELS);
  });
});

describe('STATUS_LABELS', () => {
  it('has exactly the CampaignStatus members as keys', () => {
    expect(Object.keys(STATUS_LABELS).sort()).toEqual([...STATUSES].sort());
  });

  it.each([
    ['IN_PROGRESS', 'En curso'],
    ['COMPLETED', 'Completada'],
    ['ABANDONED', 'Abandonada'],
    ['LOST', 'Derrotada'],
  ] as const)('maps %s to "%s"', (status, label) => {
    expect(STATUS_LABELS[status]).toBe(label);
  });

  it('matches the expected label record exactly', () => {
    expect(STATUS_LABELS).toEqual(EXPECTED_STATUS_LABELS);
  });

  it('uses only non-empty trimmed labels', () => {
    expectNonEmptyTrimmedLabels(labelsInKeyOrder(STATUS_LABELS, STATUSES));
  });

  it('uses a unique label per status', () => {
    expectUniqueLabels(labelsInKeyOrder(STATUS_LABELS, STATUSES));
  });
});

describe('DIFFICULTY_LABELS', () => {
  it('has exactly the Difficulty members as keys', () => {
    expect(Object.keys(DIFFICULTY_LABELS).sort()).toEqual([...DIFFICULTIES].sort());
  });

  it.each([
    ['NORMAL', 'Normal'],
    ['EXPERT', 'Experto'],
  ] as const)('maps %s to "%s"', (difficulty, label) => {
    expect(DIFFICULTY_LABELS[difficulty]).toBe(label);
  });

  it('matches the expected label record exactly', () => {
    expect(DIFFICULTY_LABELS).toEqual(EXPECTED_DIFFICULTY_LABELS);
  });

  it('uses only non-empty trimmed labels', () => {
    expectNonEmptyTrimmedLabels(labelsInKeyOrder(DIFFICULTY_LABELS, DIFFICULTIES));
  });

  it('uses a unique label per difficulty', () => {
    expectUniqueLabels(labelsInKeyOrder(DIFFICULTY_LABELS, DIFFICULTIES));
  });
});

describe('ASPECT_LABELS', () => {
  it('has exactly the HeroAspect members as keys', () => {
    expect(Object.keys(ASPECT_LABELS).sort()).toEqual([...ASPECTS].sort());
  });

  it.each([
    ['LEADERSHIP', 'Liderazgo'],
    ['JUSTICE', 'Justicia'],
    ['AGGRESSION', 'Agresividad'],
    ['PROTECTION', 'Protección'],
    ['POOL', 'Masacrismo'],
  ] as const)('maps %s to "%s"', (aspect, label) => {
    expect(ASPECT_LABELS[aspect]).toBe(label);
  });

  it('matches the expected label record exactly', () => {
    expect(ASPECT_LABELS).toEqual(EXPECTED_ASPECT_LABELS);
  });

  it('uses only non-empty trimmed labels', () => {
    expectNonEmptyTrimmedLabels(labelsInKeyOrder(ASPECT_LABELS, ASPECTS));
  });

  it('uses a unique label per aspect', () => {
    expectUniqueLabels(labelsInKeyOrder(ASPECT_LABELS, ASPECTS));
  });
});
