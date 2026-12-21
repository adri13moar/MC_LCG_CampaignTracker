import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign007Fields } from './validation';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

function completeRun(): CampaignRun {
  return makeValidRun({
    runId: '007-VALIDATION-001',
    campaignId: '007',
    playerCount: 2,
    players: [
      { playerNumber: 1, ...makeValidNormalPlayer() },
      { playerNumber: 2, ...makeValidNormalPlayer({ playerName: 'Luis' }) },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    sideMissions: [
      {
        missionKey: 'SEATTLE_CORE',
        missionNameEs: 'Liberar el Núcleo de Seattle',
        setNumber: 1,
        assignedScenario: 1,
        isDefeated: true,
        isNotDefeated: false,
      },
      {
        missionKey: 'EVACUATE',
        missionNameEs: 'Evacuar a los supervivientes',
        setNumber: 2,
        assignedScenario: 2,
        isDefeated: false,
        isNotDefeated: true,
      },
      {
        missionKey: 'SEA_WALL',
        missionNameEs: 'Sabotear la Muralla Marina',
        setNumber: 3,
        assignedScenario: null,
        isDefeated: false,
        isNotDefeated: false,
      },
      {
        missionKey: 'MISSING_MUTANTS',
        missionNameEs: 'Encontrar a los mutantes desaparecidos',
        setNumber: 4,
        assignedScenario: null,
        isDefeated: false,
        isNotDefeated: false,
      },
      {
        missionKey: 'PROTECT_PROFESSOR',
        missionNameEs: 'Proteger al Profesor',
        setNumber: 5,
        assignedScenario: 5,
        isDefeated: false,
        isNotDefeated: false,
      },
    ],
    overseers: { MISTER_SINISTER: true, ABYSS: false },
    campaignResult: null,
  });
}

describe('campaign 007 import validation', () => {
  it('accepts missing optional fields and a complete valid run', () => {
    expect(isValidCampaign007Fields(makeValidRun({ campaignId: '007' }))).toBe(true);
    expect(isValidCampaign007Fields({ campaignId: '007' })).toBe(true);
    expect(isValidCampaign007Fields(completeRun())).toBe(true);
  });

  it('ignores other campaigns so their own validators remain authoritative', () => {
    const other = completeRun();
    other.campaignId = '001';
    other.scenarios.scenario1.healedPlayers = [1, 1];
    other.sideMissions = [] as never;
    expect(isValidCampaign007Fields(other)).toBe(true);
  });

  it('accepts valid unique healedPlayers lists on every scenario entry', () => {
    for (const healedPlayers of [[], [1], [1, 2, 3, 4], [2, 4]]) {
      for (const key of SCENARIO_KEYS) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign007Fields(run), `${key} ${JSON.stringify(healedPlayers)}`).toBe(true);
      }
    }
  });

  it.each([
    { label: 'a non-array string', value: '1' },
    { label: 'a non-array number', value: 42 },
    { label: 'a non-array object', value: { 1: true } },
    { label: 'null', value: null },
    { label: 'a non-integer number', value: [1.5] },
    { label: 'a string entry', value: ['1'] },
    { label: 'a NaN entry', value: [Number.NaN] },
    { label: 'an infinite entry', value: [Number.POSITIVE_INFINITY] },
    { label: 'a zero player number', value: [0] },
    { label: 'a player number above four', value: [5] },
    { label: 'a negative player number', value: [-1] },
    { label: 'duplicate player numbers', value: [1, 1] },
    { label: 'duplicate non-adjacent player numbers', value: [1, 2, 2] },
  ])('rejects $label in healedPlayers on every scenario entry', ({ value }) => {
    for (const key of SCENARIO_KEYS) {
      const run = completeRun();
      run.scenarios[key].healedPlayers = value as never;
      expect(isValidCampaign007Fields(run), key).toBe(false);
    }
  });
});
