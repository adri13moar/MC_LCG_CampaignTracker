import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  ScenarioEntry,
} from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  Campaign006HealFailureReason,
  Campaign006HeroLookup,
} from './expert-heal';
import {
  canHealCampaign006,
  healCampaign006,
  readHealedPlayers,
} from './expert-heal';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign006HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign006HeroLookup = () => undefined;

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

function makeRun006(options: RunOptions = {}): CampaignRun {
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
    runId: '006-HEAL-TEST',
    campaignId: '006',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-12-10',
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players,
    scenarios: scenarios ?? defaultScenarios,
  });
}

interface RefusalCase {
  name: string;
  reason: Campaign006HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    lookup?: Campaign006HeroLookup;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun006({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun006({ status }), playerNumber: 1 }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({ run: makeRun006({ scenario1Status }), playerNumber: 1 }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({
      run: makeRun006({ activeScenario: 'none' }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun006(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun006(), playerNumber: 1, lookup: missingLookup }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${currentHp})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun006({ currentHp }), playerNumber: 1 }),
  })),
  {
    name: 'player already healed in the active scenario',
    reason: 'ALREADY_HEALED',
    create: () => {
      const run = makeRun006();
      run.scenarios.scenario2.healedPlayers = [1];
      return { run, playerNumber: 1 };
    },
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 006 healedPlayers reading', () => {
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
  });

  it('returns a fresh array so callers cannot mutate stored data', () => {
    const scenario: { healedPlayers?: number[] } = { healedPlayers: [2] };

    const healed = readHealedPlayers(scenario, 4);
    expect(healed).toEqual([2]);
    healed.push(1);

    expect(scenario.healedPlayers).toEqual([2]);
  });
});

describe('campaign 006 Expert heal eligibility', () => {
  it('allows healing a damaged Expert player', () => {
    const heroLookup = vi.fn<Campaign006HeroLookup>(defaultLookup);

    expect(canHealCampaign006(makeRun006(), 1, heroLookup)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('allows healing when the player is at zero HP', () => {
    expect(canHealCampaign006(makeRun006({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      expect(
        canHealCampaign006(makeRun006({ activeScenario }), 1, defaultLookup),
      ).toBe(true);
    },
  );

  it.each(refusalCases)(
    'refuses $name with $reason and matches heal eligibility',
    ({ create, reason }) => {
      const { run, playerNumber, lookup = defaultLookup } = create();
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign006(run, playerNumber, lookup)).toBe(false);
      const result = healCampaign006(run, playerNumber, lookup);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 006 Expert heal effects', () => {
  it('restores printed HP, appends the player to the active scenario and leaves the source untouched', () => {
    const run = makeRun006({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign006HeroLookup>(() => ({ heroePrintedHp: PRINTED_HP }));
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign006(run, 1, heroLookup);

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
    expect(canHealCampaign006(result.run, 1, defaultLookup)).toBe(false);
  });

  it('restores printed HP even from zero', () => {
    const result = healCampaign006(makeRun006({ currentHp: 0 }), 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
  });

  it('uses the injected hero lookup to determine printed HP', () => {
    const run = makeRun006({ currentHp: 2 });
    const heroLookup = vi.fn<Campaign006HeroLookup>(() => ({ heroePrintedHp: 12 }));

    expect(canHealCampaign006(run, 1, heroLookup)).toBe(true);
    const result = healCampaign006(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: 12 });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(12);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('reports UNKNOWN_HERO from the injected lookup without drawing randomness', () => {
    const heroLookup = vi.fn<Campaign006HeroLookup>(() => undefined);
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign006(makeRun006(), 1, heroLookup);

    expect(result).toEqual({ ok: false, reason: 'UNKNOWN_HERO' });
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'appends the healed player to the current %s without clobbering previous entries',
    (activeScenario) => {
      const run = makeRun006({ activeScenario, playerCount: 2 });
      run.scenarios[activeScenario].healedPlayers = [2];
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign006(run, 1, defaultLookup)).toBe(true);
      const result = healCampaign006(run, 1, defaultLookup);

      expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
      if (!result.ok) return;
      expect(result.run.scenarios[activeScenario].healedPlayers).toEqual([2, 1]);
      expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );

  it('leaves other scenarios and other players untouched', () => {
    const run = makeRun006({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    run.scenarios.scenario3.healedPlayers = [2];
    const before = structuredClone(run);

    const result = healCampaign006(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([2]);
    expect(result.run.players[1].currentHp).toBe(4);
    expect(result.run.players[1].playerNumber).toBe(2);
    expect(run).toEqual(before);
  });

  it('allows at most one heal per player per scenario setup', () => {
    const first = healCampaign006(makeRun006(), 1, defaultLookup);

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const before = structuredClone(first.run);

    expect(canHealCampaign006(first.run, 1, defaultLookup)).toBe(false);
    expect(healCampaign006(first.run, 1, defaultLookup)).toEqual({
      ok: false,
      reason: 'ALREADY_HEALED',
    });
    expect(first.run).toEqual(before);
  });

  it('allows the same player to heal again in a later scenario setup', () => {
    const run = makeRun006({ activeScenario: 'scenario3' });
    run.scenarios.scenario2.healedPlayers = [1];

    const result = healCampaign006(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
  });
});
