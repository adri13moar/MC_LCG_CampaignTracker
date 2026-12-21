import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { setGuessedMole, setAdaptoidUpgrade, setSurvivingThunderbolts, scenarioSuccessBlocked } from './scenario-fields';
import { copySecretsFromPrevious, secretMaximum, setSecret } from './secrets';
import { reopenCampaign008Scenario, revertCampaign008Scenario } from './reversion';

function run008(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  const run = makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
      scenario4: { status: 'CURRENT', survivingThunderbolts: ['ATLAS'] },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
  run.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-003', 3: 'EVD-005', 4: 'EVD-006' };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 1, surveillanceDirector: 2, operationsDirector: 0 },
    3: { medicalDirector: 0, surveillanceDirector: 1, operationsDirector: 1 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

describe('campaign 008 fields, secrets and reversion', () => {
  it('requires an Adaptoid upgrade and an explicit survivor list', () => {
    const run = run008();
    expect(scenarioSuccessBlocked(run, 'scenario3')).toBeUndefined();
    expect(scenarioSuccessBlocked(run, 'scenario4')).toBeUndefined();

    const emptyUpgrades = structuredClone(run);
    emptyUpgrades.scenarios.scenario3.adaptoidUpgrades = {
      flightUpgrade: false, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false,
    };
    expect(scenarioSuccessBlocked(emptyUpgrades, 'scenario3')).toContain('Mejoras de Adaptoide');

    const missingSurvivors = structuredClone(run);
    delete missingSurvivors.scenarios.scenario4.survivingThunderbolts;
    expect(scenarioSuccessBlocked(missingSurvivors, 'scenario4')).toContain('Thunderbolts');

    const none = setSurvivingThunderbolts(missingSurvivors, []);
    expect(none.ok).toBe(true);
    if (none.ok) expect(scenarioSuccessBlocked(none.run, 'scenario4')).toBeUndefined();
  });

  it('requires the mole accusation and all earlier successes for scenario 5', () => {
    const run = run008({ scenarios: {
      scenario1: { status: 'SUCCESSFUL' }, scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' }, scenario4: { status: 'CURRENT' },
      scenario5: { status: 'CURRENT', guessedMole: null },
    } });
    expect(scenarioSuccessBlocked(run, 'scenario5')).toContain('Debe marcar');

    const guessed = setGuessedMole(run, true);
    expect(guessed.ok).toBe(true);
    if (guessed.ok) expect(scenarioSuccessBlocked(guessed.run, 'scenario5')).toContain('Debe marcar');

    run.scenarios.scenario4.status = 'SUCCESSFUL';
    const complete = setGuessedMole(run, true);
    if (complete.ok) expect(scenarioSuccessBlocked(complete.run, 'scenario5')).toBeUndefined();
  });

  it('clamps secrets and copies the previous row on a full revert', () => {
    const run = run008();
    const clamped = setSecret(run, 4, 'medicalDirector', 9);
    expect(clamped.remainingSecrets?.[4]?.medicalDirector).toBe(4);
    expect(setSecret({ ...run, campaignDifficulty: 'EXPERT' }, 4, 'medicalDirector', 9).remainingSecrets?.[4]?.medicalDirector).toBe(3);
    expect(setSecret(run, 4, 'medicalDirector', -1).remainingSecrets?.[4]?.medicalDirector).toBe(0);

    const next = structuredClone(run);
    copySecretsFromPrevious(next, 3);
    expect(next.remainingSecrets?.[3]).toEqual(run.remainingSecrets?.[2]);

    const first = structuredClone(run);
    copySecretsFromPrevious(first, 1);
    expect(first.remainingSecrets?.[1]).toEqual({ medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 });
  });

  it('extends the secret maximum to 4 in Normal and 3 in Expert', () => {
    const normal = run008();
    const expert = { ...normal, campaignDifficulty: 'EXPERT' as const };

    expect(secretMaximum(normal)).toBe(4);
    expect(secretMaximum(expert)).toBe(3);

    const normalAtMax = structuredClone(normal);
    normalAtMax.remainingSecrets![2]!.surveillanceDirector = 3;
    expect(
      setSecret(normalAtMax, 2, 'surveillanceDirector', 4).remainingSecrets?.[2]?.surveillanceDirector,
    ).toBe(4);

    const expertAtMax = structuredClone(expert);
    expertAtMax.remainingSecrets![2]!.operationsDirector = 3;
    expect(
      setSecret(expertAtMax, 2, 'operationsDirector', 4).remainingSecrets?.[2]?.operationsDirector,
    ).toBe(3);
  });

  it('clears evidence and preserves fields on reopen, resets on full revert', () => {
    const reopened = reopenCampaign008Scenario(run008(), 'scenario3');
    expect(reopened.ok).toBe(true);
    if (!reopened.ok) return;
    expect(reopened.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(reopened.run.scenarios.scenario3.adaptoidUpgrades).toBeDefined();
    expect(reopened.run.revealedEvidenceScenarios1To4?.[3]).toBeNull();
    expect(reopened.run.remainingSecrets?.[3]).toEqual(run008().remainingSecrets?.[3]);

    const reverted = revertCampaign008Scenario(run008(), 'scenario3');
    expect(reverted.ok).toBe(true);
    if (!reverted.ok) return;
    expect(reverted.run.scenarios.scenario3.status).toBe('CURRENT');
    expect(reverted.run.scenarios.scenario3.adaptoidUpgrades).toBeUndefined();
    expect(reverted.run.remainingSecrets?.[3]).toEqual(run008().remainingSecrets?.[2]);
    expect(reverted.run.revealedEvidenceScenarios1To4?.[3]).toBeNull();
  });

  it('demotes a successful scenario 5 to current and preserves its fields on an earlier revert', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
        scenario4: { status: 'SUCCESSFUL', survivingThunderbolts: [] },
        scenario5: { status: 'SUCCESSFUL', guessedMole: true, neededExtraAttempts: false, assignedEvidence: ['EVD-002'] },
      },
    });
    run.status = 'IN_PROGRESS';
    run.moleRevealed = true;

    const result = revertCampaign008Scenario(run, 'scenario3');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario5.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario5.assignedEvidence).toEqual([]);
    expect(result.run.scenarios.scenario5.guessedMole).toBe(true);
    expect(result.run.scenarios.scenario5.neededExtraAttempts).toBe(false);
    expect(result.run.moleRevealed).toBe(true);
    expect(result.run.status).toBe('IN_PROGRESS');
  });

  it('keeps scenario 5 current when the last successful scenario is reopened', () => {
    const run = run008({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
        scenario4: { status: 'SUCCESSFUL', survivingThunderbolts: [] },
        scenario5: { status: 'CURRENT', guessedMole: null },
      },
    });
    run.status = 'IN_PROGRESS';

    const result = reopenCampaign008Scenario(run, 'scenario4');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario4.status).toBe('CURRENT');
    expect(result.run.scenarios.scenario5.status).toBe('CURRENT');
  });

  it('rejects terminal reversion', () => {
    expect(revertCampaign008Scenario({ ...run008(), status: 'ABANDONED' }, 'scenario3')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('toggles an Adaptoid upgrade', () => {
    const result = setAdaptoidUpgrade(run008(), 'psionicUpgrade', true);
    expect(result.ok).toBe(true);
    if (result.ok) expect((result.run.scenarios.scenario3.adaptoidUpgrades as { psionicUpgrade: boolean }).psionicUpgrade).toBe(true);
  });
});
