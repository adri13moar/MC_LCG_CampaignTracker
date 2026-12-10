import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  resetSideSchemesForScenario,
  setSideSchemeAchieved,
  setSideSchemeScenario,
} from './side-schemes';

function run006(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '006',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'CURRENT' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 006 side schemes', () => {
  it('assigns a scheme to a current scenario and requires an assignment for achievement', () => {
    const run = run006();
    const assigned = setSideSchemeScenario(run, 0, 2);
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    expect(assigned.run.playerSideSchemes?.[0]?.chosenScenario).toBe(2);

    const unassigned = run006();
    expect(setSideSchemeAchieved(unassigned, 0, true)).toEqual({
      ok: false,
      error: 'SCHEME_NOT_ASSIGNED',
    });

    const achieved = setSideSchemeAchieved(assigned.run, 0, true);
    expect(achieved.ok).toBe(true);
    if (achieved.ok) expect(achieved.run.playerSideSchemes?.[0]?.isAchieved).toBe(true);
  });

  it('rejects assignments to non-current scenarios and clears an assignment', () => {
    const run = run006();
    expect(setSideSchemeScenario(run, 0, 5)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_CURRENT',
    });

    const assigned = setSideSchemeScenario(run, 0, 2);
    if (!assigned.ok) return;
    const cleared = setSideSchemeScenario(assigned.run, 0, null);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.playerSideSchemes?.[0]?.chosenScenario).toBeNull();
  });

  it('keeps isAchieved editable while the assigned scenario is successful', () => {
    const run = run006();
    run.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 3, isAchieved: true, isLocked: false },
    ];
    const toggled = setSideSchemeAchieved(run, 0, false);
    expect(toggled.ok).toBe(true);
    if (toggled.ok) expect(toggled.run.playerSideSchemes?.[0]?.isAchieved).toBe(false);
  });

  it('locks unachieved schemes and resets achieved ones on a full reversion', () => {
    const run = run006();
    run.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 3, isAchieved: true, isLocked: false },
      { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: 3, isAchieved: false, isLocked: false },
      { schemeKey: 'GEAR_UP', chosenScenario: 4, isAchieved: false, isLocked: false },
    ];

    const next = structuredClone(run);
    resetSideSchemesForScenario(next, 3);

    expect(next.playerSideSchemes?.[0]).toEqual({
      schemeKey: 'GATHER_THE_TEAM',
      chosenScenario: null,
      isAchieved: false,
      isLocked: false,
    });
    expect(next.playerSideSchemes?.[1]).toEqual({
      schemeKey: 'ESTABLISH_SAFE_HAVEN',
      chosenScenario: 3,
      isAchieved: false,
      isLocked: true,
    });
    expect(next.playerSideSchemes?.[2]?.isLocked).toBe(false);
  });

  it('rejects changes to a locked scheme', () => {
    const run = run006();
    run.playerSideSchemes = [
      { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 2, isAchieved: false, isLocked: true },
    ];
    expect(setSideSchemeScenario(run, 0, 4)).toEqual({ ok: false, error: 'SCHEME_LOCKED' });
    expect(setSideSchemeAchieved(run, 0, true)).toEqual({ ok: false, error: 'SCHEME_LOCKED' });
  });
});
