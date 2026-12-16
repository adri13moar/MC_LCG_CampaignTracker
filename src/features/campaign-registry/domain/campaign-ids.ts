export const ACTIVE_CAMPAIGN_IDS = [
  '001',
  '002',
  '003',
  '004',
  '005',
  '006',
  '007',
  '008',
  '010',
] as const;

export type ActiveCampaignId = (typeof ACTIVE_CAMPAIGN_IDS)[number];

export function isActiveCampaignId(value: string): value is ActiveCampaignId {
  return ACTIVE_CAMPAIGN_IDS.some((campaignId) => campaignId === value);
}
