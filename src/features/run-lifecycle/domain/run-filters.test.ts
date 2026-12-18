import { describe, expect, it } from 'vitest';

import { ASPECT_IDS } from './aspect-catalog';
import type { CampaignRun, CampaignStatus, HeroAspect, PlayerData } from './campaign-run';
import {
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidRun,
} from './test-fixtures';
import {
  DEFAULT_RUN_FILTERS,
  countActiveRunFilters,
  filterRunsByFilters,
  hasActiveRunFilters,
  matchesRunFilters,
} from './run-filters';
import type { RunFilters } from './run-filters';

function filters(overrides: Partial<RunFilters> = {}): RunFilters {
  return { ...DEFAULT_RUN_FILTERS, ...overrides };
}

function makePlayer(
  playerNumber: number,
  aspects: readonly HeroAspect[],
): PlayerData {
  return {
    playerNumber,
    playerName: `Player ${playerNumber}`,
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspects: [...aspects],
    currentHp: null,
  };
}

function makeSpiderwomanPlayer(
  playerNumber: number,
  aspects: readonly HeroAspect[],
): PlayerData {
  return {
    ...makePlayer(playerNumber, aspects),
    heroeId: 'SPWO',
    heroeName: 'Spiderwoman',
  };
}

function makeAdamWarlockPlayer(playerNumber: number): PlayerData {
  return {
    ...makePlayer(playerNumber, []),
    heroeId: 'ADWA',
    heroeName: 'Adam Warlock',
  };
}

function makeTwoPlayerRun(overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    playerCount: 2,
    players: [makePlayer(1, ['LEADERSHIP']), makePlayer(2, ['AGGRESSION'])],
    ...overrides,
  });
}

