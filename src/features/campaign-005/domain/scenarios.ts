/** Static scenario order and Spanish labels transcribed from campaign 005 campaignData.json. */
export interface Campaign005ScenarioDefinition {
  key: string;
  name: string;
}

export const CAMPAIGN_005_SCENARIOS: readonly Campaign005ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Dientes de Sable' },
  { key: 'scenario2', name: 'Proyecto Despertar' },
  { key: 'scenario3', name: 'Molde Maestro' },
  { key: 'scenario4', name: 'Ataque a la Mansión' },
  { key: 'scenario5', name: 'Magneto' },
];

export const CAMPAIGN_005_SCENARIO_KEYS: readonly string[] = CAMPAIGN_005_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign005ScenarioKey(value: string): boolean {
  return CAMPAIGN_005_SCENARIO_KEYS.includes(value);
}

export function nextCampaign005ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_005_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || index === CAMPAIGN_005_SCENARIO_KEYS.length - 1) return undefined;
  return CAMPAIGN_005_SCENARIO_KEYS[index + 1];
}

export function campaign005ScenarioName(key: string): string | undefined {
  return CAMPAIGN_005_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}
