import type { ActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import { isActiveCampaignId } from '../../campaign-registry/domain/campaign-ids';
import { campaign001ExpertHealPolicy } from '../../campaign-001/ui/expert-heal-policy';
import { campaign002ExpertHealPolicy } from '../../campaign-002/ui/expert-heal-policy';
import { campaign003ExpertHealPolicy } from '../../campaign-003/ui/expert-heal-policy';
import { campaign004ExpertHealPolicy } from '../../campaign-004/ui/expert-heal-policy';
import { campaign005ExpertHealPolicy } from '../../campaign-005/ui/expert-heal-policy';
import { campaign006ExpertHealPolicy } from '../../campaign-006/ui/expert-heal-policy';
import { campaign007ExpertHealPolicy } from '../../campaign-007/ui/expert-heal-policy';
import { campaign008ExpertHealPolicy } from '../../campaign-008/ui/expert-heal-policy';
import { campaign010ExpertHealPolicy } from '../../campaign-010/ui/expert-heal-policy';
import type { ExpertHealPolicy } from '../domain/expert-heal';

export type ExpertHealPolicyMap = Readonly<Partial<Record<ActiveCampaignId, ExpertHealPolicy>>>;

export function resolveExpertHealPolicy(
  policies: ExpertHealPolicyMap,
  campaignId: string,
): ExpertHealPolicy | undefined {
  return isActiveCampaignId(campaignId) ? policies[campaignId] : undefined;
}

export const CAMPAIGN_EXPERT_HEAL_POLICIES: Readonly<Record<ActiveCampaignId, ExpertHealPolicy>> =
  Object.freeze({
    '001': campaign001ExpertHealPolicy,
    '002': campaign002ExpertHealPolicy,
    '003': campaign003ExpertHealPolicy,
    '004': campaign004ExpertHealPolicy,
    '005': campaign005ExpertHealPolicy,
    '006': campaign006ExpertHealPolicy,
    '007': campaign007ExpertHealPolicy,
    '008': campaign008ExpertHealPolicy,
    '010': campaign010ExpertHealPolicy,
  });

export function getCampaignExpertHealPolicy(campaignId: string): ExpertHealPolicy | undefined {
  return resolveExpertHealPolicy(CAMPAIGN_EXPERT_HEAL_POLICIES, campaignId);
}
