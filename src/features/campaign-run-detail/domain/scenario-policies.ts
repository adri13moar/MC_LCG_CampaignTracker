/** Campaign-specific result rules layered on the shared scenario progression. */
export interface CampaignScenarioPolicy {
  allowNormalFinalDefeat: boolean;
  allowsRetry: boolean;
}

const STRICT_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: false,
  allowsRetry: false,
});

const PERMISSIVE_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: true,
  allowsRetry: true,
});

/**
 * Campaigns whose final scenario behaves like campaign 004: a Normal defeat is
 * retryable and an Expert defeat loses the campaign.
 */
const PERMISSIVE_CAMPAIGNS: readonly string[] = ['002', '004'];

export function campaignScenarioPolicy(campaignId: string): CampaignScenarioPolicy {
  return PERMISSIVE_CAMPAIGNS.includes(campaignId) ? PERMISSIVE_POLICY : STRICT_POLICY;
}
