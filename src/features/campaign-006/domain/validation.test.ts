import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { isValidCampaign006Fields } from './validation';

type Run006 = CampaignRun & Record<string, unknown>;

function completeRun(): Run006 {
  const run = makeValidRun({
    campaignId: '006',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  }) as Run006;
  run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
  run.marauderScenario2 = 'VERTIGO';
  run.savedMorlocks = 3;
  run.hopeSummersDamageScenario3 = 1;
  run.hopeSummersDamageScenario4 = 2;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'GEAR_UP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'MISSION_PREP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PRACTICE_MANEUVERS', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PREPARE_DEFENSES', chosenScenario: null, isAchieved: false, isLocked: false },
  ];
  return run;
}

describe('campaign 006 import validation', () => {
  it('accepts absent fields, a complete run and other campaigns', () => {
    expect(isValidCampaign006Fields(makeValidRun({ campaignId: '006' }))).toBe(true);
    expect(isValidCampaign006Fields(completeRun())).toBe(true);
    expect(isValidCampaign006Fields({ campaignId: '006' })).toBe(true);

    const other = makeValidRun({ campaignId: '001' }) as Run006;
    other.defeatedMarauders = ['UNKNOWN' as never];
    other.savedMorlocks = 9;
    expect(isValidCampaign006Fields(other)).toBe(true);
  });

  it('rejects invalid Marauder selections and draws', () => {
    const tooMany = completeRun();
    tooMany.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA', 'HARPOON'];
    expect(isValidCampaign006Fields(tooMany)).toBe(false);

    const duplicate = completeRun();
    duplicate.defeatedMarauders = ['ARCLIGHT', 'ARCLIGHT', 'CHIMERA'];
    expect(isValidCampaign006Fields(duplicate)).toBe(false);

    const drawInDefeated = completeRun();
    drawInDefeated.marauderScenario2 = 'ARCLIGHT';
    expect(isValidCampaign006Fields(drawInDefeated)).toBe(false);
  });

  it('rejects invalid Morlocks and Hope damage', () => {
    for (const morlocks of [0, 5, 1.5]) {
      const run = completeRun();
      run.savedMorlocks = morlocks;
      expect(isValidCampaign006Fields(run)).toBe(false);
    }

    for (const damage of [4, -1, 1.5]) {
      const run = completeRun();
      run.hopeSummersDamageScenario4 = damage;
      expect(isValidCampaign006Fields(run)).toBe(false);
    }
  });

  it('rejects invalid side-scheme tables', () => {
    const missing = completeRun();
    missing.playerSideSchemes = (missing.playerSideSchemes as unknown[]).slice(0, 5) as never;
    expect(isValidCampaign006Fields(missing)).toBe(false);

    const duplicate = completeRun();
    (duplicate.playerSideSchemes as unknown as Record<string, unknown>[])[1].schemeKey = 'GATHER_THE_TEAM';
    expect(isValidCampaign006Fields(duplicate)).toBe(false);

    const chosen = completeRun();
    (chosen.playerSideSchemes as unknown as Record<string, unknown>[])[0].chosenScenario = 6;
    expect(isValidCampaign006Fields(chosen)).toBe(false);

    const achieved = completeRun();
    achieved.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: null, isAchieved: true, isLocked: false },
      ...(achieved.playerSideSchemes as unknown[]).slice(1),
    ] as never;
    expect(isValidCampaign006Fields(achieved)).toBe(false);

    const locked = completeRun();
    locked.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: null, isAchieved: false, isLocked: true },
      ...(locked.playerSideSchemes as unknown[]).slice(1),
    ] as never;
    expect(isValidCampaign006Fields(locked)).toBe(false);
  });

  it('accepts valid unique healedPlayers on every scenario entry', () => {
    for (const healedPlayers of [[], [1], [1, 2, 3, 4], [2, 4]]) {
      for (const key of [
        'scenario1',
        'scenario2',
        'scenario3',
        'scenario4',
        'scenario5',
      ] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign006Fields(run)).toBe(true);
      }
    }
  });

  it('rejects invalid, out-of-range or duplicated healedPlayers on every scenario entry', () => {
    for (const healedPlayers of [
      '1',
      42,
      {},
      null,
      [0],
      [5],
      [-1],
      [1.5],
      ['1'],
      [null],
      [Number.NaN],
      [Number.POSITIVE_INFINITY],
      [1, 1],
      [1, 2, 2],
    ]) {
      for (const key of [
        'scenario1',
        'scenario2',
        'scenario3',
        'scenario4',
        'scenario5',
      ] as const) {
        const run = completeRun();
        run.scenarios[key].healedPlayers = healedPlayers;
        expect(isValidCampaign006Fields(run)).toBe(false);
      }
    }
  });
});
