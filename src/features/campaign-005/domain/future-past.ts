import type { FuturePastCard } from './run-fields';

export interface FuturePastDefinition {
  card: FuturePastCard;
  spanishName: string;
}

export const FUTURE_PAST_CARDS: readonly FuturePastDefinition[] = [
  { card: 'NIMROD', spanishName: 'Nimrod' },
  { card: 'BASTION', spanishName: 'Bastión' },
  { card: 'NIMROD_GATE', spanishName: 'Portal de Nimrod' },
  { card: 'BASTIONS_MACHINATIONS', spanishName: 'Las maquinaciones de Bastión' },
  { card: 'NANOSENTINEL_TECH', spanishName: 'Tecnología de Nanocentinela' },
];

export const FUTURE_PAST_CARD_KEYS: readonly FuturePastCard[] = FUTURE_PAST_CARDS.map(
  (entry) => entry.card,
);

export function futurePastSpanishName(card: FuturePastCard): string | undefined {
  return FUTURE_PAST_CARDS.find((entry) => entry.card === card)?.spanishName;
}
