import { describe, expect, it } from 'vitest';

import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import {
  OTHER_CAMPAIGN_ID,
  OTHER_CAMPAIGN_RUN_ID,
  SELECTION_CAMPAIGN_ID,
  SORTABLE_RUN_IDS,
  makeMixedCampaignRuns,
} from '../domain/test-fixtures';
import { listRunsByCampaignId } from './campaign-run-list-repository';

describe('listRunsByCampaignId', () => {
  it('returns only runs of the requested campaign without mutating the repository', async () => {
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());
    const before = await repository.getAll();

    const runs = await listRunsByCampaignId(repository, SELECTION_CAMPAIGN_ID);

    expect(runs.map((run) => run.runId).sort()).toEqual([...Object.values(SORTABLE_RUN_IDS)].sort());
    expect(runs.every((run) => run.campaignId === SELECTION_CAMPAIGN_ID)).toBe(true);
    expect(runs.some((run) => run.runId === OTHER_CAMPAIGN_RUN_ID)).toBe(false);
    expect(await repository.getAll()).toEqual(before);
  });

  it('returns the runs of the second campaign when it is selected', async () => {
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());

    const runs = await listRunsByCampaignId(repository, OTHER_CAMPAIGN_ID);

    expect(runs.map((run) => run.runId)).toEqual([OTHER_CAMPAIGN_RUN_ID]);
  });

  it('returns an empty array for an unknown campaign and leaves stored runs untouched', async () => {
    const repository = new InMemoryRunRepository(makeMixedCampaignRuns());
    const before = await repository.getAll();

    await expect(listRunsByCampaignId(repository, '999')).resolves.toEqual([]);
    expect(await repository.getAll()).toEqual(before);
  });
});
