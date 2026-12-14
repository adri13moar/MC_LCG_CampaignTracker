import { describe, expect, it } from 'vitest';

import type { CampaignRun, CampaignStatus, HeroAspect, PlayerData } from './campaign-run';
import {
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidNormalPlayer,
  makeValidRun,
} from './test-fixtures';
import {
  DEFAULT_RUN_FILTERS,
  filterRunsByFilters,
  hasActiveRunFilters,
  matchesRunFilters,
} from './run-filters';
import type { RunFilters } from './run-filters';

function filters(overrides: Partial<RunFilters> = {}): RunFilters {
  return { ...DEFAULT_RUN_FILTERS, ...overrides };
}

function makePlayer(playerNumber: number, aspect: HeroAspect): PlayerData {
  return { ...makeValidNormalPlayer({ aspect }), playerNumber };
}

function makeTwoPlayerRun(overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    playerCount: 2,
    players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'AGGRESSION')],
    ...overrides,
  });
}

function runsByStatus(): CampaignRun[] {
  return [
    makeValidRun({ runId: 'run-in-progress', status: 'IN_PROGRESS' }),
    makeCompletedRun({ runId: 'run-completed' }),
    makeLostRun({ runId: 'run-lost' }),
    makeAbandonedRun({ runId: 'run-abandoned' }),
  ];
}

function runIdsOf(runs: readonly CampaignRun[]): string[] {
  return runs.map((run) => run.runId);
}

describe('DEFAULT_RUN_FILTERS', () => {
  it('uses null for every filter and matches every run', () => {
    expect(DEFAULT_RUN_FILTERS).toEqual({ playerCount: null, status: null, aspect: null });
    expect(hasActiveRunFilters(DEFAULT_RUN_FILTERS)).toBe(false);

    const runs = [
      makeValidRun({ runId: 'single' }),
      makeTwoPlayerRun({ runId: 'two', status: 'LOST' }),
      makeAbandonedRun({ runId: 'abandoned' }),
    ];

    for (const run of runs) {
      expect(matchesRunFilters(run, DEFAULT_RUN_FILTERS), run.runId).toBe(true);
    }
    expect(runIdsOf(filterRunsByFilters(runs, DEFAULT_RUN_FILTERS))).toEqual(runIdsOf(runs));
  });
});

describe('matchesRunFilters', () => {
  it('matches the player count exactly', () => {
    const single = makeValidRun({ runId: 'single' });
    const twoPlayers = makeTwoPlayerRun({ runId: 'two' });

    expect(matchesRunFilters(single, filters({ playerCount: 1 }))).toBe(true);
    expect(matchesRunFilters(single, filters({ playerCount: 2 }))).toBe(false);
    expect(matchesRunFilters(twoPlayers, filters({ playerCount: 2 }))).toBe(true);
    expect(matchesRunFilters(twoPlayers, filters({ playerCount: 1 }))).toBe(false);
  });

  const statuses: readonly CampaignStatus[] = [
    'IN_PROGRESS',
    'COMPLETED',
    'LOST',
    'ABANDONED',
  ];

  it.each(statuses)('matches the %s status exactly', (status) => {
    const runs = runsByStatus();
    const expectedIds = runs
      .filter((run) => run.status === status)
      .map((run) => run.runId);

    for (const run of runs) {
      expect(matchesRunFilters(run, filters({ status })), `${status}/${run.runId}`).toBe(
        run.status === status,
      );
    }
    expect(runIdsOf(filterRunsByFilters(runs, filters({ status })))).toEqual(expectedIds);
  });

  it('matches the aspect when any player has it and rejects runs where none does', () => {
    const singleLeadership = makeValidRun({ runId: 'single-leadership' });
    const singleJustice = makeValidRun({
      runId: 'single-justice',
      players: [makePlayer(1, 'JUSTICE')],
    });
    const twoPlayers = makeTwoPlayerRun({ runId: 'two' });
    const runs = [singleLeadership, singleJustice, twoPlayers];

    expect(matchesRunFilters(twoPlayers, filters({ aspect: 'LEADERSHIP' }))).toBe(true);
    expect(matchesRunFilters(twoPlayers, filters({ aspect: 'AGGRESSION' }))).toBe(true);
    expect(matchesRunFilters(twoPlayers, filters({ aspect: 'JUSTICE' }))).toBe(false);
    expect(matchesRunFilters(singleLeadership, filters({ aspect: 'JUSTICE' }))).toBe(false);

    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspect: 'AGGRESSION' })))).toEqual([
      'two',
    ]);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspect: 'JUSTICE' })))).toEqual([
      'single-justice',
    ]);
  });

  it('combines all active filters with AND', () => {
    const match = makeCompletedRun({
      runId: 'match',
      playerCount: 2,
      players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'JUSTICE')],
    });
    const wrongPlayerCount = makeCompletedRun({
      runId: 'wrong-player-count',
      playerCount: 1,
      players: [makePlayer(1, 'JUSTICE')],
    });
    const wrongStatus = makeValidRun({
      runId: 'wrong-status',
      playerCount: 2,
      players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'JUSTICE')],
    });
    const wrongAspect = makeCompletedRun({
      runId: 'wrong-aspect',
      playerCount: 2,
      players: [makePlayer(1, 'LEADERSHIP'), makePlayer(2, 'AGGRESSION')],
    });
    const combined = filters({ playerCount: 2, status: 'COMPLETED', aspect: 'JUSTICE' });
    const runs = [wrongPlayerCount, wrongStatus, match, wrongAspect];

    for (const run of runs) {
      expect(matchesRunFilters(run, combined), run.runId).toBe(run === match);
    }
    expect(runIdsOf(filterRunsByFilters(runs, combined))).toEqual(['match']);
  });
});

describe('hasActiveRunFilters', () => {
  it('is true when any filter is set', () => {
    expect(hasActiveRunFilters(filters({ playerCount: 2 }))).toBe(true);
    expect(hasActiveRunFilters(filters({ status: 'IN_PROGRESS' }))).toBe(true);
    expect(hasActiveRunFilters(filters({ status: 'LOST' }))).toBe(true);
    expect(hasActiveRunFilters(filters({ aspect: 'JUSTICE' }))).toBe(true);
    expect(
      hasActiveRunFilters(filters({ playerCount: 1, status: 'COMPLETED', aspect: 'JUSTICE' })),
    ).toBe(true);
  });
});

describe('filterRunsByFilters', () => {
  it('preserves the input order of the matching runs', () => {
    const runs = [
      makeTwoPlayerRun({ runId: 'two-a' }),
      makeValidRun({ runId: 'one-a' }),
      makeTwoPlayerRun({ runId: 'two-b', status: 'COMPLETED' }),
      makeValidRun({ runId: 'one-b', status: 'COMPLETED' }),
    ];

    expect(runIdsOf(filterRunsByFilters(runs, filters({ playerCount: 2 })))).toEqual([
      'two-a',
      'two-b',
    ]);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ status: 'COMPLETED' })))).toEqual([
      'two-b',
      'one-b',
    ]);
    expect(runIdsOf(filterRunsByFilters(runs, filters()))).toEqual([
      'two-a',
      'one-a',
      'two-b',
      'one-b',
    ]);
    expect(runIdsOf(filterRunsByFilters([], filters()))).toEqual([]);
    expect(runIdsOf(runs)).toEqual(['two-a', 'one-a', 'two-b', 'one-b']);
  });
});
