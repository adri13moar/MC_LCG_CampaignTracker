import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  drawScenario2Marauder,
  resetDefeatedMarauders,
  setDefeatedMarauder,
} from './marauders';

function run006(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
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
    ...overrides,
  });
}

describe('campaign 006 Marauders', () => {
  it('sets, clears and rejects duplicate Marauders', () => {
    const first = setDefeatedMarauder(run006(), 0, 'ARCLIGHT');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = setDefeatedMarauder(first.run, 1, 'BLOCKBUSTER');
    if (!second.ok) return;
    expect(second.run.defeatedMarauders).toEqual(['ARCLIGHT', 'BLOCKBUSTER']);

    expect(setDefeatedMarauder(second.run, 2, 'ARCLIGHT')).toEqual({
      ok: false,
      error: 'MARAUDER_ALREADY_SELECTED',
    });

    const cleared = setDefeatedMarauder(second.run, 0, null);
    if (cleared.ok) expect(cleared.run.defeatedMarauders).toEqual(['BLOCKBUSTER']);
  });

  it('requires scenario 1 to be current and resets the selection and draw', () => {
    const run = run006({ scenarios: { ...run006().scenarios, scenario1: { status: 'SUCCESSFUL' } } });
    expect(setDefeatedMarauder(run, 0, 'ARCLIGHT')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });

    const current = run006();
    current.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
    current.marauderScenario2 = 'VERTIGO';
    const reset = resetDefeatedMarauders(current);
    expect(reset.ok).toBe(true);
    if (reset.ok) {
      expect(reset.run.defeatedMarauders).toEqual([]);
      expect(reset.run.marauderScenario2).toBeNull();
    }
  });

  it('draws one remaining Marauder once scenario 2 is current', () => {
    const run = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];

    const drawn = drawScenario2Marauder(run, () => 0.99);
    expect(drawn.ok).toBe(true);
    if (drawn.ok) {
      expect(drawn.marauder).toBe('VERTIGO');
      expect(drawn.run.marauderScenario2).toBe('VERTIGO');
    }

    expect(drawScenario2Marauder(drawn.ok ? drawn.run : run, () => 0)).toEqual({
      ok: false,
      error: 'ALREADY_DRAWN',
    });

    const incomplete = run006({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    incomplete.defeatedMarauders = ['ARCLIGHT'];
    expect(drawScenario2Marauder(incomplete)).toEqual({
      ok: false,
      error: 'MARAUDERS_INCOMPLETE',
    });
  });
});
