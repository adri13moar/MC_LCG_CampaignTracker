import { describe, expect, it } from 'vitest';

import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import { isValidAdditiveRunFields } from '../features/campaign-001/domain/run-fields';
import { scenarioInvariantHolds } from '../features/campaign-001/domain/reversion';
import {
  DEFAULT_SEED_RUN_ID,
  SEED_RUN_IDS,
  buildSeedRun,
  ensureSeedRun,
  isSeedRunId,
  seedRunIds,
} from './seed-run';

const TODAY = '2026-11-23';

describe('campaign 001 seed runs', () => {
  it('builds valid runs with the intended state for every seed ID', () => {
    for (const runId of seedRunIds()) {
      const run = buildSeedRun(runId, TODAY);
      expect(run.runId).toBe(runId);
      expect(run.campaignId).toBe('001');
      expect(run.startDate).toBe(TODAY);
      expect(run.campaignDifficulty).toBe('EXPERT');
      expect(run.playerCount).toBe(2);
      expect(isValidAdditiveRunFields(run, run.playerCount)).toBe(true);
    }

    const draft = buildSeedRun(SEED_RUN_IDS.DRAFT, TODAY);
    expect(draft.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(draft.scenarios.scenario1.experimentalWeaponsAdded).toEqual(['LASER_RIFLE']);
    expect(draft.scenarios.scenario2.status).toBe('CURRENT');
    expect(draft.drafts?.techUpgrade).toEqual({
      kind: 'TECH',
      turnOrder: [1, 2],
      resolutions: { 1: { status: 'UNRESOLVED' }, 2: { status: 'UNRESOLVED' } },
      finalized: false,
    });
    expect(draft.players[0].obligations).toEqual(['ZOLA_ALGORITHM']);
    expect(scenarioInvariantHolds(draft)).toBe(true);

    const allies = buildSeedRun(SEED_RUN_IDS.ALLIES, TODAY);
    expect(allies.scenarios.scenario3.status).toBe('CURRENT');
    expect(allies.players[0].rescuedAlly).toEqual(['ELEKTRA']);
    expect(allies.scenarios.scenario3.rescuedAlliesCount).toBe(2);

    const reversion = buildSeedRun(SEED_RUN_IDS.REVERSION, TODAY);
    expect(reversion.scenarios.scenario4.status).toBe('SUCCESSFUL');
    expect(reversion.scenarios.scenario4.alliesRemovedFromCampaign).toEqual(['ELEKTRA']);
    expect(reversion.scenarios.scenario5.status).toBe('CURRENT');
    expect(scenarioInvariantHolds(reversion)).toBe(true);

    const terminal = buildSeedRun(SEED_RUN_IDS.TERMINAL, TODAY);
    expect(terminal.status).toBe('COMPLETED');
    expect(terminal.endDate).toBe(TODAY);
    expect(terminal.players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'IMPROVED' });
    expect(terminal.scenarios.scenario4.hydraPrisonDefeated).toBe(true);
  });

  it('rejects an unknown seed ID', () => {
    expect(isSeedRunId('unknown')).toBe(false);
    expect(() => buildSeedRun('unknown' as never, TODAY)).toThrow('Unknown seed run ID.');
  });

  it('seeds only when the run ID is absent', async () => {
    const repository = new InMemoryRunRepository();
    const seeded = await ensureSeedRun(repository, DEFAULT_SEED_RUN_ID, TODAY);
    expect(seeded.runId).toBe(DEFAULT_SEED_RUN_ID);
    expect((await repository.get(DEFAULT_SEED_RUN_ID))?.startDate).toBe(TODAY);

    const stored = await repository.get(DEFAULT_SEED_RUN_ID);
    if (stored === undefined) throw new Error('Seed was not stored.');
    stored.notes = 'Edited locally';
    await repository.put(stored);

    const reloaded = await ensureSeedRun(repository, DEFAULT_SEED_RUN_ID, '2027-01-01');
    expect(reloaded.notes).toBe('Edited locally');
    expect(reloaded.startDate).toBe(TODAY);
  });
});
