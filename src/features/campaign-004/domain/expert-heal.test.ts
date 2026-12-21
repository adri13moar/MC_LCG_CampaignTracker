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
import type { Campaign004ScenarioFields } from './run-fields';
import type {
  Campaign004HealFailureReason,
  Campaign004HeroLookup,
} from './expert-heal';
import {
  canHealCampaign004,
  healCampaign004,
  readHealedPlayers,
} from './expert-heal';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign004HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign004HeroLookup = () => undefined;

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

function makeRun004(options: RunOptions = {}): CampaignRun {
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
    runId: '004-HEAL-TEST',
    campaignId: '004',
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
  reason: Campaign004HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    lookup?: Campaign004HeroLookup;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun004({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun004({ status }), playerNumber: 1 }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({
      run: makeRun004({ scenario1Status, activeScenario: 'none' }),
      playerNumber: 1,
    }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({
      run: makeRun004({ activeScenario: 'none' }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun004(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun004(), playerNumber: 1, lookup: missingLookup }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun004({ currentHp }), playerNumber: 1 }),
  })),
  {
    name: 'player already healed in the active scenario',
    reason: 'ALREADY_HEALED',
    create: () => {
      const run = makeRun004();
      run.scenarios.scenario2.healedPlayers = [1];
      return { run, playerNumber: 1 };
    },
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 004 healedPlayers reading', () => {
  it('defaults to an empty list without writing the field', () => {
    const scenario: Campaign004ScenarioFields = {};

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
      readHealedPlayers(
        { healedPlayers: ['1' as unknown as number, 2] },
        4,
      ),
    ).toEqual([2]);
  });

  it('returns a fresh array so callers cannot mutate stored data', () => {
    const scenario: Campaign004ScenarioFields = { healedPlayers: [2] };

    const healed = readHealedPlayers(scenario, 4);
    expect(healed).toEqual([2]);
    healed.push(1);

    expect(scenario.healedPlayers).toEqual([2]);
  });
});

describe('campaign 004 Expert heal eligibility', () => {
  it('allows healing a damaged Expert player', () => {
    const heroLookup = vi.fn<Campaign004HeroLookup>(defaultLookup);

    expect(canHealCampaign004(makeRun004(), 1, heroLookup)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('allows healing when the player is at zero HP', () => {
    expect(canHealCampaign004(makeRun004({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      expect(
        canHealCampaign004(makeRun004({ activeScenario }), 1, defaultLookup),
      ).toBe(true);
    },
  );

  it('treats a hero lookup result without numeric printed HP as UNKNOWN_HERO', () => {
    const invalidLookup = vi.fn<Campaign004HeroLookup>(() => ({
      heroePrintedHp: Number.NaN,
    }));
    const run = makeRun004();

    expect(canHealCampaign004(run, 1, invalidLookup)).toBe(false);
    expect(healCampaign004(run, 1, invalidLookup)).toEqual({
      ok: false,
      reason: 'UNKNOWN_HERO',
    });
    expect(invalidLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it.each(refusalCases)(
    'refuses $name with $reason and matches heal eligibility',
    ({ create, reason }) => {
      const { run, playerNumber, lookup = defaultLookup } = create();
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign004(run, playerNumber, lookup)).toBe(false);
      const result = healCampaign004(run, playerNumber, lookup);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 004 Expert heal effects', () => {
  it('restores printed HP, appends the active player and leaves the source untouched', () => {
    const run = makeRun004({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    run.scenarios.scenario3.healedPlayers = [2];
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign004HeroLookup>(() => ({ heroePrintedHp: PRINTED_HP }));
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign004(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual(['ok', 'printedHp', 'run']);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
    expect(result.run.players[1].currentHp).toBe(4);
    expect(result.run.scenarios.scenario2).toEqual({
      status: 'CURRENT',
      healedPlayers: [1],
    });
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([2]);
    expect(
      readHealedPlayers(result.run.scenarios.scenario2 as Campaign004ScenarioFields, 2),
    ).toEqual([1]);
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
    expect(canHealCampaign004(result.run, 1, defaultLookup)).toBe(false);
  });

  it('restores printed HP even from zero', () => {
    const result = healCampaign004(makeRun004({ currentHp: 0 }), 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
  });

  it('uses the injected hero lookup to determine printed HP', () => {
    const run = makeRun004({ currentHp: 2 });
    const heroLookup = vi.fn<Campaign004HeroLookup>(() => ({ heroePrintedHp: 12 }));

    expect(canHealCampaign004(run, 1, heroLookup)).toBe(true);
    const result = healCampaign004(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: 12 });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(12);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('reports UNKNOWN_HERO from the injected lookup without drawing randomness', () => {
    const heroLookup = vi.fn<Campaign004HeroLookup>(() => undefined);
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign004(makeRun004(), 1, heroLookup);

    expect(result).toEqual({ ok: false, reason: 'UNKNOWN_HERO' });
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'appends the healed player to the current %s without clobbering previous entries',
    (activeScenario) => {
      const run = makeRun004({ activeScenario, playerCount: 2 });
      run.scenarios[activeScenario].healedPlayers = [2];
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign004(run, 1, defaultLookup)).toBe(true);
      const result = healCampaign004(run, 1, defaultLookup);

      expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
      if (!result.ok) return;
      expect(result.run.scenarios[activeScenario].healedPlayers).toEqual([2, 1]);
      expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );

  it('leaves other scenarios and other players untouched', () => {
    const run = makeRun004({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    run.scenarios.scenario3.healedPlayers = [2];
    const before = structuredClone(run);

    const result = healCampaign004(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(result.run.scenarios.scenario3.healedPlayers).toEqual([2]);
    expect(result.run.scenarios.scenario4.healedPlayers).toBeUndefined();
    expect(result.run.scenarios.scenario5.healedPlayers).toBeUndefined();
    expect(result.run.players[1].currentHp).toBe(4);
    expect(result.run.players[1].playerNumber).toBe(2);
    expect(canHealCampaign004(result.run, 2, defaultLookup)).toBe(true);
    expect(canHealCampaign004(result.run, 1, defaultLookup)).toBe(false);
    expect(run).toEqual(before);
  });
});
