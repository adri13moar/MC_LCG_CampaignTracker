import { describe, expect, it } from 'vitest';

import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun, Difficulty } from '../../run-lifecycle/domain/campaign-run';
import {
  recordCampaignScenarioResult,
  retryFailedScenario,
} from './scenario-progress';
import { campaignScenarioPolicy } from '../../campaign-registry/domain/campaign-policies';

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

function run002(scenarioKey = 'scenario1'): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    scenarios: {
      scenario1: { status: scenarioKey === 'scenario1' ? 'CURRENT' : 'PENDING' },
      scenario2: { status: scenarioKey === 'scenario2' ? 'CURRENT' : 'PENDING' },
      scenario3: { status: scenarioKey === 'scenario3' ? 'CURRENT' : 'PENDING' },
      scenario4: { status: scenarioKey === 'scenario4' ? 'CURRENT' : 'PENDING' },
      scenario5: { status: scenarioKey === 'scenario5' ? 'CURRENT' : 'PENDING' },
    },
  });
}

function run003(scenarioKey = 'scenario1'): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    scenarios: {
      scenario1: { status: scenarioKey === 'scenario1' ? 'CURRENT' : 'PENDING' },
      scenario2: { status: scenarioKey === 'scenario2' ? 'CURRENT' : 'PENDING' },
      scenario3: { status: scenarioKey === 'scenario3' ? 'CURRENT' : 'PENDING' },
      scenario4: { status: scenarioKey === 'scenario4' ? 'CURRENT' : 'PENDING' },
      scenario5: { status: scenarioKey === 'scenario5' ? 'CURRENT' : 'PENDING' },
    },
  });
}

function final003(difficulty: Difficulty): CampaignRun {
  return makeValidRun({
    campaignId: '003',
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: [
      { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: difficulty === 'EXPERT' ? 10 : null }) },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT' },
    },
  });
}

function final002(difficulty: Difficulty): CampaignRun {
  return makeValidRun({
    campaignId: '002',
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: [
      { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: difficulty === 'EXPERT' ? 10 : null }) },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL', evasionCounters: 0 },
      scenario5: { status: 'CURRENT' },
    },
  });
}

function final008(difficulty: Difficulty): CampaignRun {
  return makeValidRun({
    campaignId: '008',
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: [
      { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: difficulty === 'EXPERT' ? 10 : null }) },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT', guessedMole: true },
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

describe('campaign 002 result policy', () => {
  it('declares the campaign policy explicitly', () => {
    expect(campaignScenarioPolicy('002')).toEqual({
      allowNormalFinalDefeat: true,
      allowsRetry: true,
      losesOnExpertFinalDefeat: true,
    });
    expect(campaignScenarioPolicy('004')).toEqual({
      allowNormalFinalDefeat: true,
      allowsRetry: true,
      losesOnExpertFinalDefeat: true,
    });
    expect(campaignScenarioPolicy('001')).toEqual({
      allowNormalFinalDefeat: false,
      allowsRetry: false,
      losesOnExpertFinalDefeat: true,
    });
    expect(campaignScenarioPolicy('003')).toEqual({
      allowNormalFinalDefeat: true,
      allowsRetry: true,
      losesOnExpertFinalDefeat: false,
    });
    expect(campaignScenarioPolicy('005')).toEqual({
      allowNormalFinalDefeat: false,
      allowsRetry: false,
      losesOnExpertFinalDefeat: true,
    });
  });

  it('advances and completes a campaign 002 run', () => {
    const advanced = recordCampaignScenarioResult(run002('scenario1'), 'scenario1', 'SUCCESSFUL', TODAY);
    expect(advanced.ok).toBe(true);
    if (advanced.ok) {
      expect(advanced.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(advanced.run.scenarios.scenario2.status).toBe('CURRENT');
    }

    const completed = recordCampaignScenarioResult(final002('NORMAL'), 'scenario5', 'SUCCESSFUL', TODAY);
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.run.status).toBe('COMPLETED');
      expect(completed.run.endDate).toBe(TODAY);
    }
  });

  it('sets LOST for the Expert final defeat and keeps the Normal defeat retryable', () => {
    const lost = recordCampaignScenarioResult(final002('EXPERT'), 'scenario5', 'FAILED', TODAY);
    expect(lost.ok).toBe(true);
    if (lost.ok) {
      expect(lost.run.scenarios.scenario5.status).toBe('FAILED');
      expect(lost.run.status).toBe('LOST');
      expect(lost.run.endDate).toBe(TODAY);
    }

    const retryable = recordCampaignScenarioResult(final002('NORMAL'), 'scenario5', 'FAILED', TODAY);
    expect(retryable.ok).toBe(true);
    if (!retryable.ok) return;
    expect(retryable.run.status).toBe('IN_PROGRESS');
    expect(retryable.run.endDate).toBeNull();

    const retried = retryFailedScenario(retryable.run, 'scenario5');
    expect(retried.ok).toBe(true);
    if (retried.ok) expect(retried.run.scenarios.scenario5.status).toBe('CURRENT');
  });

  it('rejects defeat on campaign 002 scenarios 1-4', () => {
    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
      expect(recordCampaignScenarioResult(run002(key), key, 'FAILED', TODAY)).toEqual({
        ok: false,
        error: 'FAILED_NOT_ALLOWED',
      });
    }
  });
});

