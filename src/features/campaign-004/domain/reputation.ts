import { milestonesAtLevel } from '../data/catalogs';
import type { ReputationMilestone } from '../data/catalogs';
import { removeOsbornTechAboveTrack } from './osborn-tech';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { Campaign004ScenarioFields, ScenarioReputationCalculator } from './run-fields';
import { createDefaultReputationCalculator, readReputationCalculator } from './run-fields';

export type ReputationConditionKey = Exclude<keyof ScenarioReputationCalculator, 'victoryPoints'>;

export type Campaign004MutationError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_CURRENT'
  | 'SCENARIO_NOT_FAILED'
  | 'INVALID_VICTORY_POINTS'
  | 'UNKNOWN_COMMUNITY_CARD'
  | 'COMMUNITY_CARD_UNAVAILABLE'
  | 'COMMUNITY_CATALOG_UNAVAILABLE'
  | 'INVALID_NIGHTMARE_COUNT'
  | 'UNKNOWN_VILLAIN'
  | 'VILLAIN_ALREADY_SELECTED'
  | 'VILLAIN_LIMIT_REACHED'
  | 'INVALID_FINAL_SCORE'
  | 'UNKNOWN_PLAYER'
  | 'SHIELD_TECH_LOCKED'
  | 'SHIELD_CARD_UNAVAILABLE'
  | 'NO_OSBORN_THRESHOLD_PENDING'
  | 'UNKNOWN_OSBORN_CARD'
  | 'OSBORN_CARD_ALREADY_ADDED'
  | 'OSBORN_CATALOG_UNAVAILABLE'
  | 'FAILED_NOT_ALLOWED'
  | 'UNKNOWN_HERO'
  | 'INVALID_HP'
  | 'NO_SCENARIO_TO_RESET'
  | 'NO_SCENARIO_TO_START'
  | 'SCENARIO_ALREADY_CURRENT'
  | 'ASSET_LOCKED'
  | 'ASSET_TOO_LONG';

export type Campaign004MutationResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: Campaign004MutationError };

const TRACK_SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4'] as const;
const CONDITION_KEYS = [
  'noMinionsInPlay',
  'noSideSchemesInPlay',
  'noMainSchemeThreat',
  'under18AccelerationTokens',
  'noHeroDefeated',
] as const;

export function calculateScenarioReputation(scenario: Campaign004ScenarioFields): number {
  const calculator = readReputationCalculator(scenario);
  return CONDITION_KEYS.reduce(
    (total, key) => total + (calculator[key] ? 1 : 0),
    calculator.victoryPoints,
  );
}

export function deriveReputationTrack(run: CampaignRun): number {
  if (run.campaignId !== '004') return 0;
  return TRACK_SCENARIO_KEYS.reduce((total, key) => {
    const scenario = run.scenarios[key];
    return scenario?.status === 'SUCCESSFUL'
      ? total + calculateScenarioReputation(scenario)
      : total;
  }, 0);
}

export function capReputationTrack(value: number): number {
  return Math.min(25, Math.max(0, value));
}

function calculatorEditError(run: CampaignRun, scenarioKey: string): Campaign004MutationError | undefined {
  if (run.status !== 'IN_PROGRESS') return 'RUN_NOT_IN_PROGRESS';
  if (!TRACK_SCENARIO_KEYS.some((key) => key === scenarioKey)) return 'UNKNOWN_SCENARIO';
  return run.scenarios[scenarioKey]?.status === 'CURRENT' ? undefined : 'SCENARIO_NOT_CURRENT';
}

function writeCalculator(
  run: CampaignRun,
  scenarioKey: string,
  update: (calculator: ScenarioReputationCalculator) => void,
): Campaign004MutationResult {
  const cloned = structuredClone(run);
  const calculator = readReputationCalculator(cloned.scenarios[scenarioKey]);
  update(calculator);
  cloned.scenarios[scenarioKey].reputationCalculator = calculator;
  return { ok: true, run: cloned };
}

export function setVictoryPoints(
  run: CampaignRun,
  scenarioKey: string,
  value: number,
): Campaign004MutationResult {
  const error = calculatorEditError(run, scenarioKey);
  if (error !== undefined) return { ok: false, error };
  if (!Number.isInteger(value) || value < 0) return { ok: false, error: 'INVALID_VICTORY_POINTS' };
  return writeCalculator(run, scenarioKey, (calculator) => {
    calculator.victoryPoints = value;
  });
}

