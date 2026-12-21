/** Additive campaign 004 fields. Missing values keep legacy runs readable. */
export interface ShieldTechItem {
  cardId: string;
  isUpgraded: boolean;
}

export interface Campaign004PlayerFields {
  shieldTech?: ShieldTechItem;
  advantageAspectCard?: string;
  planningAheadCard?: string;
}

export interface Campaign004RunFields {
  osbornTechAdded?: string[];
}

export interface ScenarioReputationCalculator {
  victoryPoints: number;
  noMinionsInPlay: boolean;
  noSideSchemesInPlay: boolean;
  noMainSchemeThreat: boolean;
  under18AccelerationTokens: boolean;
  noHeroDefeated: boolean;
}

export interface Campaign004ScenarioFields {
  status?: string;
  reputationCalculator?: ScenarioReputationCalculator;
  communityServiceCard?: string;
  wakingNightmareCount?: number;
  lastOnesStanding?: string[];
  finalReputationScore?: number;
  healedPlayers?: number[];
}

export function createDefaultReputationCalculator(): ScenarioReputationCalculator {
  return {
    victoryPoints: 0,
    noMinionsInPlay: false,
    noSideSchemesInPlay: false,
    noMainSchemeThreat: false,
    under18AccelerationTokens: false,
    noHeroDefeated: false,
  };
}

export function readReputationCalculator(
  scenario: Campaign004ScenarioFields,
): ScenarioReputationCalculator {
  return {
    ...createDefaultReputationCalculator(),
    ...scenario.reputationCalculator,
  };
}

export function readOsbornTechAdded(run: Campaign004RunFields): string[] {
  return [...(run.osbornTechAdded ?? [])];
}
