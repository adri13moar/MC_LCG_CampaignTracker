import { CAMPAIGN_002_SCENARIOS } from '../../campaign-002/domain/scenarios';
import { CAMPAIGN_003_SCENARIOS } from '../../campaign-003/domain/scenarios';
import { CAMPAIGN_005_SCENARIOS } from '../../campaign-005/domain/scenarios';
import { CAMPAIGN_006_SCENARIOS } from '../../campaign-006/domain/catalogs';
import { CAMPAIGN_008_SCENARIOS } from '../../campaign-008/domain/catalogs';
import { CAMPAIGN_010_SCENARIOS } from '../../campaign-010/domain/catalogs';
import { CAMPAIGN_007_SCENARIOS } from '../../campaign-007/data/catalogs';
import { CAMPAIGN_004_SCENARIOS } from '../../campaign-004/domain/scenarios';
import { CAMPAIGN_001_SCENARIOS } from './campaign-001-scenarios';
import type { CampaignScenarioDefinition } from './campaign-001-scenarios';

export type ScenarioKeyIssue = {
  kind: 'MISSING_SCENARIO' | 'DUPLICATE_SCENARIO' | 'UNKNOWN_SCENARIO';
  key: string;
};

export function getCampaignScenarioDefinitions(
  campaignId: string,
): readonly CampaignScenarioDefinition[] | undefined {
  if (campaignId === '001') return CAMPAIGN_001_SCENARIOS;
  if (campaignId === '002') return CAMPAIGN_002_SCENARIOS;
  if (campaignId === '003') return CAMPAIGN_003_SCENARIOS;
  if (campaignId === '004') return CAMPAIGN_004_SCENARIOS;
  if (campaignId === '005') return CAMPAIGN_005_SCENARIOS;
  if (campaignId === '006') return CAMPAIGN_006_SCENARIOS;
  if (campaignId === '007') return CAMPAIGN_007_SCENARIOS;
  if (campaignId === '008') return CAMPAIGN_008_SCENARIOS;
  if (campaignId === '010') return CAMPAIGN_010_SCENARIOS;
  return undefined;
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
