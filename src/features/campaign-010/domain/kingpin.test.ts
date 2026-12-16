import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from './catalogs';
import { initializeCampaign010Run } from './creation';
import { reopenCampaign010Run } from './kingpin';

const TODAY = '2026-12-15';

function run010(): CampaignRun {
  const run = makeValidRun({
    campaignId: '010',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }]),
    ),
  });
  return initializeCampaign010Run(run, 'ORDER');
}

function terminalRun(status: 'COMPLETED' | 'LOST'): CampaignRun {
  const run = run010();
  run.status = status;
  run.endDate = TODAY;
  run.kingpin = { isDefeated: true };
  return run;
}

describe('campaign 010 reopen', () => {
  it('reopens a COMPLETED run without mutating the input', () => {
    const run = terminalRun('COMPLETED');
    const snapshot = structuredClone(run);

    const reopened = reopenCampaign010Run(run);

    expect(reopened).not.toBe(run);
    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.kingpin).toEqual({ isDefeated: false });
    expect(run).toEqual(snapshot);
  });

  it('throws when the run is already IN_PROGRESS', () => {
    const run = run010();
    run.status = 'IN_PROGRESS';
    expect(() => reopenCampaign010Run(run)).toThrow();
  });

  it('reopens a LOST run by clearing the end date and Kingpin victory', () => {
    const run = terminalRun('LOST');
    const snapshot = structuredClone(run);

    const reopened = reopenCampaign010Run(run);

    expect(reopened).not.toBe(run);
    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.kingpin).toEqual({ isDefeated: false });
    expect(run).toEqual(snapshot);
  });
});
