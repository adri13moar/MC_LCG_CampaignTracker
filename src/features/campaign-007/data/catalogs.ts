/** Static campaign 007 labels transcribed from the versioned source JSON files. */

export type SideMissionKey =
  | 'SEATTLE_CORE'
  | 'EVACUATE'
  | 'SEA_WALL'
  | 'MISSING_MUTANTS'
  | 'PROTECT_PROFESSOR';

export type OverseerKey =
  | 'MISTER_SINISTER'
  | 'SHADOW_KING'
  | 'ABYSS'
  | 'SUGAR_MAN'
  | 'MIKHAIL_RASPUTIN';

export interface SideMissionDefinition {
  missionKey: SideMissionKey;
  spanishName: string;
  englishName: string;
  setNumber: number;
}

export const SIDE_MISSIONS: readonly SideMissionDefinition[] = [
  {
    missionKey: 'SEATTLE_CORE',
    spanishName: 'Liberar el Núcleo de Seattle',
    englishName: 'Liberate the Seattle Core',
    setNumber: 1,
  },
  {
    missionKey: 'EVACUATE',
    spanishName: 'Evacuar a los supervivientes',
    englishName: 'Evacuate Survivors',
    setNumber: 2,
  },
  {
    missionKey: 'SEA_WALL',
    spanishName: 'Sabotear la Muralla Marina',
    englishName: 'Sabotage the Sea Wall',
    setNumber: 3,
  },
  {
    missionKey: 'MISSING_MUTANTS',
    spanishName: 'Encontrar a los mutantes desaparecidos',
    englishName: 'Find Lost Mutants',
    setNumber: 4,
  },
  {
    missionKey: 'PROTECT_PROFESSOR',
    spanishName: 'Proteger al Profesor',
    englishName: 'Protect the Professor',
    setNumber: 5,
  },
] as const;

export const SIDE_MISSION_KEYS: readonly SideMissionKey[] = SIDE_MISSIONS.map(
  (mission) => mission.missionKey,
);

export const REGULAR_MISSION_KEYS: readonly SideMissionKey[] = SIDE_MISSIONS.filter(
  (mission) => mission.missionKey !== 'PROTECT_PROFESSOR',
).map((mission) => mission.missionKey);

export const PROFESSOR_MISSION_KEY: SideMissionKey = 'PROTECT_PROFESSOR';

export interface OverseerDefinition {
  overseerKey: OverseerKey;
  spanishName: string;
  englishName: string;
  setNumber: number;
}

export const OVERSEERS: readonly OverseerDefinition[] = [
  {
    overseerKey: 'MISTER_SINISTER',
    spanishName: 'Mister Siniestro',
    englishName: 'Mister Sinister',
    setNumber: 1,
  },
  {
    overseerKey: 'SHADOW_KING',
    spanishName: 'El Rey Sombra',
    englishName: 'The Shadow King',
    setNumber: 2,
  },
  {
    overseerKey: 'ABYSS',
    spanishName: 'Abismo',
    englishName: 'Abyss',
    setNumber: 3,
  },
  {
    overseerKey: 'SUGAR_MAN',
    spanishName: 'Hombre de Azúcar',
    englishName: 'Sugar Man',
    setNumber: 4,
  },
  {
    overseerKey: 'MIKHAIL_RASPUTIN',
    spanishName: 'Mikhail Rasputin',
    englishName: 'Mikhail Rasputin',
    setNumber: 5,
  },
] as const;

export const OVERSEER_KEYS: readonly OverseerKey[] = OVERSEERS.map(
  (overseer) => overseer.overseerKey,
);

export interface Campaign007ScenarioDefinition {
  key: string;
  scenarioNumber: number;
  name: string;
}

export const CAMPAIGN_007_SCENARIOS: readonly Campaign007ScenarioDefinition[] = [
  { key: 'scenario1', scenarioNumber: 1, name: 'Unus' },
  { key: 'scenario2', scenarioNumber: 2, name: 'Cuatro Jinetes' },
  { key: 'scenario3', scenarioNumber: 3, name: 'Apocalipsis' },
  { key: 'scenario4', scenarioNumber: 4, name: 'Bestia Oscura' },
  { key: 'scenario5', scenarioNumber: 5, name: 'En Sabah Nur' },
] as const;

export const CAMPAIGN_007_SCENARIO_KEYS: readonly string[] = CAMPAIGN_007_SCENARIOS.map(
  (scenario) => scenario.key,
);

export function campaign007ScenarioDefinition(
  key: string,
): Campaign007ScenarioDefinition | undefined {
  return CAMPAIGN_007_SCENARIOS.find((scenario) => scenario.key === key);
}

export function sideMissionDefinition(
  missionKey: SideMissionKey,
): SideMissionDefinition | undefined {
  return SIDE_MISSIONS.find((mission) => mission.missionKey === missionKey);
}

export function overseerDefinition(overseerKey: OverseerKey): OverseerDefinition | undefined {
  return OVERSEERS.find((overseer) => overseer.overseerKey === overseerKey);
}
