export const PLAYABLE_CAMPAIGN_IDS: readonly string[] = ['001', '002', '003', '004', '005', '006', '007', '008', '010'];

export function isPlayableCampaign(campaignId: string): boolean {
  return PLAYABLE_CAMPAIGN_IDS.includes(campaignId);
}
