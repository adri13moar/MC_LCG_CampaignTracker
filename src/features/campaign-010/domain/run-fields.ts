import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_010_SCENARIO_KEYS, VILLAIN_KEYS } from './catalogs';
import type { Villain, VillainMode } from './catalogs';

export type ScenarioAttemptState = 'NONE' | 'ATTEMPT_1' | 'ATTEMPT_2' | 'FAILED';
export type RemovedCardType = 'ALLY' | 'SUPPORT';

export interface RemovedCard {
  type: RemovedCardType;
  name: string;
}

export interface Campaign010RunFields {
  villainMode?: VillainMode;
  kingpin?: { isDefeated?: boolean };
  removedCards?: RemovedCard[];
  trustEstablished?: boolean;
  maryDefeated?: boolean;
}

export interface Campaign010PlayerFields {
  heroeRec?: number;
}

export function readHeroeRec(player: Campaign010PlayerFields): number | undefined {
  const value = player.heroeRec;
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
}

export interface Campaign010ScenarioFields {
  scenarioId?: number;
  isCompleted?: boolean;
  assignedVillain?: Villain | null;
  attemptState?: ScenarioAttemptState;
}

const VILLAINS = new Set(VILLAIN_KEYS);

export function readVillainMode(run: Campaign010RunFields): VillainMode {
  return run.villainMode === 'RANDOM' ? 'RANDOM' : 'ORDER';
}

export function readScenario(run: CampaignRun, key: string): {
  isCompleted: boolean;
  assignedVillain: Villain | null;
  attemptState: ScenarioAttemptState;
} {
  const entry = run.scenarios[key];
  const state = entry?.attemptState;
  const attemptState =
    state === 'ATTEMPT_1' || state === 'ATTEMPT_2' || state === 'FAILED' ? state : 'NONE';
  const villain = entry?.assignedVillain;
  return {
    isCompleted: entry?.isCompleted === true,
    assignedVillain:
      typeof villain === 'string' && VILLAINS.has(villain as never) ? (villain as Villain) : null,
    attemptState,
  };
}

export function readScenarioStates(run: CampaignRun): Record<string, ReturnType<typeof readScenario>> {
  return Object.fromEntries(CAMPAIGN_010_SCENARIO_KEYS.map((key) => [key, readScenario(run, key)]));
}

export function assignedVillains(run: CampaignRun): Villain[] {
  return CAMPAIGN_010_SCENARIO_KEYS.map((key) => readScenario(run, key).assignedVillain).filter(
    (villain): villain is Villain => villain !== null,
  );
}

export function freeVillains(run: CampaignRun): Villain[] {
  const taken = new Set(assignedVillains(run));
  return VILLAIN_KEYS.filter((villain) => !taken.has(villain));
}

export function readKingpinDefeated(run: Campaign010RunFields): boolean {
  return run.kingpin?.isDefeated === true;
}

export function kingpinUnlocked(run: CampaignRun): boolean {
  return CAMPAIGN_010_SCENARIO_KEYS.every((key) => {
    const state = readScenario(run, key);
    return state.isCompleted || state.attemptState === 'FAILED';
  });
}

export function readRemovedCards(run: Campaign010RunFields): RemovedCard[] {
  return (run.removedCards ?? []).map((card) => ({ ...card }));
}

export function readTrustEstablished(run: Campaign010RunFields): boolean {
  return run.trustEstablished === true;
}

export function readMaryDefeated(run: Campaign010RunFields): boolean {
  return run.maryDefeated === true;
}
