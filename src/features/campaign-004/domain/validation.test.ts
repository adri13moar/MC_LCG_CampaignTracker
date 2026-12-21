import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { readReputationCalculator } from './run-fields';
import { isValidCampaign004Fields } from './validation';

function completeRun() {
  const run = makeValidRun({
    campaignId: '004',
    osbornTechAdded: ['1', '3'],
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        communityServiceCard: '1',
        reputationCalculator: {
          victoryPoints: 4,
          noMinionsInPlay: true,
          noSideSchemesInPlay: false,
          noMainSchemeThreat: false,
          under18AccelerationTokens: false,
          noHeroDefeated: true,
        },
      },
      scenario2: { status: 'CURRENT', communityServiceCard: '2' },
      scenario3: { status: 'PENDING', wakingNightmareCount: 3 },
      scenario4: { status: 'PENDING', lastOnesStanding: ['Electro', 'Buitre'] },
      scenario5: { status: 'PENDING', finalReputationScore: 12 },
    },
  });
  run.players[0].shieldTech = { cardId: '2', isUpgraded: false };
  run.players[0].advantageAspectCard = 'Carta de aspecto';
  run.players[0].planningAheadCard = 'Carta planificada';
  return run;
}

describe('campaign 004 import validation', () => {
  it('accepts missing optional fields and a complete valid run', () => {
    expect(isValidCampaign004Fields(makeValidRun({ campaignId: '004' }))).toBe(true);
    expect(isValidCampaign004Fields(completeRun())).toBe(true);
  });

  it('ignores other campaigns so their own validators remain authoritative', () => {
    expect(isValidCampaign004Fields(makeValidRun({ campaignId: '001' }))).toBe(true);
  });

  it('rejects invalid player asset shapes, catalog cards and excessive text', () => {
    for (const shieldTech of [
      '1',
      { cardId: 'unknown', isUpgraded: false },
      { cardId: '1', isUpgraded: 'yes' },
    ]) {
      const run = completeRun();
      run.players[0].shieldTech = shieldTech as never;
      expect(isValidCampaign004Fields(run)).toBe(false);
    }
    const text = completeRun();
    text.players[0].advantageAspectCard = 'x'.repeat(51);
    expect(isValidCampaign004Fields(text)).toBe(false);
  });

  it('rejects invalid calculators, duplicate community cards and invalid scenario assets', () => {
    const calculator = completeRun();
    calculator.scenarios.scenario1.reputationCalculator = {
      ...readReputationCalculator(calculator.scenarios.scenario1),
      victoryPoints: -1,
    };
    expect(isValidCampaign004Fields(calculator)).toBe(false);

    const duplicate = completeRun();
    duplicate.scenarios.scenario2.communityServiceCard = '1';
    expect(isValidCampaign004Fields(duplicate)).toBe(false);

    const nightmare = completeRun();
    nightmare.scenarios.scenario3.wakingNightmareCount = 1.5;
    expect(isValidCampaign004Fields(nightmare)).toBe(false);

    const villains = completeRun();
    villains.scenarios.scenario4.lastOnesStanding = ['Electro', 'Electro'];
    expect(isValidCampaign004Fields(villains)).toBe(false);

    const score = completeRun();
    score.scenarios.scenario5.finalReputationScore = 26;
    expect(isValidCampaign004Fields(score)).toBe(false);
  });

  it('rejects duplicate Osborn Tech, duplicate S.H.I.E.L.D. Tech and non-final failures', () => {
    const osborn = completeRun();
    osborn.osbornTechAdded = ['1', '1'];
    expect(isValidCampaign004Fields(osborn)).toBe(false);

    const shield = completeRun();
    shield.players.push({ ...shield.players[0], playerNumber: 2 });
    shield.playerCount = 2;
    expect(isValidCampaign004Fields(shield)).toBe(false);

    const failed = completeRun();
    failed.scenarios.scenario2.status = 'FAILED';
    expect(isValidCampaign004Fields(failed)).toBe(false);
  });

  it('accepts valid unique healedPlayers on every scenario entry', () => {
    const byScenario: Record<string, number[]> = {
      scenario1: [1],
      scenario2: [2],
      scenario3: [1, 2],
      scenario4: [3, 4],
      scenario5: [1, 2, 3, 4],
    };
    for (const [key, healedPlayers] of Object.entries(byScenario)) {
      const run = completeRun();
      run.scenarios[key].healedPlayers = healedPlayers;
      expect(isValidCampaign004Fields(run), key).toBe(true);
    }
  });

  it.each([
    { label: 'a non-array string', value: '1' },
    { label: 'a non-array number', value: 1 },
    { label: 'a non-array object', value: { 1: true } },
    { label: 'a non-integer number', value: [1.5] },
    { label: 'a string entry', value: ['1'] },
    { label: 'a NaN entry', value: [Number.NaN] },
    { label: 'a zero player number', value: [0] },
    { label: 'a player number above four', value: [5] },
    { label: 'a negative player number', value: [-1] },
    { label: 'duplicate player numbers', value: [1, 1] },
  ])('rejects $label in healedPlayers on every scenario', ({ value }) => {
    for (const key of ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5']) {
      const run = completeRun();
      run.scenarios[key].healedPlayers = value as never;
      expect(isValidCampaign004Fields(run), key).toBe(false);
    }
  });

  it('rejects persisted derived values', () => {
    const run = completeRun();
    (run as unknown as Record<string, unknown>).reputationTrackValue = 12;
    expect(isValidCampaign004Fields(run)).toBe(false);
  });
});