function makeThreePlayerRun(overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    playerCount: 3,
    players: [
      makePlayer(1, ['LEADERSHIP']),
      makePlayer(2, ['AGGRESSION']),
      makePlayer(3, ['PROTECTION']),
    ],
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

function runsByAspect(): CampaignRun[] {
  return [
    makeValidRun({
      runId: 'single-leadership',
      players: [makePlayer(1, ['LEADERSHIP'])],
    }),
    makeValidRun({
      runId: 'single-justice',
      players: [makePlayer(1, ['JUSTICE'])],
    }),
    makeValidRun({
      runId: 'single-protection',
      players: [makePlayer(1, ['PROTECTION'])],
    }),
    makeTwoPlayerRun({ runId: 'two' }),
  ];
}

function runIdsOf(runs: readonly CampaignRun[]): string[] {
  return runs.map((run) => run.runId);
}

describe('DEFAULT_RUN_FILTERS', () => {
  it('uses an empty array for every filter group and matches every run', () => {
    expect(DEFAULT_RUN_FILTERS).toEqual({ playerCounts: [], statuses: [], aspects: [] });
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

  it('is frozen', () => {
    expect(Object.isFrozen(DEFAULT_RUN_FILTERS)).toBe(true);
  });
});

describe('matchesRunFilters', () => {
  it('matches only runs whose player count equals a single selected count', () => {
    const single = makeValidRun({ runId: 'single' });
    const twoPlayers = makeTwoPlayerRun({ runId: 'two' });
    const threePlayers = makeThreePlayerRun({ runId: 'three' });
    const selected = filters({ playerCounts: [2] });

    expect(matchesRunFilters(single, selected)).toBe(false);
    expect(matchesRunFilters(twoPlayers, selected)).toBe(true);
    expect(matchesRunFilters(threePlayers, selected)).toBe(false);
  });

  it('matches a run when its player count is any of the selected values', () => {
    const single = makeValidRun({ runId: 'single' });
    const twoPlayers = makeTwoPlayerRun({ runId: 'two' });
    const threePlayers = makeThreePlayerRun({ runId: 'three' });
    const selected = filters({ playerCounts: [1, 3] });
    const runs = [single, twoPlayers, threePlayers];

    expect(matchesRunFilters(single, selected)).toBe(true);
    expect(matchesRunFilters(twoPlayers, selected)).toBe(false);
    expect(matchesRunFilters(threePlayers, selected)).toBe(true);
    expect(runIdsOf(filterRunsByFilters(runs, selected))).toEqual(['single', 'three']);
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
      expect(matchesRunFilters(run, filters({ statuses: [status] })), `${status}/${run.runId}`).toBe(
        run.status === status,
      );
    }
    expect(runIdsOf(filterRunsByFilters(runs, filters({ statuses: [status] })))).toEqual(expectedIds);
  });

  it('matches a run when its status is any of the selected statuses', () => {
    const runs = runsByStatus();
    const selected = filters({ statuses: ['COMPLETED', 'LOST'] });

    for (const run of runs) {
      const expected = run.status === 'COMPLETED' || run.status === 'LOST';
      expect(matchesRunFilters(run, selected), run.runId).toBe(expected);
    }
    expect(runIdsOf(filterRunsByFilters(runs, selected))).toEqual(['run-completed', 'run-lost']);
  });

  it('matches the aspect when any player has it and rejects runs where none does', () => {
    const runs = runsByAspect();
    const [singleLeadership, singleJustice, , twoPlayers] = runs;

    expect(matchesRunFilters(twoPlayers!, filters({ aspects: ['LEADERSHIP'] }))).toBe(true);
    expect(matchesRunFilters(twoPlayers!, filters({ aspects: ['AGGRESSION'] }))).toBe(true);
    expect(matchesRunFilters(twoPlayers!, filters({ aspects: ['JUSTICE'] }))).toBe(false);
    expect(matchesRunFilters(singleJustice!, filters({ aspects: ['JUSTICE'] }))).toBe(true);
    expect(matchesRunFilters(singleLeadership!, filters({ aspects: ['JUSTICE'] }))).toBe(false);

    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspects: ['AGGRESSION'] })))).toEqual([
      'two',
    ]);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspects: ['JUSTICE'] })))).toEqual([
      'single-justice',
    ]);
  });

  it('matches a run when any player has any of the selected aspects', () => {
    const runs = runsByAspect();
    const selected = filters({ aspects: ['JUSTICE', 'AGGRESSION'] });
    const expectedIds = new Set(['single-justice', 'two']);

    for (const run of runs) {
      expect(matchesRunFilters(run, selected), run.runId).toBe(expectedIds.has(run.runId));
    }
    expect(runIdsOf(filterRunsByFilters(runs, selected))).toEqual(['single-justice', 'two']);
  });

  it('matches a Spiderwoman run when either stored aspect is selected', () => {
    const spiderwoman = makeValidRun({
      runId: 'spiderwoman',
      players: [makeSpiderwomanPlayer(1, ['LEADERSHIP', 'JUSTICE'])],
    });
    const runs = [...runsByAspect(), spiderwoman];

    expect(matchesRunFilters(spiderwoman, filters({ aspects: ['JUSTICE'] }))).toBe(true);
    expect(matchesRunFilters(spiderwoman, filters({ aspects: ['LEADERSHIP'] }))).toBe(true);
    expect(matchesRunFilters(spiderwoman, filters({ aspects: ['PROTECTION'] }))).toBe(false);
    expect(
      matchesRunFilters(spiderwoman, filters({ aspects: ['PROTECTION', 'LEADERSHIP'] })),
    ).toBe(true);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspects: ['LEADERSHIP'] })))).toEqual([
      'single-leadership',
      'two',
      'spiderwoman',
    ]);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspects: ['JUSTICE'] })))).toEqual([
      'single-justice',
      'spiderwoman',
    ]);
  });

  it('matches no aspect filter for an Adam Warlock run', () => {
    const adamWarlock = makeValidRun({
      runId: 'adam-warlock',
      players: [makeAdamWarlockPlayer(1)],
    });
    const runs = [...runsByAspect(), adamWarlock];

    for (const aspect of ASPECT_IDS) {
      expect(matchesRunFilters(adamWarlock, filters({ aspects: [aspect] })), aspect).toBe(false);
    }
    expect(
      matchesRunFilters(adamWarlock, filters({ aspects: ['LEADERSHIP', 'JUSTICE'] })),
    ).toBe(false);
    expect(matchesRunFilters(adamWarlock, DEFAULT_RUN_FILTERS)).toBe(true);
    expect(runIdsOf(filterRunsByFilters(runs, filters({ aspects: ['JUSTICE'] })))).toEqual([
      'single-justice',
    ]);
  });

  it('matches a run through another player when Adam Warlock is also present', () => {
    const mixed = makeValidRun({
      runId: 'adam-plus-justice',
      playerCount: 2,
      players: [makeAdamWarlockPlayer(1), makePlayer(2, ['JUSTICE'])],
    });

    expect(matchesRunFilters(mixed, filters({ aspects: ['JUSTICE'] }))).toBe(true);
    expect(matchesRunFilters(mixed, filters({ aspects: ['LEADERSHIP'] }))).toBe(false);
  });

  it('combines player count and aspect filters with AND', () => {
    const match = makeTwoPlayerRun({
      runId: 'match',
      players: [makePlayer(1, ['LEADERSHIP']), makePlayer(2, ['JUSTICE'])],
    });
    const wrongPlayerCount = makeValidRun({
      runId: 'wrong-player-count',
      players: [makePlayer(1, ['JUSTICE'])],
    });
    const wrongAspect = makeTwoPlayerRun({ runId: 'wrong-aspect' });
    const combined = filters({ playerCounts: [2], aspects: ['JUSTICE'] });
    const runs = [wrongPlayerCount, match, wrongAspect];

    for (const run of runs) {
      expect(matchesRunFilters(run, combined), run.runId).toBe(run === match);
    }
    expect(runIdsOf(filterRunsByFilters(runs, combined))).toEqual(['match']);
  });

  it('combines all active filter groups with AND', () => {
    const match = makeCompletedRun({
      runId: 'match',
      playerCount: 2,
      players: [makePlayer(1, ['LEADERSHIP']), makePlayer(2, ['JUSTICE'])],
    });
    const wrongPlayerCount = makeCompletedRun({
      runId: 'wrong-player-count',
      playerCount: 1,
      players: [makePlayer(1, ['JUSTICE'])],
    });
    const wrongStatus = makeValidRun({
      runId: 'wrong-status',
      playerCount: 2,
      players: [makePlayer(1, ['LEADERSHIP']), makePlayer(2, ['JUSTICE'])],
    });
    const wrongAspect = makeCompletedRun({
      runId: 'wrong-aspect',
      playerCount: 2,
      players: [makePlayer(1, ['LEADERSHIP']), makePlayer(2, ['AGGRESSION'])],
    });
    const combined = filters({
      playerCounts: [2],
      statuses: ['COMPLETED'],
      aspects: ['JUSTICE'],
    });
    const runs = [wrongPlayerCount, wrongStatus, match, wrongAspect];

    for (const run of runs) {
      expect(matchesRunFilters(run, combined), run.runId).toBe(run === match);
    }
    expect(runIdsOf(filterRunsByFilters(runs, combined))).toEqual(['match']);
  });
});

