import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { MARKET_CARDS } from '../data/catalogs';
import type { MarketCard } from '../data/catalogs';
import {
  readEarnedUnits,
  readEliminatedPlayers,
  readHealedPlayers,
  readPurchasedMarketCards,
} from './run-fields';
import type { Campaign002ScenarioFields } from './run-fields';
import type { Campaign002MutationResult } from './mutations';

/** Derived per-player unit economy. Only scenario 1-4 rewards are counted. */
export interface PlayerUnits {
  playerNumber: number;
  totalUnitsEarned: number;
  unitsSpent: number;
  availableUnits: number;
}

const UNIT_SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4'] as const;

/** Unit cost from the transcribed market catalog, or undefined for an unknown card. */
export function marketCardCost(cardId: string): number | undefined {
  return MARKET_CARDS.find((card) => card.cardId === cardId)?.unitCost;
}

function scenarioUnitsForPlayer(run: CampaignRun, playerNumber: number): number {
  return UNIT_SCENARIO_KEYS.reduce((total, key) => {
    const scenario = run.scenarios[key];
    if (scenario?.status !== 'SUCCESSFUL') return total;
    if (
      run.campaignDifficulty === 'EXPERT' &&
      readEliminatedPlayers(scenario, run.playerCount).includes(playerNumber)
    ) {
      return total;
    }
    return total + readEarnedUnits(scenario);
  }, 0);
}

function spentUnits(run: CampaignRun, player: CampaignRun['players'][number]): number {
  const cardCost = readPurchasedMarketCards(player).reduce(
    (total, card) => total + (marketCardCost(card.cardId) ?? 0),
    0,
  );
  const healCount = Object.values(run.scenarios).filter((scenario) =>
    readHealedPlayers(scenario as Campaign002ScenarioFields, run.playerCount).includes(
      player.playerNumber,
    ),
  ).length;
  return cardCost + healCount;
}

export function computePlayerUnits(run: CampaignRun): PlayerUnits[] {
  return run.players.map((player) => {
    const totalUnitsEarned = scenarioUnitsForPlayer(run, player.playerNumber);
    const unitsSpent = spentUnits(run, player);
    return {
      playerNumber: player.playerNumber,
      totalUnitsEarned,
      unitsSpent,
      availableUnits: totalUnitsEarned - unitsSpent,
    };
  });
}

/** Market catalog in catalog order, minus cards already purchased by any player. */
export function availableMarketCards(run: CampaignRun): MarketCard[] {
  const purchased = new Set<string>();
  for (const player of run.players) {
    for (const card of readPurchasedMarketCards(player)) purchased.add(card.cardId);
  }
  return MARKET_CARDS.filter((card) => !purchased.has(card.cardId));
}

/** Edits the units earned in a non-pending scenario, honouring the reduction guard. */
export function setEarnedUnits(
  run: CampaignRun,
  key: string,
  value: number,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (key === 'scenario5') return { ok: false, error: 'SCENARIO_UNITS_NOT_EDITABLE' };
  if (!(UNIT_SCENARIO_KEYS as readonly string[]).includes(key)) {
    return { ok: false, error: 'UNKNOWN_SCENARIO' };
  }

  const entry = run.scenarios[key];
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (entry.status === 'PENDING') {
    return { ok: false, error: 'SCENARIO_UNITS_NOT_EDITABLE' };
  }
  if (!Number.isInteger(value) || value < 0) {
    return { ok: false, error: 'INVALID_UNITS' };
  }

  const next = structuredClone(run);
  next.scenarios[key].earnedUnits = value;

  if (value < readEarnedUnits(entry)) {
    const blocked = computePlayerUnits(next).some((units) => units.availableUnits < 0);
    if (blocked) return { ok: false, error: 'UNITS_REDUCTION_BLOCKED' };
  }

  return { ok: true, run: next };
}

/** Adds a catalog market card to one player's deck when it is affordable and unowned. */
export function purchaseMarketCard(
  run: CampaignRun,
  playerNumber: number,
  cardId: string,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };

  const cost = marketCardCost(cardId);
  if (cost === undefined) return { ok: false, error: 'UNKNOWN_MARKET_CARD' };

  const owned = run.players.some((candidate) =>
    readPurchasedMarketCards(candidate).some((card) => card.cardId === cardId),
  );
  if (owned) return { ok: false, error: 'MARKET_CARD_ALREADY_OWNED' };

  const units = computePlayerUnits(run).find((entry) => entry.playerNumber === playerNumber);
  if (units === undefined || cost > units.availableUnits) {
    return { ok: false, error: 'INSUFFICIENT_UNITS' };
  }

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };
  target.purchasedMarketCards = [...(target.purchasedMarketCards ?? []), { cardId }];
  return { ok: true, run: next };
}

/** Returns a purchased market card to the global pool while the run is active. */
export function removeMarketCard(
  run: CampaignRun,
  playerNumber: number,
  cardId: string,
): Campaign002MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };

  const owned = readPurchasedMarketCards(player).some((card) => card.cardId === cardId);
  if (!owned) return { ok: false, error: 'MARKET_CARD_NOT_OWNED' };

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };
  target.purchasedMarketCards = (target.purchasedMarketCards ?? []).filter(
    (card) => card.cardId !== cardId,
  );
  return { ok: true, run: next };
}
