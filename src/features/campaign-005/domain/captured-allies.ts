import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { CapturedAlly, ScenarioDefeatTrack } from './run-fields';
import { CAMPAIGN_005_DEFEATS } from './run-fields';

export interface CapturedAllyDefinition {
  ally: CapturedAlly;
  spanishName: string;
}

export const CAPTURED_ALLIES: readonly CapturedAllyDefinition[] = [
  { ally: 'CANNONBALL', spanishName: 'Bala de cañón' },
  { ally: 'BOOM_BOOM', spanishName: 'Bum bum' },
  { ally: 'RICTOR', spanishName: 'Rictor' },
  { ally: 'WOLFSBANE', spanishName: 'Loba venenosa' },
];

export const CAPTURED_ALLY_KEYS: readonly CapturedAlly[] = CAPTURED_ALLIES.map(
  (entry) => entry.ally,
);

export function capturedAllySpanishName(ally: CapturedAlly): string | undefined {
  return CAPTURED_ALLIES.find((entry) => entry.ally === ally)?.spanishName;
}

export type AllyError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_ALLY'
  | 'SCENARIO_NOT_EDITABLE'
  | 'UNKNOWN_DEFEAT';

export type AllyResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: AllyError };

function isScenarioEditable(run: CampaignRun, scenarioNumber: number): boolean {
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  return status === 'CURRENT' || status === 'SUCCESSFUL';
}

export function setCapturedAlly(
  run: CampaignRun,
  ally: CapturedAlly,
  checked: boolean,
): AllyResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!CAPTURED_ALLY_KEYS.includes(ally)) return { ok: false, error: 'UNKNOWN_ALLY' };
  if (!isScenarioEditable(run, 2)) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };

  const current = run.capturedAllies?.scenario2CapturedAllies ?? [];
  const nextAllies = checked
    ? current.includes(ally)
      ? current
      : [...current, ally]
    : current.filter((candidate) => candidate !== ally);

  const next = structuredClone(run);
  next.capturedAllies = {
    ...(next.capturedAllies ?? {}),
    scenario2CapturedAllies: nextAllies,
  };
  return { ok: true, run: next };
}

export function setRemovedAlliesNote(run: CampaignRun, value: string): AllyResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  if (!isScenarioEditable(run, 3)) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };

  const next = structuredClone(run);
  next.capturedAllies = {
    ...(next.capturedAllies ?? {}),
    scenario3RemovedAllies: value.trim(),
  };
  return { ok: true, run: next };
}

export function setScenarioDefeat(
  run: CampaignRun,
  field: keyof ScenarioDefeatTrack,
  value: boolean,
): AllyResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };

  const definition = CAMPAIGN_005_DEFEATS.find((defeat) => defeat.field === field);
  if (definition === undefined) return { ok: false, error: 'UNKNOWN_DEFEAT' };

  const scenarioNumber = Number(definition.scenario.replace('scenario', ''));
  const status = run.scenarios[definition.scenario]?.status;
  const editable =
    scenarioNumber === 5 ? status === 'CURRENT' : status === 'CURRENT' || status === 'SUCCESSFUL';
  if (!editable) return { ok: false, error: 'SCENARIO_NOT_EDITABLE' };

  const next = structuredClone(run);
  next.scenarioDefeats = { ...(next.scenarioDefeats ?? {}), [field]: value };
  return { ok: true, run: next };
}
