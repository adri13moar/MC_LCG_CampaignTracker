import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { SHIELD_TECH_CARDS } from '../data/catalogs';
import type { Campaign004CatalogCard } from '../data/catalogs';
import type { Campaign004MutationResult } from './reputation';

export function shieldTechPool(
  run: CampaignRun,
  playerNumber: number,
  catalog: readonly Campaign004CatalogCard[] = SHIELD_TECH_CARDS,
): readonly Campaign004CatalogCard[] {
  const ownedByOthers = new Set(
    run.players
      .filter((player) => player.playerNumber !== playerNumber)
      .map((player) => player.shieldTech?.cardId)
      .filter((cardId): cardId is string => typeof cardId === 'string'),
  );
  return catalog.filter((card) => !ownedByOthers.has(card.setNumber));
}

export function dealShieldTechOffers(
  run: CampaignRun,
  playerNumber: number,
  random: () => number = Math.random,
  catalog: readonly Campaign004CatalogCard[] = SHIELD_TECH_CARDS,
): readonly Campaign004CatalogCard[] {
  const pool = [...shieldTechPool(run, playerNumber, catalog)];
  if (pool.length < 3) return [];

  const offers: Campaign004CatalogCard[] = [];
  while (offers.length < 3) {
    const index = Math.min(Math.floor(random() * pool.length), pool.length - 1);
    const [card] = pool.splice(index, 1);
    offers.push(card);
  }
  return offers;
}

export function confirmShieldTechCard(
  run: CampaignRun,
  playerNumber: number,
  cardId: string | null,
  trackValue: number,
  catalog: readonly Campaign004CatalogCard[] = SHIELD_TECH_CARDS,
): Campaign004MutationResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (trackValue < 1) return { ok: false, error: 'SHIELD_TECH_LOCKED' };
  const playerIndex = run.players.findIndex((player) => player.playerNumber === playerNumber);
  if (playerIndex < 0) return { ok: false, error: 'UNKNOWN_PLAYER' };

  const cloned = structuredClone(run);
  if (cardId === null) {
    delete cloned.players[playerIndex].shieldTech;
    return { ok: true, run: cloned };
  }
  if (!shieldTechPool(run, playerNumber, catalog).some((card) => card.setNumber === cardId)) {
    return { ok: false, error: 'SHIELD_CARD_UNAVAILABLE' };
  }

  cloned.players[playerIndex].shieldTech = {
    cardId,
    isUpgraded: trackValue >= 13,
  };
  return { ok: true, run: cloned };
}
