import type { CapturedAlly } from './run-fields';

export interface CapturedAllyDefinition {
  ally: CapturedAlly;
  spanishName: string;
}

export const CAPTURED_ALLIES: readonly CapturedAllyDefinition[] = [
  { ally: 'CANNONBALL', spanishName: 'Bala de cañón' },
  { ally: 'BOOM_BOOM', spanishName: 'Bum bum' },
  { ally: 'RICTOR', spanishName: 'Rictor' },
  { ally: 'WOLFSBANE', spanishName: 'Loba venenosa' },
];

export const CAPTURED_ALLY_KEYS: readonly CapturedAlly[] = CAPTURED_ALLIES.map(
  (entry) => entry.ally,
);

export function capturedAllySpanishName(ally: CapturedAlly): string | undefined {
  return CAPTURED_ALLIES.find((entry) => entry.ally === ally)?.spanishName;
}
