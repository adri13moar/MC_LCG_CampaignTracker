/** Static scenario order and Spanish labels transcribed from campaignData.json. */
export interface Campaign004ScenarioDefinition {
  key: string;
  name: string;
}

export const CAMPAIGN_004_SCENARIOS: readonly Campaign004ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Hombre de Arena' },
  { key: 'scenario2', name: 'Veneno' },
  { key: 'scenario3', name: 'Mysterio' },
  { key: 'scenario4', name: 'Los Seis Siniestros' },
  { key: 'scenario5', name: 'Duende Veneno' },
];

export const CAMPAIGN_004_SCENARIO_KEYS: readonly string[] = CAMPAIGN_004_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign004ScenarioKey(value: string): boolean {
  return CAMPAIGN_004_SCENARIO_KEYS.some((key) => key === value);
}

export function nextCampaign004ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_004_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return undefined;
  return CAMPAIGN_004_SCENARIO_KEYS[index + 1];
}

export function campaign004ScenarioName(key: string): string | undefined {
  return CAMPAIGN_004_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}
