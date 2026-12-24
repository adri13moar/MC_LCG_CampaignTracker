import { describe, expect, it } from 'vitest';

import type { ActiveDifficulty, LocalizedCopy, PresentationInstructionEntry } from './presentation-types';
import { resolveInstructionCopy, tokenizeInstructionText } from './presentation-render';

function makeCopy(spanish: string, english: string): LocalizedCopy {
  return { spanish, english };
}

function makeEntry(overrides: Partial<PresentationInstructionEntry> = {}): PresentationInstructionEntry {
  return {
    scenarioNumber: 5,
    kind: 'setup',
    index: 0,
    difficulty: 'both',
    copy: makeCopy('Prepara el mazo.', 'Prepare the deck.'),
    ...overrides,
  };
}

function activeDifficulties(): readonly ActiveDifficulty[] {
  return ['normal', 'expert'];
}

describe('resolveInstructionCopy', () => {
  it('keeps a both entry visible in Normal and Expert with its copy selected', () => {
    const entry = makeEntry({ difficulty: 'both' });

    for (const difficulty of activeDifficulties()) {
      const resolved = resolveInstructionCopy(entry, difficulty);

      expect(resolved.visible).toBe(true);
      expect(resolved.selectedCopy).toEqual(entry.copy);
    }
  });

  it('shows a normal entry only in Normal', () => {
    const entry = makeEntry({ difficulty: 'normal' });

    const normal = resolveInstructionCopy(entry, 'normal');
    expect(normal.visible).toBe(true);
    expect(normal.selectedCopy).toEqual(entry.copy);

    const expert = resolveInstructionCopy(entry, 'expert');
    expect(expert.visible).toBe(false);
    expect(expert.selectedCopy).toEqual(entry.copy);
  });

  it('shows an expert entry only in Expert', () => {
    const entry = makeEntry({ difficulty: 'expert' });

    const normal = resolveInstructionCopy(entry, 'normal');
    expect(normal.visible).toBe(false);
    expect(normal.selectedCopy).toEqual(entry.copy);

    const expert = resolveInstructionCopy(entry, 'expert');
    expect(expert.visible).toBe(true);
    expect(expert.selectedCopy).toEqual(entry.copy);
  });

  it('hides an expertOnly-style expert entry in Normal and shows it in Expert without redundant expert phrasing', () => {
    const entry = makeEntry({
      difficulty: 'expert',
      copy: makeCopy('Derrota al Villano.', 'Defeat the Villain.'),
    });

    expect(resolveInstructionCopy(entry, 'normal').visible).toBe(false);

    const expert = resolveInstructionCopy(entry, 'expert');
    expect(expert.visible).toBe(true);
    expect(expert.selectedCopy).toEqual(entry.copy);
    expect(expert.selectedCopy.spanish.toLowerCase()).not.toContain('en modo experto');
  });
});

describe('tokenizeInstructionText', () => {
  it('returns one text segment for plain text', () => {
    expect(tokenizeInstructionText('Prepara el mazo.')).toEqual([
      { kind: 'text', text: 'Prepara el mazo.' },
    ]);
  });

  it('tokenizes per-player and set-icon tokens into ordered segments', () => {
    expect(tokenizeInstructionText('Coloca {set-icon} y {per-player} fichas.')).toEqual([
      { kind: 'text', text: 'Coloca ' },
      { kind: 'setIcon' },
      { kind: 'text', text: ' y ' },
      { kind: 'perPlayerTotal' },
      { kind: 'text', text: ' fichas.' },
    ]);
  });

  it('tokenizes consecutive tokens without empty text segments', () => {
    expect(tokenizeInstructionText('{per-player}{set-icon}')).toEqual([
      { kind: 'perPlayerTotal' },
      { kind: 'setIcon' },
    ]);
  });

  it('drops malformed and unknown tokens instead of leaving raw braces or token names', () => {
    const malformedTexts = ['Usa {per-player fichas.', 'Usa {} fichas.', 'Usa {nope} fichas.'];

    for (const text of malformedTexts) {
      const segments = tokenizeInstructionText(text);

      expect(segments.every((segment) => segment.kind === 'text')).toBe(true);
      for (const segment of segments) {
        if (segment.kind === 'text') {
          expect(segment.text).not.toContain('{');
          expect(segment.text).not.toContain('}');
          expect(segment.text).not.toContain('nope');
        }
      }
    }
  });

  it('accumulates text around a dropped unknown token', () => {
    const segments = tokenizeInstructionText('Usa {nope} fichas.');

    expect(segments).toHaveLength(1);
    const [first] = segments;
    expect(first).toBeDefined();
    if (first !== undefined) {
      expect(first.kind).toBe('text');
      if (first.kind === 'text') {
        expect(first.text).toContain('Usa');
        expect(first.text).toContain('fichas.');
      }
    }
  });
});
