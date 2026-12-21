import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  ScenarioEntry,
} from '../../run-lifecycle/domain/campaign-run';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import { changeStatus } from '../../run-lifecycle/domain/lifecycle';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  Campaign005HealFailureReason,
  Campaign005HealResult,
  Campaign005HeroLookup,
} from './expert-heal';
import {
  canHealCampaign005,
  healCampaign005,
  readHealedPlayers,
} from './expert-heal';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign005HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign005HeroLookup = () => undefined;

type ActiveScenario = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5';

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  scenario1Status?: ScenarioEntry['status'];
  activeScenario?: ActiveScenario | 'none';
  scenarios?: Record<string, ScenarioEntry>;
  currentHp?: number | null;
  playerCount?: number;
  heroeId?: string;
}

function makeRun005(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    scenario1Status = 'SUCCESSFUL',
    activeScenario = 'scenario2',
    scenarios,
    currentHp = 5,
    playerCount = 1,
    heroeId = HEROE_ID,
  } = options;

  const players = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId };
    return {
      playerNumber,
      ...(campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared)),
    };
  });

  const defaultScenarios: Record<string, ScenarioEntry> = {
    scenario1: { status: scenario1Status },
    scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
    scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
    scenario4: { status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING' },
    scenario5: { status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING' },
  };

  return makeValidRun({
    runId: '005-HEAL-TEST',
    campaignId: '005',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-12-10',
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players,
    scenarios: scenarios ?? defaultScenarios,
  });
}

describe('campaign 005 healedPlayers reading', () => {
  it('defaults to an empty list without writing the field', () => {
    const scenario: { healedPlayers?: number[] } = {};

    expect(readHealedPlayers(scenario, 4)).toEqual([]);
    expect(readHealedPlayers(undefined, 4)).toEqual([]);
    expect('healedPlayers' in scenario).toBe(false);
  });

  it('keeps only valid player numbers, removes duplicates and preserves order', () => {
    expect(readHealedPlayers({ healedPlayers: [2, 2, 1, 5, 0, 1.5] }, 4)).toEqual([2, 1]);
    expect(
      readHealedPlayers(
        { healedPlayers: [Number.NaN, 3, Number.POSITIVE_INFINITY, -1, 4] },
        4,
      ),
    ).toEqual([3, 4]);
    expect(readHealedPlayers({ healedPlayers: [1, 2, 3, 4] }, 4)).toEqual([1, 2, 3, 4]);
    expect(readHealedPlayers({ healedPlayers: [1, 2, 3, 4] }, 2)).toEqual([1, 2]);
    expect(
      readHealedPlayers({ healedPlayers: ['1' as unknown as number, 2] }, 4),
    ).toEqual([2]);
  });

  it('returns a fresh array so callers cannot mutate stored data', () => {
    const scenario: { healedPlayers?: number[] } = { healedPlayers: [2] };

    const healed = readHealedPlayers(scenario, 4);
    expect(healed).toEqual([2]);
    healed.push(1);

    expect(scenario.healedPlayers).toEqual([2]);
  });
});

interface RefusalCase {
  name: string;
  reason: Campaign005HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    lookup?: Campaign005HeroLookup;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun005({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun005({ status }), playerNumber: 1 }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({ run: makeRun005({ scenario1Status }), playerNumber: 1 }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({
      run: makeRun005({ activeScenario: 'none' }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun005(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun005(), playerNumber: 1, lookup: missingLookup }),
  },
  {
    name: 'unknown hero with non-numeric printed HP',
    reason: 'UNKNOWN_HERO',
    create: () => ({
      run: makeRun005(),
      playerNumber: 1,
      lookup: () => ({ heroePrintedHp: Number.NaN }),
    }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun005({ currentHp }), playerNumber: 1 }),
  })),
  {
    name: 'player already healed in the active scenario',
    reason: 'ALREADY_HEALED',
    create: () => {
      const run = makeRun005();
      run.scenarios.scenario2.healedPlayers = [1];
      return { run, playerNumber: 1 };
    },
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 005 Expert heal eligibility', () => {
  it('allows healing a damaged Expert player', () => {
    const heroLookup = vi.fn<Campaign005HeroLookup>(defaultLookup);

    expect(canHealCampaign005(makeRun005(), 1, heroLookup)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('allows healing when the player is at zero HP', () => {
    expect(canHealCampaign005(makeRun005({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      expect(
        canHealCampaign005(makeRun005({ activeScenario }), 1, defaultLookup),
      ).toBe(true);
    },
  );

  it.each(refusalCases)(
    'refuses $name with $reason and matches heal eligibility',
    ({ create, reason }) => {
      const { run, playerNumber, lookup = defaultLookup } = create();
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign005(run, playerNumber, lookup)).toBe(false);
      const result: Campaign005HealResult = healCampaign005(run, playerNumber, lookup);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 005 Expert heal effects', () => {
  it('restores printed HP, marks the active scenario and leaves the source unchanged', () => {
    const run = makeRun005({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign005HeroLookup>(() => ({ heroePrintedHp: PRINTED_HP }));
    const randomSpy = vi.spyOn(Math, 'random');

    const result: Campaign005HealResult = healCampaign005(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual(['ok', 'printedHp', 'run']);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
    expect(result.run.players[1].currentHp).toBe(4);
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
    expect(canHealCampaign005(result.run, 1, defaultLookup)).toBe(false);
  });

  it('restores printed HP even from zero', () => {
    const result = healCampaign005(makeRun005({ currentHp: 0 }), 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
  });

  it('uses the injected hero lookup to determine printed HP', () => {
    const run = makeRun005({ currentHp: 2 });
    const heroLookup = vi.fn<Campaign005HeroLookup>(() => ({ heroePrintedHp: 12 }));

    expect(canHealCampaign005(run, 1, heroLookup)).toBe(true);
    const result = healCampaign005(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: 12 });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(12);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'appends the healed player to the current %s without clobbering previous entries',
    (activeScenario) => {
      const run = makeRun005({ activeScenario, playerCount: 2 });
      run.scenarios[activeScenario].healedPlayers = [2];

      expect(canHealCampaign005(run, 1, defaultLookup)).toBe(true);
      const result: Campaign005HealResult = healCampaign005(run, 1, defaultLookup);

      expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
      if (!result.ok) return;
      expect(result.run.scenarios[activeScenario].healedPlayers).toEqual([2, 1]);
      expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
    },
  );

  it('keeps other players and scenarios untouched and blocks a second heal for the same player', () => {
    const run = makeRun005({ playerCount: 2, activeScenario: 'scenario3' });
    run.scenarios.scenario2.healedPlayers = [2];
    run.players[1].currentHp = 3;

    const result = healCampaign005(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([2]);
    expect(result.run.players[1].currentHp).toBe(3);
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([1]);
    expect(canHealCampaign005(result.run, 1, defaultLookup)).toBe(false);
    expect(canHealCampaign005(result.run, 2, defaultLookup)).toBe(true);
  });
});

describe('campaign 005 healedPlayers across shared run reopening', () => {
  it('preserves scenario 5 healedPlayers when reopening a completed run sets it to CURRENT', async () => {
    const run = makeValidRun({
      runId: '005-HEAL-REOPEN',
      campaignId: '005',
      status: 'COMPLETED',
      endDate: '2026-12-09',
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 10 }) }],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL' },
        scenario4: { status: 'SUCCESSFUL' },
        scenario5: { status: 'SUCCESSFUL', healedPlayers: [1] },
      },
    });
    const before = structuredClone(run);
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', '2026-12-10');

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.scenarios.scenario5.status).toBe('CURRENT');
    expect(reopened.scenarios.scenario5.healedPlayers).toEqual([1]);
    expect(run).toEqual(before);
  });
});
