/** Static campaign 010 scenarios, villains and Kingpin. */
export interface Campaign010ScenarioDefinition {
  key: string;
  scenarioId: 205 | 206 | 207 | 208 | 209;
  name: string;
}

export const CAMPAIGN_010_SCENARIOS: readonly Campaign010ScenarioDefinition[] = [
  { key: 'scenario205', scenarioId: 205, name: 'Robo al Museo de Arte' },
  { key: 'scenario206', scenarioId: 206, name: 'La huida' },
  { key: 'scenario207', scenarioId: 207, name: 'Red de extorsión' },
  { key: 'scenario208', scenarioId: 208, name: 'Fuga de La Balsa' },
  { key: 'scenario209', scenarioId: 209, name: '¡Paren las rotativas!' },
];

export const CAMPAIGN_010_SCENARIO_KEYS: readonly string[] = CAMPAIGN_010_SCENARIOS.map(
  (scenario) => scenario.key,
);

export type VillainMode = 'ORDER' | 'RANDOM';

export type Villain = 'HAMMERHEAD' | 'BULLSEYE' | 'ELECTRO' | 'PURPLE_MAN' | 'TYPHOID_MARY';

export interface VillainDefinition {
  villain: Villain;
  spanishName: string;
}

/** Rulebook order for ORDER mode. */
export const VILLAINS: readonly VillainDefinition[] = [
  { villain: 'HAMMERHEAD', spanishName: 'Cabeza de Martillo' },
  { villain: 'BULLSEYE', spanishName: 'Bullseye' },
  { villain: 'ELECTRO', spanishName: 'Electro' },
  { villain: 'PURPLE_MAN', spanishName: 'Hombre Púrpura' },
  { villain: 'TYPHOID_MARY', spanishName: 'María Tifoidea' },
];

export const VILLAIN_KEYS: readonly Villain[] = VILLAINS.map((entry) => entry.villain);

export function villainSpanishName(villain: Villain): string | undefined {
  return VILLAINS.find((entry) => entry.villain === villain)?.spanishName;
}

export function scenarioDefinition(key: string): Campaign010ScenarioDefinition | undefined {
  return CAMPAIGN_010_SCENARIOS.find((scenario) => scenario.key === key);
}
