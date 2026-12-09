import { describe, expect, it } from 'vitest';

import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun, Difficulty } from '../../run-lifecycle/domain/campaign-run';
import {
  recordCampaignScenarioResult,
  retryFailedScenario,
} from './scenario-progress';

const TODAY = '2026-12-09';

function campaignRun(campaignId: '001' | '004', scenarioKey = 'scenario1'): CampaignRun {
  const scenarios: CampaignRun['scenarios'] = {
    scenario1: { status: scenarioKey === 'scenario1' ? 'CURRENT' : 'PENDING' },
    scenario2: { status: scenarioKey === 'scenario2' ? 'CURRENT' : 'PENDING' },
    scenario3: { status: scenarioKey === 'scenario3' ? 'CURRENT' : 'PENDING' },
    scenario4: { status: scenarioKey === 'scenario4' ? 'CURRENT' : 'PENDING' },
    scenario5: { status: scenarioKey === 'scenario5' ? 'CURRENT' : 'PENDING' },
  };
  return makeValidRun({ campaignId, scenarios });
}

function finalRun(campaignId: '001' | '004', difficulty: Difficulty): CampaignRun {
  return makeValidRun({
    campaignId,
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp: difficulty === 'EXPERT' ? 10 : null }) }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT' },
    },
  });
}

describe('policy-driven campaign scenario results', () => {
  it.each(['001', '004'] as const)('advances and completes campaign %s', (campaignId) => {
    const advanced = recordCampaignScenarioResult(campaignRun(campaignId), 'scenario1', 'SUCCESSFUL', TODAY);
    expect(advanced.ok).toBe(true);
    if (advanced.ok) {
      expect(advanced.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(advanced.run.scenarios.scenario2.status).toBe('CURRENT');
    }

    const completed = recordCampaignScenarioResult(finalRun(campaignId, 'NORMAL'), 'scenario5', 'SUCCESSFUL', TODAY);
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.run.status).toBe('COMPLETED');
      expect(completed.run.endDate).toBe(TODAY);
    }
  });

  it.each(['001', '004'] as const)('sets LOST for the campaign %s Expert final defeat', (campaignId) => {
    const result = recordCampaignScenarioResult(finalRun(campaignId, 'EXPERT'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.run.scenarios.scenario5.status).toBe('FAILED');
      expect(result.run.status).toBe('LOST');
      expect(result.run.endDate).toBe(TODAY);
    }
  });

  it.each(['001', '004'] as const)('keeps campaign %s validation and non-current rejection', (campaignId) => {
    const run = campaignRun(campaignId);
    expect(recordCampaignScenarioResult(run, 'scenario2', 'SUCCESSFUL', TODAY)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_CURRENT',
    });
    expect(recordCampaignScenarioResult(run, 'unknown', 'SUCCESSFUL', TODAY)).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
    expect(recordCampaignScenarioResult({ ...run, status: 'COMPLETED' }, 'scenario1', 'SUCCESSFUL', TODAY)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('rejects defeat on campaign 004 scenarios 1-4 in both difficulties', () => {
    for (const difficulty of ['NORMAL', 'EXPERT'] as const) {
      for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
        const run = { ...campaignRun('004', key), campaignDifficulty: difficulty };
        expect(recordCampaignScenarioResult(run, key, 'FAILED', TODAY)).toEqual({
          ok: false,
          error: 'FAILED_NOT_ALLOWED',
        });
      }
    }
  });

  it('keeps the campaign 004 Normal final defeat retryable without ending the run', () => {
    const result = recordCampaignScenarioResult(finalRun('004', 'NORMAL'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario5.status).toBe('FAILED');
    expect(result.run.status).toBe('IN_PROGRESS');
    expect(result.run.endDate).toBeNull();

    const retried = retryFailedScenario(result.run, 'scenario5');
    expect(retried.ok).toBe(true);
    if (retried.ok) {
      expect(retried.run.scenarios.scenario5.status).toBe('CURRENT');
      expect(retried.run.status).toBe('IN_PROGRESS');
      expect(retried.run.scenarios.scenario5.endingHp).toBeUndefined();
    }
  });

  it('still rejects a campaign 001 Normal final defeat', () => {
    expect(recordCampaignScenarioResult(finalRun('001', 'NORMAL'), 'scenario5', 'FAILED', TODAY)).toEqual({
      ok: false,
      error: 'FAILED_NOT_ALLOWED',
    });
  });

  it('rejects retry unless the known scenario is failed in an active run', () => {
    const run = campaignRun('004');
    expect(retryFailedScenario(run, 'scenario1')).toEqual({ ok: false, error: 'SCENARIO_NOT_FAILED' });
    expect(retryFailedScenario(run, 'unknown')).toEqual({ ok: false, error: 'UNKNOWN_SCENARIO' });
    expect(retryFailedScenario({ ...run, status: 'LOST' }, 'scenario1')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
