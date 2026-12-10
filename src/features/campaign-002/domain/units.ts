import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { MARKET_CARDS } from '../data/catalogs';
import type { MarketCard } from '../data/catalogs';
import { readEarnedUnits, readEliminatedPlayers, readPurchasedMarketCards } from './run-fields';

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

function spentUnits(player: CampaignRun['players'][number]): number {
  return readPurchasedMarketCards(player).reduce(
    (total, card) => total + (marketCardCost(card.cardId) ?? 0),
    0,
  );
}

export function computePlayerUnits(run: CampaignRun): PlayerUnits[] {
  return run.players.map((player) => {
    const totalUnitsEarned = scenarioUnitsForPlayer(run, player.playerNumber);
    const unitsSpent = spentUnits(player);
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
