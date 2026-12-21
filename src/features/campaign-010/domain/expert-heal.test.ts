import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { CAMPAIGN_010_SCENARIOS } from './catalogs';
import { initializeCampaign010Run } from './creation';
import type {
  Campaign010HealFailureReason,
  Campaign010HealResult,
  Campaign010HeroLookup,
} from './expert-heal';
import { canHealCampaign010, healCampaign010 } from './expert-heal';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign010HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign010HeroLookup = () => undefined;

type PlayerWithRec = PlayerData & { heroeRec?: number };

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  currentHp?: number | null;
  playerCount?: number;
  heroeId?: string;
  heroeRec?: number;
}

function makeRun010(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    currentHp = 5,
    playerCount = 1,
    heroeId = HEROE_ID,
    heroeRec,
  } = options;

  const players: PlayerData[] = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId };
    const base =
      campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared);
    const player = { playerNumber, ...base } as PlayerWithRec;
    if (heroeRec !== undefined) player.heroeRec = heroeRec;
    return player;
  });

  const run = makeValidRun({
    runId: '010-HEAL-TEST-001',
    campaignId: '010',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-12-10',
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players,
    scenarios: Object.fromEntries(
      CAMPAIGN_010_SCENARIOS.map((scenario) => [scenario.key, { status: 'PENDING' }]),
    ),
  });
  return initializeCampaign010Run(run, 'ORDER');
}

let mathRandomCalls = 0;
const originalMathRandom = Math.random;

beforeEach(() => {
  mathRandomCalls = 0;
  Math.random = () => {
    mathRandomCalls += 1;
    return originalMathRandom();
  };
});

afterEach(() => {
  Math.random = originalMathRandom;
  expect(mathRandomCalls).toBe(0);
  vi.restoreAllMocks();
});

describe('campaign 010 Expert heal eligibility', () => {
  it('allows a damaged Expert player with all scenarios pending and uses the injected lookup', () => {
    const run = makeRun010();
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign010HeroLookup>(defaultLookup);

    expect(Object.values(run.scenarios)).toHaveLength(5);
    expect(Object.values(run.scenarios).every((scenario) => scenario.status === 'PENDING')).toBe(
      true,
    );
    expect(canHealCampaign010(run, 1, heroLookup)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(run).toEqual(before);
    expect('heroeRec' in run.players[0]!).toBe(false);
  });

  it('allows healing at zero HP', () => {
    expect(canHealCampaign010(makeRun010({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it('ignores scenario statuses for eligibility because the campaign is non-linear', () => {
    const run = makeRun010();
    run.scenarios.scenario205!.status = 'FAILED';
    run.scenarios.scenario206!.status = 'SUCCESSFUL';
    run.scenarios.scenario207!.status = 'CURRENT';
    run.scenarios.scenario208!.status = 'PENDING';
    run.scenarios.scenario209!.status = 'PENDING';

    expect(canHealCampaign010(run, 1, defaultLookup)).toBe(true);
  });

  it('treats a hero lookup without numeric finite printed HP as UNKNOWN_HERO', () => {
    for (const invalidLookup of [
      (() => ({ heroePrintedHp: Number.NaN })) as Campaign010HeroLookup,
      (() => ({ heroePrintedHp: Number.POSITIVE_INFINITY })) as Campaign010HeroLookup,
    ]) {
      const run = makeRun010();
      const before = structuredClone(run);

      expect(canHealCampaign010(run, 1, invalidLookup)).toBe(false);
      expect(healCampaign010(run, 1, invalidLookup, 3)).toEqual({
        ok: false,
        reason: 'UNKNOWN_HERO',
      });
      expect(run).toEqual(before);
    }
  });
});

interface EligibilityRefusalCase {
  name: string;
  reason: Campaign010HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    lookup?: Campaign010HeroLookup;
  };
}

const eligibilityRefusalCases: readonly EligibilityRefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({ run: makeRun010({ campaignDifficulty: 'NORMAL' }), playerNumber: 1 }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun010({ status }), playerNumber: 1 }),
  })),
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun010(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun010(), playerNumber: 1, lookup: missingLookup }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun010({ currentHp }), playerNumber: 1 }),
  })),
];

describe('campaign 010 Expert heal eligibility refusals', () => {
  it.each(eligibilityRefusalCases)(
    'refuses $name with $reason and matches canHeal parity',
    ({ create, reason }) => {
      const { run, playerNumber, lookup = defaultLookup } = create();
      const before = structuredClone(run);

      expect(canHealCampaign010(run, playerNumber, lookup)).toBe(false);
      const result: Campaign010HealResult = healCampaign010(run, playerNumber, lookup);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect('heroeRec' in (run.players[0] ?? {})).toBe(false);
    },
  );
});

