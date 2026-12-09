import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { COMMUNITY_SERVICE_CARDS } from '../data/catalogs';
import type { Campaign004CatalogCard } from '../data/catalogs';
import type { Campaign004MutationError, Campaign004MutationResult } from './reputation';

const COMMUNITY_SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4'];

export function availableCommunityServiceCards(
  run: CampaignRun,
  scenarioKey: string,
  catalog: readonly Campaign004CatalogCard[] = COMMUNITY_SERVICE_CARDS,
): readonly Campaign004CatalogCard[] {
  const usedElsewhere = new Set(
    COMMUNITY_SCENARIO_KEYS.filter((key) => key !== scenarioKey)
      .map((key) => run.scenarios[key]?.communityServiceCard)
      .filter((card): card is string => typeof card === 'string'),
  );
  return catalog.filter((card) => !usedElsewhere.has(card.setNumber));
}

function editError(run: CampaignRun, scenarioKey: string): Campaign004MutationError | undefined {
  if (run.status !== 'IN_PROGRESS') return 'RUN_NOT_IN_PROGRESS';
  if (!COMMUNITY_SCENARIO_KEYS.includes(scenarioKey)) return 'UNKNOWN_SCENARIO';
  return run.scenarios[scenarioKey]?.status === 'CURRENT' ? undefined : 'SCENARIO_NOT_CURRENT';
}

export function selectCommunityServiceCard(
  run: CampaignRun,
  scenarioKey: string,
  cardId: string | null | undefined,
  catalog: readonly Campaign004CatalogCard[] = COMMUNITY_SERVICE_CARDS,
): Campaign004MutationResult {
  const error = editError(run, scenarioKey);
  if (error !== undefined) return { ok: false, error };

  const cloned = structuredClone(run);
  if (cardId === undefined || cardId === null || cardId === '') {
    delete cloned.scenarios[scenarioKey].communityServiceCard;
    return { ok: true, run: cloned };
  }
  if (!catalog.some((card) => card.setNumber === cardId)) {
    return { ok: false, error: 'UNKNOWN_COMMUNITY_CARD' };
  }
  if (!availableCommunityServiceCards(run, scenarioKey, catalog).some((card) => card.setNumber === cardId)) {
    return { ok: false, error: 'COMMUNITY_CARD_UNAVAILABLE' };
  }

  cloned.scenarios[scenarioKey].communityServiceCard = cardId;
  return { ok: true, run: cloned };
}

export function selectRandomCommunityServiceCard(
  run: CampaignRun,
  scenarioKey: string,
  random: () => number = Math.random,
  catalog: readonly Campaign004CatalogCard[] = COMMUNITY_SERVICE_CARDS,
): Campaign004MutationResult {
  const error = editError(run, scenarioKey);
  if (error !== undefined) return { ok: false, error };
  const available = availableCommunityServiceCards(run, scenarioKey, catalog);
  if (available.length === 0) return { ok: false, error: 'COMMUNITY_CATALOG_UNAVAILABLE' };

  const index = Math.min(Math.floor(random() * available.length), available.length - 1);
  return selectCommunityServiceCard(run, scenarioKey, available[index].setNumber, catalog);
}
