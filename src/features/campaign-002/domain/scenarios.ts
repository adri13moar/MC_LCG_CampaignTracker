/** Static scenario order and Spanish labels transcribed from campaignData.json. */
export interface Campaign002ScenarioDefinition {
  key: string;
  name: string;
}

export const CAMPAIGN_002_SCENARIOS: readonly Campaign002ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Hermandad de los Badoon' },
  { key: 'scenario2', name: 'Infiltrados en el museo' },
  { key: 'scenario3', name: 'Huida del museo' },
  { key: 'scenario4', name: 'Nébula' },
  { key: 'scenario5', name: 'Ronan el Acusador' },
];

export const CAMPAIGN_002_SCENARIO_KEYS: readonly string[] = CAMPAIGN_002_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign002ScenarioKey(value: string): boolean {
  return CAMPAIGN_002_SCENARIO_KEYS.some((key) => key === value);
}

export function nextCampaign002ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_002_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return undefined;
  return CAMPAIGN_002_SCENARIO_KEYS[index + 1];
}

export function campaign002ScenarioName(key: string): string | undefined {
  return CAMPAIGN_002_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}
