/**
 * Full campaign-001 reversion cascade (developer decision D-27). Pure domain
 * operation: it never writes to persistence and never mutates the input run.
 */
import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { CAMPAIGN_001_SCENARIO_KEYS } from '../../campaign-run-detail/domain/campaign-001-scenarios';
import type { DraftResolution, UpgradeDraftState } from './run-fields';
import { SCENARIO_DATA_DEFAULTS } from './scenario-data';
import { reevaluateBasicUpgradeTier } from './upgrades';

export type RevertTarget = 'CURRENT' | 'PENDING';
export type ReversionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; reason: 'UNKNOWN_SCENARIO' | 'NOT_SUCCESSFUL' };

function freshDraft(run: CampaignRun, kind: 'TECH' | 'BASIC'): UpgradeDraftState {
  const turnOrder = run.players.map((player) => player.playerNumber);
  const resolutions: Record<number, DraftResolution> = {};
  turnOrder.forEach((playerNumber) => {
    resolutions[playerNumber] = { status: 'UNRESOLVED' };
  });
  return { kind, turnOrder, resolutions, finalized: false };
}

function resetScenarioFields(run: CampaignRun, scenarioKey: string): void {
  const entry = run.scenarios[scenarioKey];
  if (!entry) return;
  for (const key of Object.keys(entry)) {
    if (key !== 'status') delete entry[key];
  }
  Object.assign(entry, SCENARIO_DATA_DEFAULTS);
}

function applyPerPlayerReset(run: CampaignRun, scenarioKey: string): void {
  for (const player of run.players) {
    switch (scenarioKey) {
      case 'scenario1':
        delete player.techUpgrade;
        break;
      case 'scenario2':
        delete player.basicUpgrade;
        break;
      case 'scenario3':
        player.rescuedAlly = [];
        break;
      case 'scenario4':
        break;
      default:
        break;
    }
  }

  if (scenarioKey === 'scenario1' || scenarioKey === 'scenario2') {
    const drafts = { ...run.drafts };
    if (scenarioKey === 'scenario1') {
      drafts.techUpgrade = freshDraft(run, 'TECH');
    } else {
      drafts.basicUpgrade = freshDraft(run, 'BASIC');
    }
    run.drafts = drafts;
  }
}

export function revertScenario(run: CampaignRun, scenarioKey: string, target: RevertTarget): ReversionResult {
  const targetIndex = CAMPAIGN_001_SCENARIO_KEYS.indexOf(scenarioKey);
  if (targetIndex < 0) return { ok: false, reason: 'UNKNOWN_SCENARIO' };
  if (run.scenarios[scenarioKey]?.status !== 'SUCCESSFUL') return { ok: false, reason: 'NOT_SUCCESSFUL' };

  const reverted = structuredClone(run);

  if (target === 'CURRENT') {
    reverted.scenarios[scenarioKey].status = 'CURRENT';
    return { ok: true, run: reverted };
  }

  for (let index = targetIndex; index < CAMPAIGN_001_SCENARIO_KEYS.length; index += 1) {
    const key = CAMPAIGN_001_SCENARIO_KEYS[index];
    const status: ScenarioStatus = index === targetIndex ? 'CURRENT' : run.scenarios[key]?.status;
    if (status === 'SUCCESSFUL' || status === 'CURRENT') {
      resetScenarioFields(reverted, key);
      reverted.scenarios[key].status = 'PENDING';
      applyPerPlayerReset(reverted, key);
    }
  }
  reverted.scenarios[scenarioKey].status = 'CURRENT';

  return { ok: true, run: reevaluateBasicUpgradeTier(reverted) };
}

export function scenarioInvariantHolds(run: CampaignRun): boolean {
  const statuses = CAMPAIGN_001_SCENARIO_KEYS.map((key) => run.scenarios[key]?.status);
  const currentIndexes = statuses.flatMap((status, index) => (status === 'CURRENT' ? [index] : []));
  if (currentIndexes.length !== 1) return false;

  const currentIndex = currentIndexes[0];
  for (let index = 0; index < statuses.length; index += 1) {
    const status = statuses[index];
    if (index < currentIndex && status !== 'SUCCESSFUL') return false;
    if (index > currentIndex && (status === 'SUCCESSFUL' || status === 'CURRENT')) return false;
  }
  return true;
}
