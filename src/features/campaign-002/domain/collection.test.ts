import { describe, expect, it } from 'vitest';

import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  availableArtifacts,
  eligibleArtifacts,
  isPowerGemEditable,
  powerGemHeroOptions,
  readCollectionEntry,
} from './collection';

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}) {
  return makeValidRun({
    campaignId: '002',
    playerCount: 2,
    players: [
      { playerNumber: 1, ...makeValidNormalPlayer() },
      { playerNumber: 2, ...makeValidNormalPlayer({ heroeName: 'Iron Man', heroeId: 'IRMN' }) },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 002 artifacts, collection and power gem', () => {
  it('offers only the four victory side-scheme artifacts', () => {
    expect(eligibleArtifacts().map((artifact) => artifact.setNumber)).toEqual(['6', '7', '8', '9']);
    expect(eligibleArtifacts().every((artifact) => artifact.victory)).toBe(true);
    expect(eligibleArtifacts().every((artifact) => artifact.type === 'side_scheme')).toBe(true);
  });

  it('removes artifacts already in the victory display from the dropdown', () => {
    const run = run002();
    run.galacticArtifacts = ['6', '9'];

    expect(availableArtifacts(run).map((artifact) => artifact.setNumber)).toEqual(['7', '8']);

    run.galacticArtifacts = ['6', '7', '8', '9'];
    expect(availableArtifacts(run)).toEqual([]);
  });

  it('trims collection entries and rejects blank ones', () => {
    expect(readCollectionEntry('  Carta A  ')).toBe('Carta A');
    expect(readCollectionEntry('Carta A')).toBe('Carta A');
    expect(readCollectionEntry('   ')).toBeNull();
    expect(readCollectionEntry('')).toBeNull();
  });

  it('enables the power gem only while scenario 4 is current', () => {
    expect(isPowerGemEditable(run002())).toBe(true);

    for (const status of ['PENDING', 'FAILED', 'SUCCESSFUL'] as const) {
      const run = run002({
        scenarios: {
          scenario1: { status: 'SUCCESSFUL' },
          scenario2: { status: 'SUCCESSFUL' },
          scenario3: { status: 'SUCCESSFUL' },
          scenario4: { status },
          scenario5: { status: 'PENDING' },
        },
      });
      expect(isPowerGemEditable(run)).toBe(false);
    }
  });

  it('offers the current hero names in player order', () => {
    expect(powerGemHeroOptions(run002())).toEqual(['Spider-Man', 'Iron Man']);
  });
});
