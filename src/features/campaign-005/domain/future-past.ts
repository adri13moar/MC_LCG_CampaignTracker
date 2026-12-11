import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { FuturePastCard, FuturePastVictoryDisplay } from './run-fields';
import { readFuturePastAssignments, readFuturePastVictoryDisplay } from './run-fields';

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

/** The campaign log records Future Past cards in scenarios 1-4; scenario 5 only consumes them. */
export const FUTURE_PAST_SCENARIOS = [1, 2, 3, 4] as const;

export function futurePastSpanishName(card: FuturePastCard): string | undefined {
  return FUTURE_PAST_CARDS.find((entry) => entry.card === card)?.spanishName;
}

export type FuturePastError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'UNKNOWN_CARD'
  | 'SCENARIO_NOT_EDITABLE';

export type FuturePastResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: FuturePastError };

export function toggleFuturePastCard(
  run: CampaignRun,
  scenarioNumber: number,
  card: FuturePastCard,
): FuturePastResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!FUTURE_PAST_SCENARIOS.includes(scenarioNumber as never)) {
    return { ok: false, error: 'UNKNOWN_SCENARIO' };
  }
  if (!FUTURE_PAST_CARD_KEYS.includes(card)) return { ok: false, error: 'UNKNOWN_CARD' };

  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const current = readFuturePastAssignments(run, scenarioNumber);
  const nextCards = current.includes(card)
    ? current.filter((entry) => entry !== card)
    : [...current, card];

  const next = structuredClone(run);
  const deck = { ...(next.futurePastEncounterDeck ?? {}) };
  for (const key of Object.keys(deck)) {
    if (Number(key) > 4) delete deck[Number(key)];
  }
  if (nextCards.length === 0) {
    delete deck[scenarioNumber];
  } else {
    deck[scenarioNumber] = nextCards;
  }
  next.futurePastEncounterDeck = deck;
  return { ok: true, run: next };
}

export function setFuturePastVictoryFlag(
  run: CampaignRun,
  field: keyof FuturePastVictoryDisplay,
  value: boolean,
): FuturePastResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const next = structuredClone(run);
  next.futurePastVictoryDisplay = {
    ...readFuturePastVictoryDisplay(next),
    [field]: value,
  };
  return { ok: true, run: next };
}
