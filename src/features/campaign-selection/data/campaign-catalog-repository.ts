import {
  filterActiveCampaigns,
  orderCampaignCatalog,
  validateCampaignCatalogEntry,
} from '../domain/campaign-catalog';
import type { CampaignCatalogEntry } from '../domain/campaign-catalog';
import { STATIC_CAMPAIGN_CATALOG } from './campaign-catalog';

export type CampaignCatalogLoader = () => Promise<readonly CampaignCatalogEntry[]>;

function loadStaticCatalog(): Promise<readonly CampaignCatalogEntry[]> {
  return Promise.resolve(STATIC_CAMPAIGN_CATALOG);
}

export async function loadCatalog(
  loader: CampaignCatalogLoader = loadStaticCatalog,
): Promise<CampaignCatalogEntry[]> {
  const entries = await loader();
  for (const entry of entries) {
    validateCampaignCatalogEntry(entry);
  }

  return orderCampaignCatalog(filterActiveCampaigns(entries));
}
