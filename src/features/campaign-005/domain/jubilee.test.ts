import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { readEffectiveJubilee, setJubileeInPlay, setJubileeRemoved } from './jubilee';

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'CURRENT' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 005 Jubilee cascade', () => {
  it('reads absent state as not removed and not in play', () => {
    expect(readEffectiveJubilee(run005())).toEqual({
      scenario2InPlay: false,
      scenario3InPlay: false,
      scenario3Removed: false,
      scenario4InPlay: false,
      scenario4Removed: false,
      scenario3InPlayLocked: false,
      scenario3RemovedLocked: false,
      scenario4InPlayLocked: false,
      scenario4RemovedLocked: false,
    });
  });

  it('locks in-play changes while Jubilee is removed', () => {
    const run = run005();
    run.jubileeState = { scenario3Removed: true };
    expect(setJubileeInPlay(run, 3, true)).toEqual({ ok: false, error: 'JUBILEE_LOCKED' });
  });

  it('keeps scenario 2 independent from the cascade', () => {
    const run = run005();
    const inPlay = setJubileeInPlay(run, 2, true);
    expect(inPlay.ok).toBe(true);
    if (!inPlay.ok) return;

    const removed = setJubileeRemoved(inPlay.run, 3, true);
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(readEffectiveJubilee(removed.run).scenario2InPlay).toBe(true);
  });

  it('cascades a scenario 3 removal into scenario 4 and locks the controls', () => {
    const run = run005();
    run.jubileeState = { scenario3InPlay: true, scenario4InPlay: true };
    run.scenarios.scenario4 = { status: 'CURRENT' };

    const removed = setJubileeRemoved(run, 3, true);
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;

    const effective = readEffectiveJubilee(removed.run);
    expect(effective.scenario3Removed).toBe(true);
    expect(effective.scenario3InPlay).toBe(false);
    expect(effective.scenario3InPlayLocked).toBe(true);
    expect(effective.scenario4Removed).toBe(true);
    expect(effective.scenario4InPlay).toBe(false);
    expect(effective.scenario4InPlayLocked).toBe(true);
    expect(effective.scenario4RemovedLocked).toBe(true);
    expect(removed.run.jubileeState?.scenario3InPlay).toBe(true);
    expect(removed.run.jubileeState?.scenario4InPlay).toBe(true);
  });

  it('restores the stored in-play values when the removal is reverted', () => {
    const run = run005();
    run.jubileeState = { scenario3InPlay: true, scenario4InPlay: true };
    run.scenarios.scenario4 = { status: 'CURRENT' };

    const removed = setJubileeRemoved(run, 3, true);
    if (!removed.ok) return;
    removed.run.scenarios.scenario3 = { status: 'CURRENT' };

    const reverted = setJubileeRemoved(removed.run, 3, false);
    expect(reverted.ok).toBe(true);
    if (!reverted.ok) return;
    const effective = readEffectiveJubilee(reverted.run);
    expect(effective.scenario3InPlay).toBe(true);
    expect(effective.scenario4InPlay).toBe(true);
    expect(effective.scenario4Removed).toBe(false);
    expect(effective.scenario4InPlayLocked).toBe(false);
  });

  it('supports a scenario 4 removal without touching scenario 3', () => {
    const run = run005();
    run.scenarios.scenario4 = { status: 'CURRENT' };
    run.jubileeState = { scenario3InPlay: true, scenario4InPlay: true };

    const removed = setJubileeRemoved(run, 4, true);
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    const effective = readEffectiveJubilee(removed.run);
    expect(effective.scenario3Removed).toBe(false);
    expect(effective.scenario3InPlay).toBe(true);
    expect(effective.scenario4Removed).toBe(true);
    expect(effective.scenario4InPlay).toBe(false);
  });

  it('locks cascaded removals and rejects pending or terminal edits', () => {
    const run = run005();
    run.jubileeState = { scenario3Removed: true };
    run.scenarios.scenario4 = { status: 'CURRENT' };
    expect(setJubileeRemoved(run, 4, false)).toEqual({ ok: false, error: 'JUBILEE_LOCKED' });

    const pending = run005();
    expect(setJubileeInPlay(pending, 4, true)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
    expect(setJubileeRemoved({ ...run005(), status: 'COMPLETED' }, 3, true)).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });
});
