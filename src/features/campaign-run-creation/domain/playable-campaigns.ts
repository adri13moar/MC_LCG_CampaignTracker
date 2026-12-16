import { ACTIVE_CAMPAIGN_IDS, isActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';

export const PLAYABLE_CAMPAIGN_IDS: readonly string[] = ACTIVE_CAMPAIGN_IDS;

export function isPlayableCampaign(campaignId: string): boolean {
  return isActiveCampaignId(campaignId);
}
