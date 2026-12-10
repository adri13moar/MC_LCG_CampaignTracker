import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  EVIDENCE_CARDS,
  DEDUCTION_GRIDS,
  THUNDERBOLTS,
  CAMPAIGN_008_SCENARIOS,
} from './catalogs';
import {
  readAdaptoidUpgrades,
  readAssignedEvidence,
  readGuessedMole,
  readRevealedEvidence,
  readRemainingSecrets,
  readSurvivingThunderbolts,
} from './run-fields';

function run008(): CampaignRun {
  return makeValidRun({
    campaignId: '008',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('campaign 008 catalogs and readers', () => {
  it('transcribes the 9 cards, 27 grid rows, 10 Thunderbolts and 5 scenarios', () => {
    expect(EVIDENCE_CARDS).toHaveLength(9);
    expect(EVIDENCE_CARDS.filter((card) => card.type === 'MEANS')).toHaveLength(3);
    expect(EVIDENCE_CARDS.filter((card) => card.type === 'MOTIVE')).toHaveLength(3);
    expect(EVIDENCE_CARDS.filter((card) => card.type === 'OPPORTUNITY')).toHaveLength(3);
    expect(DEDUCTION_GRIDS.map((grid) => grid.rows.length)).toEqual([9, 9, 9]);
    expect(DEDUCTION_GRIDS.flatMap((grid) => grid.rows)).toHaveLength(27);
    expect(THUNDERBOLTS).toHaveLength(10);
    expect(CAMPAIGN_008_SCENARIOS.map((scenario) => scenario.name)).toEqual([
      'Viuda Negra',
      'Batroc',
      'M.O.D.O.K.',
      'Thunderbolts',
      'Barón Zemo',
    ]);
  });

  it('reads documented defaults', () => {
    const run = run008();
    expect(readRevealedEvidence(run, 1)).toBeNull();
    expect(readRemainingSecrets(run, 1)).toEqual({
      medicalDirector: 2,
      surveillanceDirector: 2,
      operationsDirector: 2,
    });
    expect(readAdaptoidUpgrades(run)).toEqual({
      flightUpgrade: false,
      sarahGarzaUpgrade: false,
      psionicUpgrade: false,
      strengthUpgrade: false,
    });
    expect(readSurvivingThunderbolts(run)).toEqual([]);
    expect(readGuessedMole(run)).toBeNull();
    expect(readAssignedEvidence(run)).toEqual([]);
  });
});
