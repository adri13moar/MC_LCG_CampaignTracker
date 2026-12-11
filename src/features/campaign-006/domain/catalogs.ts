/** Static campaign 006 order, Marauder pool and player side-scheme table. */
export interface Campaign006ScenarioDefinition {
  key: string;
  name: string;
}

export const CAMPAIGN_006_SCENARIOS: readonly Campaign006ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Asedio Morlock' },
  { key: 'scenario2', name: 'A la Fuga' },
  { key: 'scenario3', name: 'Juggernaut' },
  { key: 'scenario4', name: 'Mister Siniestro' },
  { key: 'scenario5', name: 'Dyscordia' },
];

export const CAMPAIGN_006_SCENARIO_KEYS: readonly string[] = CAMPAIGN_006_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function isCampaign006ScenarioKey(value: string): boolean {
  return CAMPAIGN_006_SCENARIO_KEYS.includes(value);
}

export function nextCampaign006ScenarioKey(key: string): string | undefined {
  const index = CAMPAIGN_006_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || index === CAMPAIGN_006_SCENARIO_KEYS.length - 1) return undefined;
  return CAMPAIGN_006_SCENARIO_KEYS[index + 1];
}

export function campaign006ScenarioName(key: string): string | undefined {
  return CAMPAIGN_006_SCENARIOS.find((scenario) => scenario.key === key)?.name;
}

export type Marauder =
  | 'ARCLIGHT'
  | 'BLOCKBUSTER'
  | 'CHIMERA'
  | 'GREY_CROW'
  | 'HARPOON'
  | 'RIPTIDE'
  | 'VERTIGO';

export interface MarauderDefinition {
  marauder: Marauder;
  spanishName: string;
}

export const MARAUDERS: readonly MarauderDefinition[] = [
  { marauder: 'ARCLIGHT', spanishName: 'Arco Voltaico' },
  { marauder: 'BLOCKBUSTER', spanishName: 'Demoledor' },
  { marauder: 'CHIMERA', spanishName: 'Quimera' },
  { marauder: 'GREY_CROW', spanishName: 'Cuervo Gris' },
  { marauder: 'HARPOON', spanishName: 'Arpón' },
  { marauder: 'RIPTIDE', spanishName: 'Marea' },
  { marauder: 'VERTIGO', spanishName: 'Vértigo' },
];

export const MARAUDER_KEYS: readonly Marauder[] = MARAUDERS.map((entry) => entry.marauder);

export function marauderSpanishName(marauder: Marauder): string | undefined {
  return MARAUDERS.find((entry) => entry.marauder === marauder)?.spanishName;
}

export type PlayerSideSchemeKey =
  | 'GATHER_THE_TEAM'
  | 'ESTABLISH_SAFE_HAVEN'
  | 'GEAR_UP'
  | 'MISSION_PREP'
  | 'PRACTICE_MANEUVERS'
  | 'PREPARE_DEFENSES';

export interface PlayerSideSchemeDefinition {
  schemeKey: PlayerSideSchemeKey;
  schemeName: string;
  encounterCard: string;
  environment: string;
}

export const PLAYER_SIDE_SCHEMES: readonly PlayerSideSchemeDefinition[] = [
  {
    schemeKey: 'GATHER_THE_TEAM',
    schemeName: 'Reunir al equipo',
    encounterCard: 'Malicia',
    environment: 'Equipo reunido',
  },
  {
    schemeKey: 'ESTABLISH_SAFE_HAVEN',
    schemeName: 'Establecer un refugio seguro',
    encounterCard: 'Desvanecedor',
    environment: 'Refugio seguro establecido',
  },
  {
    schemeKey: 'GEAR_UP',
    schemeName: 'Pertrecharse',
    encounterCard: 'Sobrecargado',
    environment: 'Pertrechados',
  },
  {
    schemeKey: 'MISSION_PREP',
    schemeName: 'Preparativos para la misión',
    encounterCard: 'Disruptor',
    environment: 'Preparados para la misión',
  },
  {
    schemeKey: 'PRACTICE_MANEUVERS',
    schemeName: 'Practicar maniobras',
    encounterCard: 'Lady Mente Maestra',
    environment: 'Maniobras practicadas',
  },
  {
    schemeKey: 'PREPARE_DEFENSES',
    schemeName: 'Preparar las defensas',
    encounterCard: 'Bajo presión',
    environment: 'Defensas preparadas',
  },
];

export const PLAYER_SIDE_SCHEME_KEYS: readonly PlayerSideSchemeKey[] = PLAYER_SIDE_SCHEMES.map(
  (entry) => entry.schemeKey,
);
