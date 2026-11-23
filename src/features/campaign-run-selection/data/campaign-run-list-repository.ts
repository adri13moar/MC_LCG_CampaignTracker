import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { RunRepository } from '../../run-lifecycle/data/run-repository';

export async function listRunsByCampaignId(
  repository: RunRepository,
  campaignId: string,
): Promise<CampaignRun[]> {
  const runs = await repository.getAll();
  return runs.filter((run) => run.campaignId === campaignId);
}
