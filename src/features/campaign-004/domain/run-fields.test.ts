import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  createDefaultReputationCalculator,
  readOsbornTechAdded,
  readReputationCalculator,
} from './run-fields';

describe('campaign 004 additive run fields', () => {
  it('reads complete calculator defaults without rewriting missing stored data', () => {
    const scenario = {};
    expect(readReputationCalculator(scenario)).toEqual({
      victoryPoints: 0,
      noMinionsInPlay: false,
      noSideSchemesInPlay: false,
      noMainSchemeThreat: false,
      under18AccelerationTokens: false,
      noHeroDefeated: false,
    });
    expect(scenario).toEqual({});
    expect(readOsbornTechAdded({})).toEqual([]);
  });

  it('returns a fresh default calculator for each first write', () => {
    const first = createDefaultReputationCalculator();
    const second = createDefaultReputationCalculator();
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    first.victoryPoints = 4;
    first.noHeroDefeated = true;
    expect(second.victoryPoints).toBe(0);
    expect(second.noHeroDefeated).toBe(false);
  });

  it('keeps complete campaign 004 player, scenario and run values', () => {
    const calculator = {
      victoryPoints: 7,
      noMinionsInPlay: true,
      noSideSchemesInPlay: false,
      noMainSchemeThreat: true,
      under18AccelerationTokens: false,
      noHeroDefeated: true,
    };
    expect(readReputationCalculator({ reputationCalculator: calculator })).toEqual(calculator);
    expect(readOsbornTechAdded({ osbornTechAdded: ['1', '4'] })).toEqual(['1', '4']);

    const run = makeValidRun({
      campaignId: '004',
      osbornTechAdded: ['1', '4'],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.players[0].shieldTech = { cardId: '2', isUpgraded: false };
    run.players[0].advantageAspectCard = 'Carta de aspecto';
    run.players[0].planningAheadCard = 'Carta planificada';
    run.scenarios.scenario1.reputationCalculator = calculator;
    run.scenarios.scenario3.wakingNightmareCount = 3;
    run.scenarios.scenario4.lastOnesStanding = ['Electro'];
    run.scenarios.scenario5.finalReputationScore = 12;

    expect(run.players[0].shieldTech).toEqual({ cardId: '2', isUpgraded: false });
    expect(run.scenarios.scenario1.reputationCalculator).toEqual(calculator);
    expect(run.scenarios.scenario3.wakingNightmareCount).toBe(3);
    expect(run.scenarios.scenario4.lastOnesStanding).toEqual(['Electro']);
    expect(run.scenarios.scenario5.finalReputationScore).toBe(12);
  });
});
