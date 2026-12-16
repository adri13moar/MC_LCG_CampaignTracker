/** Static scenario order and Spanish labels for campaign 001. */
import type { CampaignScenarioDefinition } from '../../campaign-registry/domain/campaign-scenarios';

export type { CampaignScenarioDefinition };

export const CAMPAIGN_001_SCENARIOS: readonly CampaignScenarioDefinition[] = [
  { key: 'scenario1', name: 'Calavera' },
  { key: 'scenario2', name: 'Hombre Absorbente' },
  { key: 'scenario3', name: 'Supervisor' },
  { key: 'scenario4', name: 'Arnim Zola' },
  { key: 'scenario5', name: 'Cráneo Rojo' },
];

export const CAMPAIGN_001_SCENARIO_KEYS: readonly string[] = CAMPAIGN_001_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign001ScenarioKey(value: string): boolean {
  return CAMPAIGN_001_SCENARIO_KEYS.some((key) => key === value);
}

export function nextCampaign001ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_001_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return undefined;
  return CAMPAIGN_001_SCENARIO_KEYS[index + 1];
}

export function campaign001ScenarioName(key: string): string | undefined {
  return CAMPAIGN_001_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}