describe('campaign 010 Expert heal REC validation', () => {
  it.each([
    { label: 'no input', recInput: undefined },
    { label: 'zero', recInput: 0 },
    { label: 'negative', recInput: -1 },
    { label: 'fractional', recInput: 1.5 },
    { label: 'NaN', recInput: Number.NaN },
    { label: 'Infinity', recInput: Number.POSITIVE_INFINITY },
  ])(
    'refuses a player without stored heroeRec and $label REC as INVALID_REC without mutation',
    ({ recInput }) => {
      const run = makeRun010({ currentHp: 5 });
      const before = structuredClone(run);

      expect(canHealCampaign010(run, 1, defaultLookup)).toBe(true);
      const result: Campaign010HealResult = healCampaign010(run, 1, defaultLookup, recInput);

      expect(result).toEqual({ ok: false, reason: 'INVALID_REC' });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect('heroeRec' in run.players[0]!).toBe(false);
    },
  );
});

describe('campaign 010 Expert heal effects', () => {
  it('heals damage equal to entered REC, stores heroeRec and leaves source and other players untouched', () => {
    const run = makeRun010({ playerCount: 2, currentHp: 5 });
    run.players[1]!.currentHp = 4;
    (run.players[1] as PlayerWithRec).heroeRec = 7;
    const before = structuredClone(run);
    const heroLookup = vi.fn<Campaign010HeroLookup>(defaultLookup);

    const result: Campaign010HealResult = healCampaign010(run, 1, heroLookup, 3);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 3,
      rec: 3,
    });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual(['healed', 'ok', 'printedHp', 'rec', 'run']);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0]!.currentHp).toBe(8);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(3);
    expect(result.run.players[1]).toEqual(run.players[1]);
    expect((result.run.players[1] as PlayerWithRec).heroeRec).toBe(7);
    expect(result.run.status).toBe('IN_PROGRESS');
    expect(result.run.scenarios).toEqual(before.scenarios);
    expect(Object.values(result.run.scenarios).every((scenario) => !('healedPlayers' in scenario))).toBe(
      true,
    );
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('heals from zero HP by REC', () => {
    const result = healCampaign010(makeRun010({ currentHp: 0 }), 1, defaultLookup, 4);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 4,
      rec: 4,
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(4);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(4);
  });

  it('clamps healing to printed HP and reports only the restored amount', () => {
    const run = makeRun010({ currentHp: 8, heroeRec: 5 });
    const before = structuredClone(run);

    const result = healCampaign010(run, 1, defaultLookup);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 2,
      rec: 5,
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(10);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(5);
    expect(canHealCampaign010(result.run, 1, defaultLookup)).toBe(false);
    expect(run).toEqual(before);
  });

  it('uses the injected hero lookup printed HP and clamps at that value', () => {
    const lookup = vi.fn<Campaign010HeroLookup>(() => ({ heroePrintedHp: 12 }));

    const result = healCampaign010(makeRun010({ currentHp: 8 }), 1, lookup, 5);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: 12,
      healed: 4,
      rec: 5,
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(12);
    expect(lookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it.each([
    { label: 'a lower recInput', recInput: 1 },
    { label: 'a higher recInput', recInput: 9 },
    { label: 'an invalid recInput', recInput: Number.NaN },
    { label: 'no recInput', recInput: undefined },
  ])('reuses stored heroeRec over $label', ({ recInput }) => {
    const run = makeRun010({ currentHp: 3, heroeRec: 4 });
    const before = structuredClone(run);

    const result = healCampaign010(run, 1, defaultLookup, recInput);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 4,
      rec: 4,
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(7);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(4);
    expect(run).toEqual(before);
  });

  it('allows repeated heals while damaged, reuses stored REC and stops being eligible at full HP', () => {
    const initial = makeRun010({ currentHp: 5 });

    const first = healCampaign010(initial, 1, defaultLookup, 3);
    expect(first).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 3,
      rec: 3,
    });
    if (!first.ok) return;
    expect(first.run.players[0]!.currentHp).toBe(8);
    expect((first.run.players[0] as PlayerWithRec).heroeRec).toBe(3);
    expect(canHealCampaign010(first.run, 1, defaultLookup)).toBe(true);
    expect(
      Object.values(first.run.scenarios).every((scenario) => !('healedPlayers' in scenario)),
    ).toBe(true);

    const second = healCampaign010(first.run, 1, defaultLookup);
    expect(second).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 2,
      rec: 3,
    });
    if (!second.ok) return;
    expect(second.run.players[0]!.currentHp).toBe(10);
    expect((second.run.players[0] as PlayerWithRec).heroeRec).toBe(3);
    expect(canHealCampaign010(second.run, 1, defaultLookup)).toBe(false);

    const third = healCampaign010(second.run, 1, defaultLookup);
    expect(third).toEqual({ ok: false, reason: 'HP_NOT_DAMAGED' });
  });
});
