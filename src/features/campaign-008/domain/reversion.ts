import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_008_SCENARIO_KEYS } from './catalogs';
import { copySecretsFromPrevious } from './secrets';
import { readSurvivingThunderbolts } from './run-fields';

export type ReversionError =
  | 'RUN_NOT_IN_PROGRESS'
  | 'UNKNOWN_SCENARIO'
  | 'SCENARIO_NOT_SUCCESSFUL'
  | 'NOT_LAST_SUCCESSFUL';

export type ReversionResult = { ok: true; run: CampaignRun } | { ok: false; error: ReversionError };

export function isLastSuccessful008Scenario(run: CampaignRun, key: string): boolean {
  const index = CAMPAIGN_008_SCENARIO_KEYS.indexOf(key);
  if (index < 0 || run.scenarios[key]?.status !== 'SUCCESSFUL') return false;
  return CAMPAIGN_008_SCENARIO_KEYS.slice(index + 1).every(
    (laterKey) => run.scenarios[laterKey]?.status !== 'SUCCESSFUL',
  );
}

function clearEvidence(run: CampaignRun, key: string): void {
  const scenarioNumber = Number(key.replace('scenario', ''));
  if (scenarioNumber <= 4) {
    run.revealedEvidenceScenarios1To4 = {
      ...(run.revealedEvidenceScenarios1To4 ?? {}),
      [scenarioNumber]: null,
    };
  } else {
    run.scenarios.scenario5.assignedEvidence = [];
  }
}

function resetFields(run: CampaignRun, key: string): void {
  const scenarioNumber = Number(key.replace('scenario', ''));
  const entry = run.scenarios[key];
  if (entry === undefined) return;
  clearEvidence(run, key);
  if (scenarioNumber === 1) delete entry.totalThreat;
  if (scenarioNumber === 2) delete entry.rescuedCaptives;
  if (scenarioNumber === 3) delete entry.adaptoidUpgrades;
  if (scenarioNumber === 4) delete entry.survivingThunderbolts;
  if (scenarioNumber === 5) {
    entry.assignedEvidence = [];
    entry.guessedMole = null;
    entry.neededExtraAttempts = false;
  }
  copySecretsFromPrevious(run, scenarioNumber);
}

function cascadeScenario5(run: CampaignRun): void {
  if (run.scenarios.scenario5?.status === 'SUCCESSFUL') {
    run.scenarios.scenario5.status = 'CURRENT';
    run.scenarios.scenario5.assignedEvidence = [];
  }
}

export function reopenCampaign008Scenario(run: CampaignRun, key: string): ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const index = CAMPAIGN_008_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }
  if (!isLastSuccessful008Scenario(run, key)) {
    return { ok: false, error: 'NOT_LAST_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  for (let later = index + 1; later < CAMPAIGN_008_SCENARIO_KEYS.length; later += 1) {
    const laterKey = CAMPAIGN_008_SCENARIO_KEYS[later];
    const status = next.scenarios[laterKey]?.status;
    if (index < 4 && laterKey === 'scenario5' && status === 'CURRENT') continue;
    if (status === 'CURRENT' || status === 'FAILED') {
      resetFields(next, laterKey);
      next.scenarios[laterKey].status = 'PENDING';
    }
  }
  clearEvidence(next, key);
  if (index < 4) cascadeScenario5(next);
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}

export function revertCampaign008Scenario(run: CampaignRun, key: string): ReversionResult {
  if (run.status !== 'IN_PROGRESS') return { ok: false, error: 'RUN_NOT_IN_PROGRESS' };
  const index = CAMPAIGN_008_SCENARIO_KEYS.indexOf(key);
  if (index < 0) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[key]?.status !== 'SUCCESSFUL') {
    return { ok: false, error: 'SCENARIO_NOT_SUCCESSFUL' };
  }

  const next = structuredClone(run);
  const scenario5Status = next.scenarios.scenario5?.status;
  for (let current = index; current < CAMPAIGN_008_SCENARIO_KEYS.length; current += 1) {
    const currentKey = CAMPAIGN_008_SCENARIO_KEYS[current];
    if (index < 4 && currentKey === 'scenario5' && (scenario5Status === 'SUCCESSFUL' || scenario5Status === 'CURRENT')) continue;
    const status = next.scenarios[currentKey]?.status;
    if (status === undefined || status === 'PENDING') continue;
    resetFields(next, currentKey);
    next.scenarios[currentKey].status = 'PENDING';
  }
  if (index < 4 && scenario5Status === 'SUCCESSFUL') {
    next.scenarios.scenario5.status = 'CURRENT';
    next.scenarios.scenario5.assignedEvidence = [];
  }
  next.scenarios[key].status = 'CURRENT';
  return { ok: true, run: next };
}

void readSurvivingThunderbolts;
