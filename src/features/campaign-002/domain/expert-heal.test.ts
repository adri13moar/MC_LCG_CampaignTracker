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
import type { Campaign002ScenarioFields } from './run-fields';
import { readHealedPlayers } from './run-fields';
import { computePlayerUnits } from './units';
import type {
  Campaign002HealFailureReason,
  Campaign002HeroLookup,
} from './expert-heal';
import { canHealCampaign002, healCampaign002 } from './expert-heal';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign002HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign002HeroLookup = () => undefined;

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
  earnedUnits?: number;
  purchasedCardIds?: string[];
}

function makeRun002(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    scenario1Status = 'SUCCESSFUL',
    activeScenario = 'scenario2',
    scenarios,
    currentHp = 5,
    playerCount = 1,
    heroeId = HEROE_ID,
    earnedUnits = 3,
    purchasedCardIds = [],
  } = options;

  const players = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId };
    return {
      playerNumber,
      ...(campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared)),
      ...(playerNumber === 1 && purchasedCardIds.length > 0
        ? {
            purchasedMarketCards: purchasedCardIds.map((cardId) => ({ cardId })),
          }
        : {}),
    };
  });

  const defaultScenarios: Record<string, ScenarioEntry> = {
    scenario1: { status: scenario1Status, earnedUnits },
    scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
    scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
    scenario4: {
      status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING',
      ...(activeScenario === 'scenario4' ? { evasionCounters: 2 } : {}),
    },
    scenario5: { status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING' },
  };

  return makeValidRun({
    runId: '002-HEAL-TEST',
    campaignId: '002',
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
  reason: Campaign002HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    lookup?: Campaign002HeroLookup;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun002({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun002({ status }), playerNumber: 1 }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({ run: makeRun002({ scenario1Status }), playerNumber: 1 }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({
      run: makeRun002({ activeScenario: 'none' }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun002(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun002(), playerNumber: 1, lookup: missingLookup }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${currentHp})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun002({ currentHp }), playerNumber: 1 }),
  })),
  {
    name: 'zero available units',
    reason: 'INSUFFICIENT_UNITS',
    create: () => ({ run: makeRun002({ earnedUnits: 0 }), playerNumber: 1 }),
  },
  {
    name: 'negative available units',
    reason: 'INSUFFICIENT_UNITS',
    create: () => ({
      run: makeRun002({ earnedUnits: 1, purchasedCardIds: ['25'] }),
      playerNumber: 1,
    }),
  },
  {
    name: 'player already healed in the active scenario',
    reason: 'ALREADY_HEALED',
    create: () => {
      const run = makeRun002();
      run.scenarios.scenario2.healedPlayers = [1];
      return { run, playerNumber: 1 };
    },
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 002 Expert heal eligibility', () => {
  it('allows healing a damaged Expert player with at least one available unit', () => {
    const heroLookup = vi.fn<Campaign002HeroLookup>(defaultLookup);

    expect(canHealCampaign002(makeRun002(), 1, heroLookup)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('allows healing when the player is at zero HP', () => {
    expect(canHealCampaign002(makeRun002({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it('allows healing with exactly one available unit', () => {
    expect(
      canHealCampaign002(makeRun002({ earnedUnits: 1 }), 1, defaultLookup),
    ).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      expect(
        canHealCampaign002(makeRun002({ activeScenario }), 1, defaultLookup),
      ).toBe(true);
    },
  );

  it.each(refusalCases)(
    'refuses $name with $reason and matches heal eligibility',
    ({ create, reason }) => {
      const { run, playerNumber, lookup = defaultLookup } = create();
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      expect(canHealCampaign002(run, playerNumber, lookup)).toBe(false);
      const result = healCampaign002(run, playerNumber, lookup);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 002 Expert heal effects', () => {
  it('restores printed HP, marks the active scenario and spends one unit without mutating the source', () => {
    const run = makeRun002({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign002HeroLookup>(() => ({ heroePrintedHp: PRINTED_HP }));
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign002(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual(['ok', 'printedHp', 'run']);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
    expect(result.run.players[1].currentHp).toBe(4);
    expect(result.run.scenarios.scenario2.healedPlayers).toEqual([1]);
    expect(
      readHealedPlayers(result.run.scenarios.scenario2 as Campaign002ScenarioFields, 2),
    ).toEqual([1]);
    expect(computePlayerUnits(result.run)).toEqual([
      { playerNumber: 1, totalUnitsEarned: 3, unitsSpent: 1, availableUnits: 2 },
      { playerNumber: 2, totalUnitsEarned: 3, unitsSpent: 0, availableUnits: 3 },
    ]);
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
    expect(canHealCampaign002(result.run, 1, defaultLookup)).toBe(false);
  });

  it('restores printed HP even from zero', () => {
    const result = healCampaign002(makeRun002({ currentHp: 0 }), 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
  });

  it('uses the injected hero lookup to determine printed HP', () => {
    const run = makeRun002({ currentHp: 2 });
    const heroLookup = vi.fn<Campaign002HeroLookup>(() => ({ heroePrintedHp: 12 }));

    expect(canHealCampaign002(run, 1, heroLookup)).toBe(true);
    const result = healCampaign002(run, 1, heroLookup);

    expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: 12 });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(12);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('reports UNKNOWN_HERO from the injected lookup without drawing randomness', () => {
    const heroLookup = vi.fn<Campaign002HeroLookup>(() => undefined);
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign002(makeRun002(), 1, heroLookup);

    expect(result).toEqual({ ok: false, reason: 'UNKNOWN_HERO' });
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'appends the healed player to the current %s without clobbering previous entries',
    (activeScenario) => {
      const run = makeRun002({ activeScenario, playerCount: 2 });
      run.scenarios[activeScenario].healedPlayers = [2];

      expect(canHealCampaign002(run, 1, defaultLookup)).toBe(true);
      const result = healCampaign002(run, 1, defaultLookup);

      expect(result).toEqual({ ok: true, run: expect.any(Object), printedHp: PRINTED_HP });
      if (!result.ok) return;
      expect(result.run.scenarios[activeScenario].healedPlayers).toEqual([2, 1]);
      expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
    },
  );

  it('counts the heal in scenario 5 against available units', () => {
    const run = makeRun002({ activeScenario: 'scenario5' });
    expect(computePlayerUnits(run)[0]).toEqual({
      playerNumber: 1,
      totalUnitsEarned: 3,
      unitsSpent: 0,
      availableUnits: 3,
    });

    const result = healCampaign002(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(computePlayerUnits(result.run)[0]).toEqual({
      playerNumber: 1,
      totalUnitsEarned: 3,
      unitsSpent: 1,
      availableUnits: 2,
    });
  });

  it('combines the heal cost with owned market card costs and leaves other players unchanged', () => {
    const run = makeRun002({
      playerCount: 2,
      earnedUnits: 5,
      purchasedCardIds: ['1', '5'],
    });
    const before = structuredClone(run);

    const result = healCampaign002(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(computePlayerUnits(result.run)).toEqual([
      { playerNumber: 1, totalUnitsEarned: 5, unitsSpent: 4, availableUnits: 1 },
      { playerNumber: 2, totalUnitsEarned: 5, unitsSpent: 0, availableUnits: 5 },
    ]);
    expect(run).toEqual(before);
  });

  it('leaves no available unit after spending the last one', () => {
    const run = makeRun002({ earnedUnits: 1 });

    const result = healCampaign002(run, 1, defaultLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(computePlayerUnits(result.run)[0]).toEqual({
      playerNumber: 1,
      totalUnitsEarned: 1,
      unitsSpent: 1,
      availableUnits: 0,
    });
    expect(canHealCampaign002(result.run, 1, defaultLookup)).toBe(false);
  });
});