export function setReputationCondition(
  run: CampaignRun,
  scenarioKey: string,
  condition: ReputationConditionKey,
  value: boolean,
): Campaign004MutationResult {
  const error = calculatorEditError(run, scenarioKey);
  if (error !== undefined) return { ok: false, error };
  return writeCalculator(run, scenarioKey, (calculator) => {
    calculator[condition] = value;
  });
}

export function resetScenarioCalculator(
  run: CampaignRun,
  scenarioKey: string,
): Campaign004MutationResult {
  const error = calculatorEditError(run, scenarioKey);
  if (error !== undefined) return { ok: false, error };
  const cloned = structuredClone(run);
  cloned.scenarios[scenarioKey].reputationCalculator = createDefaultReputationCalculator();
  return { ok: true, run: cloned };
}

export interface ReputationMilestoneEvent {
  level: number;
  direction: 'UNLOCK' | 'REVERSE';
  milestones: readonly ReputationMilestone[];
  warnings: string[];
}

export interface ReputationTransition {
  run: CampaignRun;
  previousTrack: number;
  track: number;
  events: ReputationMilestoneEvent[];
}

const MILESTONE_LEVELS = [1, 5, 9, 13, 17, 21, 25] as const;
const OSBORN_LEVELS = [1, 13, 21] as const;

export function applyReputationTransition(
  previousRun: CampaignRun,
  nextRun: CampaignRun,
): ReputationTransition {
  const previousTrack = deriveReputationTrack(previousRun);
  const track = deriveReputationTrack(nextRun);
  const previousCapped = capReputationTrack(previousTrack);
  const nextCapped = capReputationTrack(track);
  if (previousCapped === nextCapped) {
    return { run: nextRun, previousTrack, track, events: [] };
  }

  const direction = nextCapped > previousCapped ? 'UNLOCK' : 'REVERSE';
  const levels = MILESTONE_LEVELS.filter((level) =>
    direction === 'UNLOCK'
      ? previousCapped < level && nextCapped >= level
      : previousCapped >= level && nextCapped < level,
  );
  const events: ReputationMilestoneEvent[] = levels.map((level) => ({
    level,
    direction,
    milestones: milestonesAtLevel(level),
    warnings: [],
  }));

  let run = structuredClone(nextRun);
  if (direction === 'REVERSE') {
    for (const event of events) {
      if (event.level === 9 && run.players.some((player) => player.advantageAspectCard !== undefined)) {
        for (const player of run.players) delete player.advantageAspectCard;
        event.warnings.push('Retira del mazo las copias de las cartas anotadas en «Aspecto de ventaja».');
      }
      if (event.level === 17 && run.players.some((player) => player.planningAheadCard !== undefined)) {
        for (const player of run.players) delete player.planningAheadCard;
        event.warnings.push('Retira del mazo la carta anotada en «Planificación preventiva».');
      }
      if (event.level === 13 && run.players.some((player) => player.shieldTech?.isUpgraded)) {
        event.warnings.push('Devuelve las Mejoras de Tecnología de S.H.I.E.L.D. a su cara normal.');
      }
      if (event.level === 1 && run.players.some((player) => player.shieldTech !== undefined)) {
        event.warnings.push('Retira las Mejoras de Tecnología de S.H.I.E.L.D. de los mazos de campaña.');
      }
      if (OSBORN_LEVELS.some((level) => level === event.level)) {
        const previousThresholds = OSBORN_LEVELS.filter((level) => previousCapped >= level);
        const index = previousThresholds.indexOf(event.level as (typeof OSBORN_LEVELS)[number]);
        if (index >= 0 && nextRun.osbornTechAdded?.[index] !== undefined) {
          event.warnings.push('Retira del mazo de Encuentros los Accesorios de Tecnología de Osborn retirados.');
        }
      }
    }
  }

  for (const player of run.players) {
    if (nextCapped < 1) {
      delete player.shieldTech;
    } else if (player.shieldTech !== undefined) {
      player.shieldTech = {
        ...player.shieldTech,
        isUpgraded: nextCapped >= 13,
      };
    }
  }
  run = removeOsbornTechAboveTrack(run, previousTrack, track);

  return { run, previousTrack, track, events };
}