describe('campaign 003 result policy', () => {
  it('advances and completes a campaign 003 run', () => {
    const advanced = recordCampaignScenarioResult(run003(), 'scenario1', 'SUCCESSFUL', TODAY);
    expect(advanced.ok).toBe(true);
    if (advanced.ok) {
      expect(advanced.run.scenarios.scenario1.status).toBe('SUCCESSFUL');
      expect(advanced.run.scenarios.scenario2.status).toBe('CURRENT');
    }

    const completed = recordCampaignScenarioResult(final003('NORMAL'), 'scenario5', 'SUCCESSFUL', TODAY);
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.run.status).toBe('COMPLETED');
      expect(completed.run.endDate).toBe(TODAY);
    }
  });

  it('keeps the Expert final defeat retryable and never sets LOST', () => {
    const result = recordCampaignScenarioResult(final003('EXPERT'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario5.status).toBe('FAILED');
    expect(result.run.status).toBe('IN_PROGRESS');
    expect(result.run.endDate).toBeNull();

    const retried = retryFailedScenario(result.run, 'scenario5');
    expect(retried.ok).toBe(true);
    if (retried.ok) expect(retried.run.scenarios.scenario5.status).toBe('CURRENT');
  });

  it('keeps the Normal final defeat retryable', () => {
    const result = recordCampaignScenarioResult(final003('NORMAL'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.status).toBe('IN_PROGRESS');
    expect(result.run.endDate).toBeNull();
  });

  it('rejects defeat on campaign 003 scenarios 1-4', () => {
    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4']) {
      expect(recordCampaignScenarioResult(run003(key), key, 'FAILED', TODAY)).toEqual({
        ok: false,
        error: 'FAILED_NOT_ALLOWED',
      });
    }
  });
});

describe('campaign 008 result policy', () => {
  it('sets LOST for the Expert final defeat', () => {
    const result = recordCampaignScenarioResult(final008('EXPERT'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario5.status).toBe('FAILED');
    expect(result.run.status).toBe('LOST');
    expect(result.run.endDate).toBe(TODAY);
  });

  it('keeps the Normal final defeat retryable', () => {
    const result = recordCampaignScenarioResult(final008('NORMAL'), 'scenario5', 'FAILED', TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario5.status).toBe('FAILED');
    expect(result.run.status).toBe('IN_PROGRESS');
    expect(result.run.endDate).toBeNull();

    const retried = retryFailedScenario(result.run, 'scenario5');
    expect(retried.ok).toBe(true);
    if (retried.ok) expect(retried.run.scenarios.scenario5.status).toBe('CURRENT');
  });
});
