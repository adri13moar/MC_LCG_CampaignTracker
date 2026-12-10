import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { FuturePastCard, FuturePastVictoryDisplay } from './run-fields';
import { readFuturePastAssignment, readFuturePastVictoryDisplay } from './run-fields';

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

export type FuturePastError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'UNKNOWN_CARD'
  | 'CARD_ALREADY_ASSIGNED'
  | 'SCENARIO_NOT_EDITABLE';

export type FuturePastResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: FuturePastError };

function assignedElsewhere(run: CampaignRun, scenarioNumber: number): FuturePastCard[] {
  const assigned: FuturePastCard[] = [];
  for (const number of [1, 2, 3, 4, 5]) {
    if (number === scenarioNumber) continue;
    const card = readFuturePastAssignment(run, number);
    if (card !== undefined) assigned.push(card);
  }
  return assigned;
}

export function availableFuturePastCards(
  run: CampaignRun,
  scenarioNumber: number,
): FuturePastDefinition[] {
  const assigned = new Set(assignedElsewhere(run, scenarioNumber));
  return FUTURE_PAST_CARDS.filter((entry) => !assigned.has(entry.card));
}

export function setFuturePastCard(
  run: CampaignRun,
  scenarioNumber: number,
  card: FuturePastCard,
): FuturePastResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (scenarioNumber < 1 || scenarioNumber > 5) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (!FUTURE_PAST_CARD_KEYS.includes(card)) return { ok: false, error: 'UNKNOWN_CARD' };

  const current = readFuturePastAssignment(run, scenarioNumber);
  if (current !== card && assignedElsewhere(run, scenarioNumber).includes(card)) {
    return { ok: false, error: 'CARD_ALREADY_ASSIGNED' };
  }

  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const next = structuredClone(run);
  next.futurePastEncounterDeck = { ...(next.futurePastEncounterDeck ?? {}), [scenarioNumber]: card };
  return { ok: true, run: next };
}

export function clearFuturePastCard(
  run: CampaignRun,
  scenarioNumber: number,
): FuturePastResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (scenarioNumber < 1 || scenarioNumber > 5) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }

  const next = structuredClone(run);
  const deck = { ...(next.futurePastEncounterDeck ?? {}) };
  delete deck[scenarioNumber];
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

export function futurePastCompleteness(run: CampaignRun): {
  assigned: number;
  total: number;
  complete: boolean;
} {
  const assigned = [1, 2, 3, 4, 5].filter(
    (number) => readFuturePastAssignment(run, number) !== undefined,
  ).length;
  return { assigned, total: 5, complete: assigned === 5 };
}
