import { describe, expect, it } from 'vitest';

import { MAX_RUN_ID_SEQUENCE, formatRunId, parseRunId } from './run-id';
import type { HeroAspect } from './campaign-run';
import type { RunIdAspect, RunIdParts } from './run-id';

const HERO_ASPECTS: readonly HeroAspect[] = ['LEADERSHIP', 'JUSTICE', 'AGGRESSION', 'PROTECTION', 'POOL'];
const RUN_ID_ASPECTS: readonly RunIdAspect[] = [...HERO_ASPECTS, 'MULTIASPECT'];

function makeParts(overrides: Partial<RunIdParts> = {}): RunIdParts {
  return {
    campaignId: '001',
    heroeId: 'SMPP',
    aspect: 'LEADERSHIP',
    sequence: 1,
    ...overrides,
  };
}

describe('MAX_RUN_ID_SEQUENCE', () => {
  it('is 999', () => {
    expect(MAX_RUN_ID_SEQUENCE).toBe(999);
  });
});

describe('formatRunId', () => {
  it('formats campaign, hero, aspect and zero-padded sequence', () => {
    expect(formatRunId({ campaignId: '001', heroeId: 'SMPP', aspect: 'LEADERSHIP', sequence: 1 })).toBe(
      '001-SMPP-LEADERSHIP-001',
    );
  });

  it.each([1, 7, 42, 999])('zero-pads sequence %i to three digits', (sequence) => {
    expect(formatRunId(makeParts({ sequence }))).toBe(
      `001-SMPP-LEADERSHIP-${String(sequence).padStart(3, '0')}`,
    );
  });

  it('supports heroe ids mixing uppercase letters and digits', () => {
    expect(formatRunId(makeParts({ heroeId: 'XX23', aspect: 'JUSTICE', sequence: 42 }))).toBe(
      '001-XX23-JUSTICE-042',
    );
    expect(formatRunId(makeParts({ heroeId: 'BPTC', aspect: 'PROTECTION', sequence: 7 }))).toBe(
      '001-BPTC-PROTECTION-007',
    );
  });

  it.each(RUN_ID_ASPECTS)('supports the %s aspect segment', (aspect) => {
    expect(formatRunId(makeParts({ aspect, sequence: 3 }))).toBe(`001-SMPP-${aspect}-003`);
  });

  it('formats MULTIASPECT for Adam Warlock and Spiderwoman run ids', () => {
    expect(formatRunId({ campaignId: '001', heroeId: 'ADWA', aspect: 'MULTIASPECT', sequence: 1 })).toBe(
      '001-ADWA-MULTIASPECT-001',
    );
    expect(formatRunId({ campaignId: '001', heroeId: 'SPWO', aspect: 'MULTIASPECT', sequence: 12 })).toBe(
      '001-SPWO-MULTIASPECT-012',
    );
  });

  const invalidFormatCases: Array<[string, RunIdParts]> = [
    ['sequence 0', makeParts({ sequence: 0 })],
    ['sequence 1000', makeParts({ sequence: 1000 })],
    ['fractional sequence 12.5', makeParts({ sequence: 12.5 })],
    ['negative sequence -1', makeParts({ sequence: -1 })],
    ['NaN sequence', makeParts({ sequence: Number.NaN })],
    ['two-digit campaignId', makeParts({ campaignId: '01' })],
    ['four-digit campaignId', makeParts({ campaignId: '0001' })],
    ['non-numeric campaignId', makeParts({ campaignId: 'ABC' })],
    ['empty campaignId', makeParts({ campaignId: '' })],
    ['three-letter heroeId', makeParts({ heroeId: 'SMP' })],
    ['five-character heroeId', makeParts({ heroeId: 'SMPPX' })],
    ['lowercase heroeId', makeParts({ heroeId: 'smpp' })],
    ['heroeId with punctuation', makeParts({ heroeId: 'SM-P' })],
    ['empty heroeId', makeParts({ heroeId: '' })],
    ['unknown aspect', makeParts({ aspect: 'UNKNOWN' as RunIdAspect })],
    ['lowercase multiaspect', makeParts({ aspect: 'multiaspect' as RunIdAspect })],
  ];

  it.each(invalidFormatCases)('throws RangeError for %s', (_label, parts) => {
    expect(() => formatRunId(parts)).toThrow(RangeError);
  });
});

