import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { PlayerRole } from './roles';

export type FuturePastCard =
  | 'NIMROD'
  | 'BASTION'
  | 'NIMROD_GATE'
  | 'BASTIONS_MACHINATIONS'
  | 'NANOSENTINEL_TECH';

export type CapturedAlly = 'CANNONBALL' | 'BOOM_BOOM' | 'RICTOR' | 'WOLFSBANE';

export interface Campaign005PlayerFields {
  role?: PlayerRole;
  roleAspects?: string[];
  roleUpgradesUsed?: Record<number, number[]>;
}

export interface ScenarioDefeatTrack {
  scaredPoliceDefeated?: boolean;
  enemyOfMyEnemyDefeated?: boolean;
  locatePrisonersDefeated?: boolean;
  surpriseAttackDefeated?: boolean;
  magnetoFortressDefeated?: boolean;
}

export interface FuturePastVictoryDisplay {
  nimrodInVictoryDisplay?: boolean;
  bastionInVictoryDisplay?: boolean;
  nimrodGateInVictoryDisplay?: boolean;
  bastionsMachinationsInVictoryDisplay?: boolean;
  nanosentinelTechInVictoryDisplay?: boolean;
}

export interface JubileeState {
  scenario2InPlay?: boolean;
  scenario3InPlay?: boolean;
  scenario3Removed?: boolean;
  scenario4InPlay?: boolean;
  scenario4Removed?: boolean;
}

export interface CapturedAlliesTrack {
  scenario2CapturedAllies?: CapturedAlly[];
  scenario3RemovedAllies?: string;
}

export interface Campaign005RunFields {
  scenarioDefeats?: ScenarioDefeatTrack;
  /**
   * Future Past cards recorded in each scenario's encounter deck.
   * Scenarios 1-4 only; scenario 5 consumes the recorded cards but adds no new record.
   * Legacy runs stored a single card per scenario; readers normalize that to a one-element array.
   */
  futurePastEncounterDeck?: Partial<Record<number, FuturePastCard[] | FuturePastCard>>;
  futurePastVictoryDisplay?: FuturePastVictoryDisplay;
  jubileeState?: JubileeState;
  capturedAllies?: CapturedAlliesTrack;
}

export interface ScenarioDefeatDefinition {
  scenario: string;
  field: keyof ScenarioDefeatTrack;
  label: string;
}

export const CAMPAIGN_005_DEFEATS: readonly ScenarioDefeatDefinition[] = [
  { scenario: 'scenario1', field: 'scaredPoliceDefeated', label: 'Policías asustados Derrotado' },
  { scenario: 'scenario2', field: 'enemyOfMyEnemyDefeated', label: 'El enemigo de mi enemigo Derrotado' },
  { scenario: 'scenario3', field: 'locatePrisonersDefeated', label: 'Localizar a los prisioneros Derrotado' },
  { scenario: 'scenario4', field: 'surpriseAttackDefeated', label: 'Ataque sorpresa Derrotado' },
  { scenario: 'scenario5', field: 'magnetoFortressDefeated', label: 'Fortaleza de Magneto Derrotado' },
];

export interface VictoryDisplayDefinition {
  field: keyof FuturePastVictoryDisplay;
  card: FuturePastCard;
  label: string;
}

export const CAMPAIGN_005_VICTORY_DISPLAY: readonly VictoryDisplayDefinition[] = [
  { field: 'nimrodInVictoryDisplay', card: 'NIMROD', label: 'Nimrod en la zona de victoria' },
  { field: 'bastionInVictoryDisplay', card: 'BASTION', label: 'Bastión en la zona de victoria' },
  { field: 'nimrodGateInVictoryDisplay', card: 'NIMROD_GATE', label: 'Portal de Nimrod en la zona de victoria' },
  {
    field: 'bastionsMachinationsInVictoryDisplay',
    card: 'BASTIONS_MACHINATIONS',
    label: 'Las maquinaciones de Bastión en la zona de victoria',
  },
  {
    field: 'nanosentinelTechInVictoryDisplay',
    card: 'NANOSENTINEL_TECH',
    label: 'Tecnología de Nanocentinela en la zona de victoria',
  },
];

export function readScenarioDefeats(run: Campaign005RunFields): Required<ScenarioDefeatTrack> {
  return {
    scaredPoliceDefeated: run.scenarioDefeats?.scaredPoliceDefeated ?? false,
    enemyOfMyEnemyDefeated: run.scenarioDefeats?.enemyOfMyEnemyDefeated ?? false,
    locatePrisonersDefeated: run.scenarioDefeats?.locatePrisonersDefeated ?? false,
    surpriseAttackDefeated: run.scenarioDefeats?.surpriseAttackDefeated ?? false,
    magnetoFortressDefeated: run.scenarioDefeats?.magnetoFortressDefeated ?? false,
  };
}

export function readFuturePastAssignments(
  run: Campaign005RunFields,
  scenarioNumber: number,
): FuturePastCard[] {
  const value = run.futurePastEncounterDeck?.[scenarioNumber];
  if (value === undefined) return [];
  return Array.isArray(value) ? [...value] : [value];
}

export function readFuturePastVictoryDisplay(
  run: Campaign005RunFields,
): Required<FuturePastVictoryDisplay> {
  return {
    nimrodInVictoryDisplay: run.futurePastVictoryDisplay?.nimrodInVictoryDisplay ?? false,
    bastionInVictoryDisplay: run.futurePastVictoryDisplay?.bastionInVictoryDisplay ?? false,
    nimrodGateInVictoryDisplay: run.futurePastVictoryDisplay?.nimrodGateInVictoryDisplay ?? false,
    bastionsMachinationsInVictoryDisplay:
      run.futurePastVictoryDisplay?.bastionsMachinationsInVictoryDisplay ?? false,
    nanosentinelTechInVictoryDisplay:
      run.futurePastVictoryDisplay?.nanosentinelTechInVictoryDisplay ?? false,
  };
}

export function readJubileeState(run: Campaign005RunFields): Required<JubileeState> {
  return {
    scenario2InPlay: run.jubileeState?.scenario2InPlay ?? false,
    scenario3InPlay: run.jubileeState?.scenario3InPlay ?? false,
    scenario3Removed: run.jubileeState?.scenario3Removed ?? false,
    scenario4InPlay: run.jubileeState?.scenario4InPlay ?? false,
    scenario4Removed: run.jubileeState?.scenario4Removed ?? false,
  };
}

export function readCapturedAllies(run: Campaign005RunFields): {
  scenario2CapturedAllies: CapturedAlly[];
  scenario3RemovedAllies: string;
} {
  return {
    scenario2CapturedAllies: [...(run.capturedAllies?.scenario2CapturedAllies ?? [])],
    scenario3RemovedAllies: run.capturedAllies?.scenario3RemovedAllies ?? '',
  };
}

export function readRoleUpgradesForScenario(
  player: PlayerData,
  scenarioNumber: number,
): number[] {
  return [...(player.roleUpgradesUsed?.[scenarioNumber] ?? [])];
}

export function roleOf(player: PlayerData): PlayerRole | undefined {
  return player.role;
}

/** Whether the run carries any 005 campaign field (used by tests and previews). */
export function hasCampaign005Data(run: CampaignRun): boolean {
  return (
    run.scenarioDefeats !== undefined ||
    run.futurePastEncounterDeck !== undefined ||
    run.futurePastVictoryDisplay !== undefined ||
    run.jubileeState !== undefined ||
    run.capturedAllies !== undefined ||
    run.players.some((player) => player.role !== undefined)
  );
}
