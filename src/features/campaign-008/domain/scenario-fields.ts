import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { THUNDERBOLT_SET } from './run-fields';
import type { Thunderbolt } from './catalogs';
import {
  hasSurvivingThunderboltsSet,
  readAdaptoidUpgrades,
  readGuessedMole,
  readSurvivingThunderbolts,
} from './run-fields';

export type ScenarioFieldError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'SCENARIO_NOT_EDITABLE'
  | 'INVALID_VALUE'
  | 'UNKNOWN_THUNDERBOLT';

export type ScenarioFieldResult = { ok: true; run: CampaignRun } | { ok: false; error: ScenarioFieldError };

function editable(run: CampaignRun, key: string): boolean {
  const status = run.scenarios[key]?.status;
  return run.status === 'IN_PROGRESS' && (status === 'CURRENT' || status === 'SUCCESSFUL');
}

export function setTotalThreat(run: CampaignRun, value: number): ScenarioFieldResult {
  if (!editable(run, 'scenario1')) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  if (!Number.isInteger(value) || value < 0) return { ok: false, error: 'INVALID_VALUE' };
  const next = structuredClone(run);
  next.scenarios.scenario1.totalThreat = value;
  return { ok: true, run: next };
}

export function setRescuedCaptives(run: CampaignRun, value: number): ScenarioFieldResult {
  if (!editable(run, 'scenario2')) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  if (!Number.isInteger(value) || value < 0 || value > 4) return { ok: false, error: 'INVALID_VALUE' };
  const next = structuredClone(run);
  next.scenarios.scenario2.rescuedCaptives = value;
  return { ok: true, run: next };
}

export function setAdaptoidUpgrade(
  run: CampaignRun,
  field: keyof ReturnType<typeof readAdaptoidUpgrades>,
  value: boolean,
): ScenarioFieldResult {
  if (!editable(run, 'scenario3')) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  const next = structuredClone(run);
  const current = readAdaptoidUpgrades(next);
  next.scenarios.scenario3.adaptoidUpgrades = { ...current, [field]: value };
  return { ok: true, run: next };
}

export function setSurvivingThunderbolts(
  run: CampaignRun,
  thunderbolts: readonly Thunderbolt[],
): ScenarioFieldResult {
  if (!editable(run, 'scenario4')) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  if (new Set(thunderbolts).size !== thunderbolts.length) {
    return { ok: false, error: 'UNKNOWN_THUNDERBOLT' };
  }
  if (!thunderbolts.every((value) => THUNDERBOLT_SET.has(value as never))) {
    return { ok: false, error: 'UNKNOWN_THUNDERBOLT' };
  }
  const next = structuredClone(run);
  next.scenarios.scenario4.survivingThunderbolts = [...thunderbolts];
  return { ok: true, run: next };
}

export function setGuessedMole(run: CampaignRun, value: boolean | null): ScenarioFieldResult {
  if (run.status !== 'IN_PROGRESS' || run.scenarios.scenario5?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  const next = structuredClone(run);
  next.scenarios.scenario5.guessedMole = value;
  if (value === false) next.moleRevealed = true;
  return { ok: true, run: next };
}

export function setNeededExtraAttempts(run: CampaignRun, value: boolean): ScenarioFieldResult {
  if (run.status !== 'IN_PROGRESS' || run.scenarios.scenario5?.status !== 'CURRENT') {
    return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };
  }
  const next = structuredClone(run);
  next.scenarios.scenario5.neededExtraAttempts = value;
  return { ok: true, run: next };
}

const MISSING_PREFIX = 'Faltan campos requeridos para completar el escenario: ';

export function scenarioSuccessBlocked(run: CampaignRun, key: string): string | undefined {
  if (key === 'scenario3') {
    const upgrades = readAdaptoidUpgrades(run);
    if (!Object.values(upgrades).some(Boolean)) {
      return `${MISSING_PREFIX}Mejoras de Adaptoide.`;
    }
  }
  if (key === 'scenario4' && !hasSurvivingThunderboltsSet(run)) {
    return `${MISSING_PREFIX}Thunderbolts supervivientes.`;
  }
  if (key === 'scenario5') {
    const allEarlierSuccessful = ['scenario1', 'scenario2', 'scenario3', 'scenario4'].every(
      (scenarioKey) => run.scenarios[scenarioKey]?.status === 'SUCCESSFUL',
    );
    if (readGuessedMole(run) === null || !allEarlierSuccessful) {
      return 'Debe marcar si acertó el topo (¿Acertó? sí/no) antes de completar el Escenario 5.';
    }
  }
  return undefined;
}

void readSurvivingThunderbolts;