describe('parseRunId', () => {
  it('parses a canonical run id into its parts', () => {
    expect(parseRunId('001-SMPP-LEADERSHIP-001')).toEqual({
      campaignId: '001',
      heroeId: 'SMPP',
      aspect: 'LEADERSHIP',
      sequence: 1,
    });
  });

  it.each([1, 7, 42, 999])('parses sequence %i as a number', (sequence) => {
    const suffix = String(sequence).padStart(3, '0');
    const parts = parseRunId(`001-SMPP-LEADERSHIP-${suffix}`);

    expect(parts).not.toBeNull();
    expect(parts?.sequence).toBe(sequence);
    expect(typeof parts?.sequence).toBe('number');
  });

  it('accepts heroe ids mixing uppercase letters and digits', () => {
    expect(parseRunId('001-XX23-JUSTICE-007')).toEqual({
      campaignId: '001',
      heroeId: 'XX23',
      aspect: 'JUSTICE',
      sequence: 7,
    });
  });

  it('parses MULTIASPECT run ids into their parts', () => {
    expect(parseRunId('001-ADWA-MULTIASPECT-001')).toEqual({
      campaignId: '001',
      heroeId: 'ADWA',
      aspect: 'MULTIASPECT',
      sequence: 1,
    });
    expect(parseRunId('001-SPWO-MULTIASPECT-042')).toEqual({
      campaignId: '001',
      heroeId: 'SPWO',
      aspect: 'MULTIASPECT',
      sequence: 42,
    });
  });

  it.each([1, 7, 42, 999])('round-trips sequence %i through formatRunId and parseRunId', (sequence) => {
    const parts = makeParts({ sequence });

    expect(parseRunId(formatRunId(parts))).toEqual(parts);
  });

  it('round-trips a run id with a different combination', () => {
    const parts = makeParts({ campaignId: '017', heroeId: 'BPTC', aspect: 'PROTECTION', sequence: 42 });

    expect(parseRunId(formatRunId(parts))).toEqual(parts);
  });

  it('round-trips MULTIASPECT run ids through formatRunId and parseRunId', () => {
    const adwaParts = makeParts({ campaignId: '001', heroeId: 'ADWA', aspect: 'MULTIASPECT', sequence: 42 });
    const spwoParts = makeParts({ campaignId: '001', heroeId: 'SPWO', aspect: 'MULTIASPECT', sequence: 999 });

    expect(parseRunId(formatRunId(adwaParts))).toEqual(adwaParts);
    expect(parseRunId(formatRunId(spwoParts))).toEqual(spwoParts);
  });

  const nonCanonicalRunIds: Array<[string, string]> = [
    ['an arbitrary uuid', '123e4567-e89b-12d3-a456-426614174000'],
    ['an empty string', ''],
    ['a blank string', '   '],
    ['a run id with three components', '001-SMPP-LEADERSHIP'],
    ['a run id with five components', '001-SMPP-LEADERSHIP-001-EXTRA'],
    ['a run id with a trailing separator', '001-SMPP-LEADERSHIP-001-'],
    ['a lowercase heroeId', '001-smpp-LEADERSHIP-001'],
    ['an unknown aspect', '001-SMPP-UNKNOWN-001'],
    ['a lowercase multiaspect', '001-ADWA-multiaspect-001'],
    ['an abbreviated multiaspect', '001-ADWA-MULTI-001'],
    ['a two-digit campaignId', '01-SMPP-LEADERSHIP-001'],
    ['a four-digit campaignId', '0001-SMPP-LEADERSHIP-001'],
    ['a non-numeric campaignId', 'ABC-SMPP-LEADERSHIP-001'],
    ['a three-letter heroeId', '001-SMP-LEADERSHIP-001'],
    ['a five-character heroeId', '001-SMPPX-LEADERSHIP-001'],
    ['sequence 000', '001-SMPP-LEADERSHIP-000'],
    ['sequence 1000', '001-SMPP-LEADERSHIP-1000'],
    ['a non-numeric sequence', '001-SMPP-LEADERSHIP-abc'],
    ['a signed sequence', '001-SMPP-LEADERSHIP-+01'],
    ['a whitespace-padded run id', ' 001-SMPP-LEADERSHIP-001'],
  ];

  it.each(nonCanonicalRunIds)('returns null for %s', (_label, runId) => {
    expect(parseRunId(runId)).toBeNull();
  });
});
