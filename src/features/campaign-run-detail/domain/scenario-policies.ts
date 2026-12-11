/** Campaign-specific result rules layered on the shared scenario progression. */
export interface CampaignScenarioPolicy {
  allowNormalFinalDefeat: boolean;
  allowsRetry: boolean;
  losesOnExpertFinalDefeat: boolean;
}

const STRICT_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: false,
  allowsRetry: false,
  losesOnExpertFinalDefeat: true,
});

const PERMISSIVE_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: true,
  allowsRetry: true,
  losesOnExpertFinalDefeat: true,
});

/** Campaign 003 defines no defeat condition: an Expert final loss is a retryable failure. */
const RETRYABLE_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: true,
  allowsRetry: true,
  losesOnExpertFinalDefeat: false,
});

/** Campaign 007 ends on scenario 5 in both difficulties; a final loss is not retryable. */
const CAMPAIGN_007_POLICY: CampaignScenarioPolicy = Object.freeze({
  allowNormalFinalDefeat: true,
  allowsRetry: false,
  losesOnExpertFinalDefeat: true,
});

const POLICIES: Readonly<Record<string, CampaignScenarioPolicy>> = Object.freeze({
  '002': PERMISSIVE_POLICY,
  '003': RETRYABLE_POLICY,
  '004': PERMISSIVE_POLICY,
  '007': CAMPAIGN_007_POLICY,
  '008': PERMISSIVE_POLICY,
});

export function campaignScenarioPolicy(campaignId: string): CampaignScenarioPolicy {
  return POLICIES[campaignId] ?? STRICT_POLICY;
}
