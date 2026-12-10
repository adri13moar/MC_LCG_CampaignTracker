import { describe, expect, it } from 'vitest';

import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  clampEvasionCounters,
  headhunterDefeatCount,
  headhunterEncounterSet,
  isEvasionRequired,
  pincerManeuverThreat,
} from './scenario-data';

function run002(overrides: Parameters<typeof makeValidRun>[0] = {}) {
  return makeValidRun({
    campaignId: '002',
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

function withEvasion(evasionCounters: number | null) {
  return run002({
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL', evasionCounters },
      scenario5: { status: 'CURRENT' },
    },
  });
}

describe('campaign 002 headhunter and evasion', () => {
  it('counts defeated headhunters in scenarios 1-4 and excludes scenario 5', () => {
    const run = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', headhunterDefeated: true },
        scenario2: { status: 'SUCCESSFUL', headhunterDefeated: false },
        scenario3: { status: 'CURRENT', headhunterDefeated: true },
        scenario4: { status: 'PENDING', headhunterDefeated: true },
        scenario5: { status: 'PENDING', headhunterDefeated: true },
      },
    });

    expect(headhunterDefeatCount(run)).toBe(3);
  });

  it('adds encounter cards cumulatively at each threshold', () => {
    const keysAt = (count: number) =>
      headhunterEncounterSet(count).map((card) => card.key);

    expect(keysAt(0)).toEqual(['HEADHUNTER']);
    expect(keysAt(1)).toEqual(['HEADHUNTER', 'ON_THE_HUNT']);
    expect(keysAt(2)).toEqual(['HEADHUNTER', 'ON_THE_HUNT', 'DEAD_TO_RIGHTS']);
    expect(keysAt(3)).toEqual([
      'HEADHUNTER',
      'ON_THE_HUNT',
      'DEAD_TO_RIGHTS',
      'HEADHUNTERS_HENCHMAN',
    ]);
    expect(keysAt(4)).toEqual([
      'HEADHUNTER',
      'ON_THE_HUNT',
      'DEAD_TO_RIGHTS',
      'HEADHUNTERS_HENCHMAN',
      'FUGITIVE_RECOVERY',
    ]);
    expect(keysAt(9)).toHaveLength(5);
  });

  it('shows the pincer maneuver threat only while scenario 5 is current', () => {
    expect(pincerManeuverThreat(withEvasion(2))).toBe(1);
    expect(pincerManeuverThreat(withEvasion(0))).toBe(3);
    expect(pincerManeuverThreat(withEvasion(3))).toBe(0);
    expect(pincerManeuverThreat(withEvasion(null))).toBeNull();

    const scenarioFivePending = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL', evasionCounters: 2 },
        scenario5: { status: 'PENDING' },
      },
    });
    expect(pincerManeuverThreat(scenarioFivePending)).toBeNull();

    const scenarioFourCurrent = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT', evasionCounters: 2 },
        scenario5: { status: 'PENDING' },
      },
    });
    expect(pincerManeuverThreat(scenarioFourCurrent)).toBeNull();
  });

  it('clamps evasion counters to the 0-3 range', () => {
    expect(clampEvasionCounters(-2)).toBe(0);
    expect(clampEvasionCounters(0)).toBe(0);
    expect(clampEvasionCounters(2)).toBe(2);
    expect(clampEvasionCounters(3)).toBe(3);
    expect(clampEvasionCounters(8)).toBe(3);
  });

  it('requires an evasion value before scenario 4 can be successful', () => {
    const missing = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT', evasionCounters: null },
        scenario5: { status: 'PENDING' },
      },
    });
    expect(isEvasionRequired(missing)).toBe(true);

    const recorded = run002({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'CURRENT', evasionCounters: 0 },
        scenario5: { status: 'PENDING' },
      },
    });
    expect(isEvasionRequired(recorded)).toBe(false);
  });
});
