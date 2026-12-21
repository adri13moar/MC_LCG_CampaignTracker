import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { EVIDENCE_CARDS, THUNDERBOLT_KEYS } from './catalogs';
import type { Thunderbolt } from './catalogs';

export interface BoardMemberSecrets {
  medicalDirector: number;
  surveillanceDirector: number;
  operationsDirector: number;
}

export interface MoleTruth {
  means: string;
  motive: string;
  opportunity: string;
}

export interface Campaign008RunFields {
  moleTruth?: MoleTruth;
  moleRevealed?: boolean;
  remainingSecrets?: Record<string, BoardMemberSecrets>;
  revealedEvidenceScenarios1To4?: Record<string, string | null>;
}

export interface Campaign008PlayerFields {
  heroeRec?: number;
}

export function readHeroeRec(player: Campaign008PlayerFields): number | undefined {
  const value = player.heroeRec;
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
}

const EVIDENCE_IDS = new Set(EVIDENCE_CARDS.map((card) => card.id));

export const THUNDERBOLT_SET = new Set(THUNDERBOLT_KEYS);

export function readMoleTruth(run: Campaign008RunFields): MoleTruth | undefined {
  return run.moleTruth === undefined ? undefined : { ...run.moleTruth };
}

export function readMoleRevealed(run: Campaign008RunFields): boolean {
  return run.moleRevealed === true;
}

export function readRevealedEvidence(
  run: Campaign008RunFields,
  scenarioNumber: number,
): string | null {
  const id = run.revealedEvidenceScenarios1To4?.[scenarioNumber] ?? null;
  return id !== null && EVIDENCE_IDS.has(id) ? id : null;
}

export function readRevealedEvidenceMap(run: Campaign008RunFields): Record<number, string | null> {
  return {
    1: readRevealedEvidence(run, 1),
    2: readRevealedEvidence(run, 2),
    3: readRevealedEvidence(run, 3),
    4: readRevealedEvidence(run, 4),
  };
}

export function readRemainingSecrets(
  run: Campaign008RunFields,
  scenarioNumber: number,
): BoardMemberSecrets {
  const row = run.remainingSecrets?.[scenarioNumber];
  return {
    medicalDirector: row?.medicalDirector ?? 2,
    surveillanceDirector: row?.surveillanceDirector ?? 2,
    operationsDirector: row?.operationsDirector ?? 2,
  };
}

export function readSecretsMatrix(run: Campaign008RunFields): Record<number, BoardMemberSecrets> {
  return {
    1: readRemainingSecrets(run, 1),
    2: readRemainingSecrets(run, 2),
    3: readRemainingSecrets(run, 3),
    4: readRemainingSecrets(run, 4),
  };
}

export function readTotalThreat(run: CampaignRun): number {
  const value = run.scenarios.scenario1?.totalThreat;
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
}

export function readRescuedCaptives(run: CampaignRun): number {
  const value = run.scenarios.scenario2?.rescuedCaptives;
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 4
    ? value
    : 0;
}

export interface AdaptoidUpgrades {
  flightUpgrade: boolean;
  sarahGarzaUpgrade: boolean;
  psionicUpgrade: boolean;
  strengthUpgrade: boolean;
}

export function readAdaptoidUpgrades(run: CampaignRun): AdaptoidUpgrades {
  const stored = run.scenarios.scenario3?.adaptoidUpgrades as Partial<AdaptoidUpgrades> | undefined;
  return {
    flightUpgrade: stored?.flightUpgrade === true,
    sarahGarzaUpgrade: stored?.sarahGarzaUpgrade === true,
    psionicUpgrade: stored?.psionicUpgrade === true,
    strengthUpgrade: stored?.strengthUpgrade === true,
  };
}

export function hasSurvivingThunderboltsSet(run: CampaignRun): boolean {
  return Array.isArray(run.scenarios.scenario4?.survivingThunderbolts);
}

export function readSurvivingThunderbolts(run: CampaignRun): Thunderbolt[] {
  const stored = run.scenarios.scenario4?.survivingThunderbolts;
  return Array.isArray(stored)
    ? stored.filter((value): value is Thunderbolt => THUNDERBOLT_SET.has(value as never))
    : [];
}

export function readGuessedMole(run: CampaignRun): boolean | null {
  const value = run.scenarios.scenario5?.guessedMole;
  return typeof value === 'boolean' ? value : null;
}

export function readNeededExtraAttempts(run: CampaignRun): boolean {
  return run.scenarios.scenario5?.neededExtraAttempts === true;
}

export function readAssignedEvidence(run: CampaignRun): string[] {
  const stored = run.scenarios.scenario5?.assignedEvidence;
  return Array.isArray(stored) ? stored.filter((id) => EVIDENCE_IDS.has(id)) : [];
}
