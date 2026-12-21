import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign008Fields } from './validation';

const SECRET_FIELDS = ['medicalDirector', 'surveillanceDirector', 'operationsDirector'] as const;
const SCENARIO_NUMBERS = [1, 2, 3, 4] as const;

function run008(): CampaignRun {
  const run = makeValidRun({
    runId: '008-VALIDATION-TEST-001',
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
      scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
      scenario3: {
        status: 'SUCCESSFUL',
        adaptoidUpgrades: {
          flightUpgrade: true,
          sarahGarzaUpgrade: false,
          psionicUpgrade: false,
          strengthUpgrade: false,
        },
      },
      scenario4: { status: 'CURRENT', survivingThunderbolts: ['ATLAS'] },
      scenario5: { status: 'PENDING', guessedMole: null, neededExtraAttempts: false, assignedEvidence: [] },
    },
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

function withSecret(
  difficulty: 'NORMAL' | 'EXPERT',
  scenarioNumber: number,
  field: (typeof SECRET_FIELDS)[number],
  value: number,
): CampaignRun {
  const run = structuredClone(run008());
  run.campaignDifficulty = difficulty;
  run.scenarioDifficulty = difficulty;
  run.remainingSecrets![scenarioNumber]![field] = value;
  return run;
}

function withHeroeRec(run: CampaignRun, playerIndex: number, value: unknown): CampaignRun {
  const next = structuredClone(run);
  (next.players[playerIndex] as unknown as Record<string, unknown>).heroeRec = value;
  return next;
}

describe('campaign 008 validation', () => {
  it('accepts a valid campaign 008 run and runs from other campaigns', () => {
    expect(isValidCampaign008Fields(run008())).toBe(true);
    expect(isValidCampaign008Fields(makeValidRun({ campaignId: '001' }))).toBe(true);
  });

  it('accepts 0-3 in Expert and 0-4 in Normal while keeping existing values valid', () => {
    for (const field of SECRET_FIELDS) {
      for (const scenarioNumber of SCENARIO_NUMBERS) {
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 0))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 2))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 3))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 4))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 5))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, -1))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, 1.5))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('NORMAL', scenarioNumber, field, Number.NaN))).toBe(false);

        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, 0))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, 2))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, 3))).toBe(true);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, 4))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, -1))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, 1.5))).toBe(false);
        expect(isValidCampaign008Fields(withSecret('EXPERT', scenarioNumber, field, Number.NaN))).toBe(false);
      }
    }
  });

  it('accepts absent or positive-integer player heroeRec values', () => {
    const run = run008();
    expect(isValidCampaign008Fields(run)).toBe(true);

    for (const value of [1, 3, 10]) {
      expect(isValidCampaign008Fields(withHeroeRec(run, 0, value))).toBe(true);
    }

    const multi = makeValidRun({
      runId: '008-VALIDATION-TEST-002',
      campaignId: '008',
      playerCount: 2,
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 5 }) },
        { playerNumber: 2, ...makeValidExpertPlayer({ currentHp: 4 }) },
      ],
      scenarios: run008().scenarios,
    });
    multi.moleTruth = run.moleTruth;
    multi.remainingSecrets = run.remainingSecrets;
    expect(isValidCampaign008Fields(withHeroeRec(multi, 1, 4))).toBe(true);
    expect(isValidCampaign008Fields(withHeroeRec(multi, 1, 0))).toBe(false);
  });

  it('rejects present heroeRec values that are not positive integers', () => {
    const run = run008();
    for (const value of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, -Infinity, '3', null]) {
      expect(isValidCampaign008Fields(withHeroeRec(run, 0, value))).toBe(false);
    }
  });
});
