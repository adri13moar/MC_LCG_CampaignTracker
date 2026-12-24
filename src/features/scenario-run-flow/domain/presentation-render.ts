import type {
  ActiveDifficulty,
  LocalizedCopy,
  PresentationInstructionEntry,
} from './presentation-types';

export type InstructionTextSegment =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'perPlayerTotal' }
  | { readonly kind: 'setIcon' };

export interface ResolvedInstructionCopy {
  readonly visible: boolean;
  readonly selectedCopy: LocalizedCopy;
}

export function resolveInstructionCopy(
  entry: PresentationInstructionEntry,
  difficulty: ActiveDifficulty,
): ResolvedInstructionCopy {
  return {
    visible: entry.difficulty === 'both' || entry.difficulty === difficulty,
    selectedCopy: entry.copy,
  };
}

export function tokenizeInstructionText(text: string): InstructionTextSegment[] {
  const segments: InstructionTextSegment[] = [];
  let pendingText = '';

  const flushText = (): void => {
    if (pendingText.length > 0) {
      segments.push({ kind: 'text', text: pendingText });
      pendingText = '';
    }
  };

  let index = 0;
  while (index < text.length) {
    const character = text[index];

    if (character === '{') {
      const closing = text.indexOf('}', index + 1);
      if (closing === -1) {
        break;
      }

      const token = text.slice(index + 1, closing);
      if (token === 'per-player') {
        flushText();
        segments.push({ kind: 'perPlayerTotal' });
      } else if (token === 'set-icon') {
        flushText();
        segments.push({ kind: 'setIcon' });
      }
      index = closing + 1;
      continue;
    }

    if (character === '}') {
      index += 1;
      continue;
    }

    pendingText += character;
    index += 1;
  }

  flushText();
  return segments;
}
