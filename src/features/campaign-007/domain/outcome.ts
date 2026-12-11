import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { professorMission } from './run-fields';

export type Scenario5Result = 'SUCCESSFUL' | 'FAILED';

/** Scenario 5 results allowed by the professor mission outcome. */
export function scenario5ResultOptions(run: CampaignRun): Scenario5Result[] {
  const professor = professorMission(run);
  if (professor.isDefeated) return ['SUCCESSFUL'];
  if (professor.isNotDefeated) return ['FAILED'];
  return [];
}

/** Applies the campaign status, result and end date determined by scenario 5. */
export function applyCampaign007Outcome(
  run: CampaignRun,
  scenarioKey: string,
  status: ScenarioStatus,
  today: string,
): CampaignRun {
  if (scenarioKey !== 'scenario5') return run;
  if (status !== 'SUCCESSFUL' && status !== 'FAILED') return run;

  const next = structuredClone(run);
  next.status = status === 'SUCCESSFUL' ? 'COMPLETED' : 'LOST';
  next.campaignResult = status === 'SUCCESSFUL' ? 'WIN' : 'LOST';
  next.endDate = today;
  return next;
}

/** Clears the derived campaign result when a terminal run is reopened. */
export function clearCampaign007Result(run: CampaignRun): CampaignRun {
  if (run.campaignResult == null) return run;
  const next = structuredClone(run);
  next.campaignResult = null;
  return next;
}
