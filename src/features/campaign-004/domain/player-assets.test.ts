import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { setPlayerAssetCard } from './scenario-assets';

function runAt(track: number) {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: {
        status: 'SUCCESSFUL',
        reputationCalculator: {
          victoryPoints: track,
          noMinionsInPlay: false,
          noSideSchemesInPlay: false,
          noMainSchemeThreat: false,
          under18AccelerationTokens: false,
          noHeroDefeated: false,
        },
      },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('campaign 004 player text assets', () => {
  it('stores and clears advantage aspect only at level 9', () => {
    const locked = runAt(8);
    expect(setPlayerAssetCard(locked, 1, 'advantageAspectCard', 'Carta')).toEqual({ ok: false, error: 'ASSET_LOCKED' });
    const run = runAt(9);
    const stored = setPlayerAssetCard(run, 1, 'advantageAspectCard', 'Carta');
    expect(stored.ok).toBe(true);
    if (stored.ok) expect(stored.run.players[0].advantageAspectCard).toBe('Carta');
    const cleared = setPlayerAssetCard(stored.ok ? stored.run : run, 1, 'advantageAspectCard', '');
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.players[0]).not.toHaveProperty('advantageAspectCard');
  });

  it('stores planning ahead only at level 17 and enforces 50 characters', () => {
    expect(setPlayerAssetCard(runAt(16), 1, 'planningAheadCard', 'Carta')).toEqual({ ok: false, error: 'ASSET_LOCKED' });
    const run = runAt(17);
    expect(setPlayerAssetCard(run, 1, 'planningAheadCard', 'x'.repeat(50)).ok).toBe(true);
    expect(setPlayerAssetCard(run, 1, 'planningAheadCard', 'x'.repeat(51))).toEqual({ ok: false, error: 'ASSET_TOO_LONG' });
    expect(setPlayerAssetCard(run, 9, 'planningAheadCard', 'Carta')).toEqual({ ok: false, error: 'UNKNOWN_PLAYER' });
    expect(run.players[0].planningAheadCard).toBeUndefined();
  });
});
