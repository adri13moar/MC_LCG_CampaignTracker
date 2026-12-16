import { CAMPAIGN_001_SCENARIOS } from '../../campaign-001/domain/scenarios';
import { CAMPAIGN_002_SCENARIOS } from '../../campaign-002/domain/scenarios';
import { CAMPAIGN_003_SCENARIOS } from '../../campaign-003/domain/scenarios';
import { CAMPAIGN_004_SCENARIOS } from '../../campaign-004/domain/scenarios';
import { CAMPAIGN_005_SCENARIOS } from '../../campaign-005/domain/scenarios';
import { CAMPAIGN_006_SCENARIOS } from '../../campaign-006/domain/catalogs';
import { CAMPAIGN_007_SCENARIOS } from '../../campaign-007/data/catalogs';
import { CAMPAIGN_008_SCENARIOS } from '../../campaign-008/domain/catalogs';
import { CAMPAIGN_010_SCENARIOS } from '../../campaign-010/domain/catalogs';
import { isActiveCampaignId } from './campaign-ids';
import type { ActiveCampaignId } from './campaign-ids';

export interface CampaignScenarioDefinition {
  key: string;
  name: string;
}

export type ScenarioKeyIssue = {
  kind: 'MISSING_SCENARIO' | 'DUPLICATE_SCENARIO' | 'UNKNOWN_SCENARIO';
  key: string;
};

const CAMPAIGN_SCENARIOS: Readonly<Record<ActiveCampaignId, readonly CampaignScenarioDefinition[]>> =
  Object.freeze({
    '001': CAMPAIGN_001_SCENARIOS,
    '002': CAMPAIGN_002_SCENARIOS,
    '003': CAMPAIGN_003_SCENARIOS,
    '004': CAMPAIGN_004_SCENARIOS,
    '005': CAMPAIGN_005_SCENARIOS,
    '006': CAMPAIGN_006_SCENARIOS,
    '007': CAMPAIGN_007_SCENARIOS,
    '008': CAMPAIGN_008_SCENARIOS,
    '010': CAMPAIGN_010_SCENARIOS,
  });

export function getCampaignScenarioDefinitions(
  campaignId: string,
): readonly CampaignScenarioDefinition[] | undefined {
  if (!isActiveCampaignId(campaignId)) return undefined;
  return CAMPAIGN_SCENARIOS[campaignId];
}

export function findScenarioKeyIssue(
  campaignId: string,
  storedKeys: readonly string[],
): ScenarioKeyIssue | undefined {
  const definitions = getCampaignScenarioDefinitions(campaignId);
  if (definitions === undefined) return undefined;

  const expectedKeys = new Set(definitions.map((scenario) => scenario.key));
  const storedKeySet = new Set<string>();
  for (const key of storedKeys) {
    if (storedKeySet.has(key)) return { kind: 'DUPLICATE_SCENARIO', key };
    storedKeySet.add(key);
    if (!expectedKeys.has(key)) return { kind: 'UNKNOWN_SCENARIO', key };
  }

  const missing = definitions.find((scenario) => !storedKeySet.has(scenario.key));
  return missing === undefined ? undefined : { kind: 'MISSING_SCENARIO', key: missing.key };
}
