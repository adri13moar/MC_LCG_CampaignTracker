import type { CampaignRun } from './campaign-run';

/**
 * Formats a run's scenario progress as `completed/total`, counting only
 * `SUCCESSFUL` entries. The total follows the scenarios stored in the run
 * rather than the campaign definition, so legacy or incomplete runs still render.
 */
export function formatScenarioProgress(run: CampaignRun): string {
  const entries = Object.values(run.scenarios);
  const completed = entries.filter((entry) => entry.status === 'SUCCESSFUL').length;
  return `${completed}/${entries.length}`;
}
