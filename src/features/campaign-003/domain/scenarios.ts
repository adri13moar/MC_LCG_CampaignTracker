/** Static scenario order and Spanish labels transcribed from campaign 003 campaignData.json. */
export interface Campaign003ScenarioDefinition {
  key: string;
  name: string;
}

export const CAMPAIGN_003_SCENARIOS: readonly Campaign003ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Fauces Negras' },
  { key: 'scenario2', name: 'Defender la Torre' },
  { key: 'scenario3', name: 'Thanos' },
  { key: 'scenario4', name: 'Hela' },
  { key: 'scenario5', name: 'Loki' },
];

export const CAMPAIGN_003_SCENARIO_KEYS: readonly string[] = CAMPAIGN_003_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign003ScenarioKey(value: string): boolean {
  return CAMPAIGN_003_SCENARIO_KEYS.includes(value);
}

export function nextCampaign003ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_003_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || index === CAMPAIGN_003_SCENARIO_KEYS.length - 1) return undefined;
  return CAMPAIGN_003_SCENARIO_KEYS[index + 1];
}

export function campaign003ScenarioName(key: string): string | undefined {
  return CAMPAIGN_003_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}
