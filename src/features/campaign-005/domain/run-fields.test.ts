import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  CAMPAIGN_005_DEFEATS,
  CAMPAIGN_005_VICTORY_DISPLAY,
  readCapturedAllies,
  readFuturePastAssignments,
  readFuturePastVictoryDisplay,
  readJubileeState,
  readRoleUpgradesForScenario,
  readScenarioDefeats,
} from './run-fields';

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    ...overrides,
  });
}

describe('campaign 005 fields', () => {
  it('defines the five defeat checkboxes and five victory flags with source labels', () => {
    expect(CAMPAIGN_005_DEFEATS.map((defeat) => [defeat.scenario, defeat.field, defeat.label])).toEqual([
      ['scenario1', 'scaredPoliceDefeated', 'Policías asustados Derrotado'],
      ['scenario2', 'enemyOfMyEnemyDefeated', 'El enemigo de mi enemigo Derrotado'],
      ['scenario3', 'locatePrisonersDefeated', 'Localizar a los prisioneros Derrotado'],
      ['scenario4', 'surpriseAttackDefeated', 'Ataque sorpresa Derrotado'],
      ['scenario5', 'magnetoFortressDefeated', 'Fortaleza de Magneto Derrotado'],
    ]);
    expect(CAMPAIGN_005_VICTORY_DISPLAY).toHaveLength(5);
    expect(CAMPAIGN_005_VICTORY_DISPLAY[0]).toEqual({
      field: 'nimrodInVictoryDisplay',
      card: 'NIMROD',
      label: 'Nimrod en la zona de victoria',
    });
  });

  it('reads absent fields as documented defaults', () => {
    const run = run005();
    expect(readScenarioDefeats(run)).toEqual({
      scaredPoliceDefeated: false,
      enemyOfMyEnemyDefeated: false,
      locatePrisonersDefeated: false,
      surpriseAttackDefeated: false,
      magnetoFortressDefeated: false,
    });
    expect(readFuturePastAssignments(run, 1)).toEqual([]);
    expect(readFuturePastVictoryDisplay(run)).toEqual({
      nimrodInVictoryDisplay: false,
      bastionInVictoryDisplay: false,
      nimrodGateInVictoryDisplay: false,
      bastionsMachinationsInVictoryDisplay: false,
      nanosentinelTechInVictoryDisplay: false,
    });
    expect(readJubileeState(run)).toEqual({
      scenario2InPlay: false,
      scenario3InPlay: false,
      scenario3Removed: false,
      scenario4InPlay: false,
      scenario4Removed: false,
    });
    expect(readCapturedAllies(run)).toEqual({
      scenario2CapturedAllies: [],
      scenario3RemovedAllies: '',
    });
    expect(readRoleUpgradesForScenario(run.players[0], 1)).toEqual([]);
  });

  it('reads complete values and returns fresh copies', () => {
    const run = run005();
    run.players[0].roleUpgradesUsed = { 1: [176, 177] };
    run.scenarioDefeats = { scaredPoliceDefeated: true };
    run.futurePastEncounterDeck = { 1: ['NIMROD'] };
    run.futurePastVictoryDisplay = { bastionInVictoryDisplay: true };
    run.jubileeState = { scenario3Removed: true };
    run.capturedAllies = {
      scenario2CapturedAllies: ['RICTOR'],
      scenario3RemovedAllies: '  Aliado  ',
    };

    expect(readScenarioDefeats(run).scaredPoliceDefeated).toBe(true);
    expect(readFuturePastAssignments(run, 1)).toEqual(['NIMROD']);
    expect(readFuturePastVictoryDisplay(run).bastionInVictoryDisplay).toBe(true);
    expect(readJubileeState(run).scenario3Removed).toBe(true);
    expect(readCapturedAllies(run).scenario2CapturedAllies).toEqual(['RICTOR']);

    const upgrades = readRoleUpgradesForScenario(run.players[0], 1);
    upgrades.push(999);
    expect(run.players[0].roleUpgradesUsed).toEqual({ 1: [176, 177] });

    const allies = readCapturedAllies(run).scenario2CapturedAllies;
    allies.push('WOLFSBANE');
    expect(run.capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);
  });
});
