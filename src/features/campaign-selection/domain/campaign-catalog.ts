export interface CampaignCatalogEntry {
  campaignId: string;
  campaignSpanishName: string;
  description?: string;
  coverUrl: string;
}

export const ACTIVE_CAMPAIGN_IDS: readonly string[] = [
  '001',
  '002',
  '003',
  '004',
  '005',
  '006',
  '007',
  '008',
  '010',
];

export const MAX_CAMPAIGN_DESCRIPTION_LENGTH = 160;

export function isActiveCampaignId(campaignId: string): boolean {
  return ACTIVE_CAMPAIGN_IDS.includes(campaignId);
}

export function filterActiveCampaigns(
  entries: readonly CampaignCatalogEntry[],
): CampaignCatalogEntry[] {
  return orderCampaignCatalog(
    entries.filter((entry) => isActiveCampaignId(entry.campaignId)),
  );
}

export function orderCampaignCatalog(
  entries: readonly CampaignCatalogEntry[],
): CampaignCatalogEntry[] {
  return [...entries].sort((left, right) => left.campaignId.localeCompare(right.campaignId));
}

export function normalizeCampaignDescription(
  description: string | undefined,
): string | undefined {
  if (description === undefined) return undefined;

  const trimmed = description.trim();
  if (trimmed === '') return undefined;
  if (trimmed.length > MAX_CAMPAIGN_DESCRIPTION_LENGTH) {
    throw new RangeError(
      `Campaign description must not exceed ${MAX_CAMPAIGN_DESCRIPTION_LENGTH} characters.`,
    );
  }

  return trimmed;
}

export function validateCampaignCatalogEntry(entry: CampaignCatalogEntry): void {
  normalizeCampaignDescription(entry.description);
}