describe('hasActiveRunFilters', () => {
  it('is true for any non-empty filter group', () => {
    expect(hasActiveRunFilters(filters({ playerCounts: [2] }))).toBe(true);
    expect(hasActiveRunFilters(filters({ playerCounts: [1, 3] }))).toBe(true);
    expect(hasActiveRunFilters(filters({ statuses: ['IN_PROGRESS'] }))).toBe(true);
    expect(hasActiveRunFilters(filters({ statuses: ['COMPLETED', 'LOST'] }))).toBe(true);
    expect(hasActiveRunFilters(filters({ aspects: ['JUSTICE'] }))).toBe(true);
    expect(hasActiveRunFilters(filters({ aspects: ['JUSTICE', 'POOL'] }))).toBe(true);
    expect(
      hasActiveRunFilters(
        filters({ playerCounts: [1], statuses: ['COMPLETED'], aspects: ['JUSTICE'] }),
      ),
    ).toBe(true);
  });
});

describe('countActiveRunFilters', () => {
  it('returns 0 for the default filters', () => {
    expect(countActiveRunFilters(DEFAULT_RUN_FILTERS)).toBe(0);
  });

  it('returns the number of checked values in a single populated group', () => {
    expect(countActiveRunFilters(filters({ playerCounts: [1, 2] }))).toBe(2);
    expect(countActiveRunFilters(filters({ statuses: ['COMPLETED', 'LOST'] }))).toBe(2);
    expect(countActiveRunFilters(filters({ aspects: ['JUSTICE', 'POOL', 'AGGRESSION'] }))).toBe(3);
  });

  it('returns the sum of the lengths of all populated groups', () => {
    const combined = filters({
      playerCounts: [1, 3],
      statuses: ['COMPLETED'],
      aspects: ['JUSTICE', 'POOL'],
    });

    expect(countActiveRunFilters(combined)).toBe(5);
  });

  it('does not mutate the input filters', () => {
    const input = Object.freeze({
      playerCounts: Object.freeze([1, 3]),
      statuses: Object.freeze(['COMPLETED' as const]),
      aspects: Object.freeze(['JUSTICE', 'POOL']),
    });

    expect(countActiveRunFilters(input)).toBe(5);
    expect(input).toEqual({
      playerCounts: [1, 3],
      statuses: ['COMPLETED'],
      aspects: ['JUSTICE', 'POOL'],
    });
  });
});

describe('filterRunsByFilters', () => {
  it('preserves the input order and does not mutate the input runs', () => {
    const runs = [
      makeTwoPlayerRun({ runId: 'two-a' }),
      makeValidRun({ runId: 'one-a' }),
      makeTwoPlayerRun({ runId: 'two-b', status: 'COMPLETED' }),
      makeValidRun({ runId: 'one-b', status: 'COMPLETED' }),
    ];
    const playerCountFilter = filters({ playerCounts: [2] });
    const statusFilter = filters({ statuses: ['COMPLETED'] });

    expect(runIdsOf(filterRunsByFilters(runs, playerCountFilter))).toEqual(['two-a', 'two-b']);
    expect(runIdsOf(filterRunsByFilters(runs, statusFilter))).toEqual(['two-b', 'one-b']);
    expect(runIdsOf(filterRunsByFilters(runs, filters()))).toEqual([
      'two-a',
      'one-a',
      'two-b',
      'one-b',
    ]);
    expect(runIdsOf(filterRunsByFilters([], filters()))).toEqual([]);

    expect(runIdsOf(runs)).toEqual(['two-a', 'one-a', 'two-b', 'one-b']);
    expect(playerCountFilter).toEqual({ playerCounts: [2], statuses: [], aspects: [] });
    expect(statusFilter).toEqual({ playerCounts: [], statuses: ['COMPLETED'], aspects: [] });
  });
});
