import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  PlayerData,
  ScenarioEntry,
} from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  Campaign008HealFailureReason,
  Campaign008HealInput,
  Campaign008HeroLookup,
} from './expert-heal';
import { canHealCampaign008, healCampaign008 } from './expert-heal';
import { secretMaximum } from './secrets';
import type { SecretDirector } from './secrets';

const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const defaultLookup: Campaign008HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingLookup: Campaign008HeroLookup = () => undefined;

type ActiveScenario = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5' | 'none';

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  scenario1Status?: ScenarioEntry['status'];
  activeScenario?: ActiveScenario;
  scenarios?: Record<string, ScenarioEntry>;
  currentHp?: number | null;
  playerCount?: number;
  heroeId?: string;
  heroeRec?: number;
  remainingSecrets?: CampaignRun['remainingSecrets'];
}

function makeRun008(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    scenario1Status = 'SUCCESSFUL',
    activeScenario = 'scenario2',
    scenarios,
    currentHp = 5,
    playerCount = 1,
    heroeId = HEROE_ID,
    heroeRec,
    remainingSecrets,
  } = options;

  const players: PlayerData[] = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId };
    const base =
      campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared);
    const player = { playerNumber, ...base } as PlayerData & { heroeRec?: number };
    if (heroeRec !== undefined) player.heroeRec = heroeRec;
    return player;
  });

  const defaultScenarios: Record<string, ScenarioEntry> = {
    scenario1: { status: scenario1Status },
    scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
    scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
    scenario4: { status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING' },
    scenario5: {
      status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING',
      guessedMole: null,
    },
  };

  const run = makeValidRun({
    runId: '008-HEAL-TEST-001',
    campaignId: '008',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-12-10',
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players,
    scenarios: scenarios ?? defaultScenarios,
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = remainingSecrets ?? {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
}

const VALID_INPUT: Campaign008HealInput = { rec: 3, boardMember: 'medicalDirector' };

interface RefusalCase {
  name: string;
  reason: Campaign008HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber?: number;
    lookup?: Campaign008HeroLookup;
    input?: Campaign008HealInput;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun008({ campaignDifficulty: 'NORMAL' }),
      input: VALID_INPUT,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun008({ status }), input: VALID_INPUT }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({
      run: makeRun008({ scenario1Status, activeScenario: 'none' }),
      input: VALID_INPUT,
    }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({ run: makeRun008({ activeScenario: 'none' }), input: VALID_INPUT }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun008(), playerNumber: 9, input: VALID_INPUT }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun008(), lookup: missingLookup, input: VALID_INPUT }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun008({ currentHp }), input: VALID_INPUT }),
  })),
  ...([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY] as const).map((rec) => ({
    name: `invalid REC (${String(rec)})`,
    reason: 'INVALID_REC' as const,
    create: () => ({
      run: makeRun008(),
      input: { rec, boardMember: 'medicalDirector' },
    }),
  })),
  {
    name: 'missing REC on a player without stored heroeRec',
    reason: 'INVALID_REC',
    create: () => ({
      run: makeRun008(),
      input: { boardMember: 'medicalDirector' },
    }),
  },
  {
    name: 'missing board member',
    reason: 'INVALID_BOARD_MEMBER',
    create: () => ({ run: makeRun008(), input: { rec: 3 } }),
  },
  {
    name: 'empty board member',
    reason: 'INVALID_BOARD_MEMBER',
    create: () => ({
      run: makeRun008(),
      input: { rec: 3, boardMember: '' },
    }),
  },
  {
    name: 'unknown board member',
    reason: 'INVALID_BOARD_MEMBER',
    create: () => ({
      run: makeRun008(),
      input: { rec: 3, boardMember: 'MEDICAL' },
    }),
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 008 Expert heal eligibility', () => {
  it('allows healing a damaged Expert player with a known hero', () => {
    const lookup = vi.fn<Campaign008HeroLookup>(defaultLookup);
    const run = makeRun008();

    expect(canHealCampaign008(run, 1, lookup)).toBe(true);
    expect(lookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it('allows healing at zero HP', () => {
    expect(canHealCampaign008(makeRun008({ currentHp: 0 }), 1, defaultLookup)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      expect(canHealCampaign008(makeRun008({ activeScenario }), 1, defaultLookup)).toBe(true);
    },
  );

  it('treats a hero lookup without numeric printed HP as UNKNOWN_HERO', () => {
    const invalidLookup = vi.fn<Campaign008HeroLookup>(() => ({
      heroePrintedHp: Number.NaN,
    }));
    const run = makeRun008();
    const randomSpy = vi.spyOn(Math, 'random');

    expect(canHealCampaign008(run, 1, invalidLookup)).toBe(false);
    expect(healCampaign008(run, 1, invalidLookup, VALID_INPUT)).toEqual({
      ok: false,
      reason: 'UNKNOWN_HERO',
    });
    expect(invalidLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it.each(refusalCases)(
    'refuses $name with $reason and matches canHeal parity',
    ({ create, reason }) => {
      const { run, playerNumber = 1, lookup = defaultLookup, input = VALID_INPUT } = create();
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      const inputOnlyRefusal =
        reason === 'INVALID_REC' || reason === 'INVALID_BOARD_MEMBER';
      expect(canHealCampaign008(run, playerNumber, lookup)).toBe(inputOnlyRefusal);
      const result = healCampaign008(run, playerNumber, lookup, input);

      expect(result).toEqual({ ok: false, reason });
      expect(Object.keys(result).sort()).toEqual(['ok', 'reason']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 008 Expert heal REC and board member validation', () => {
  it('accepts a newly entered positive-integer REC and stores heroeRec', () => {
    const run = makeRun008({ currentHp: 4 });
    const before = structuredClone(run);
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign008(run, 1, defaultLookup, {
      rec: 4,
      boardMember: 'medicalDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 4,
      rec: 4,
      boardMember: 'medicalDirector',
    });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual([
      'boardMember',
      'healed',
      'ok',
      'printedHp',
      'rec',
      'run',
    ]);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].heroeRec).toBe(4);
    expect(result.run.players[0].currentHp).toBe(8);
    expect(run).toEqual(before);
    expect(randomSpy).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'missing input REC', input: { boardMember: 'medicalDirector' } },
    { name: 'conflicting input REC', input: { rec: 99, boardMember: 'medicalDirector' } },
  ])(
    'reuses the stored heroeRec on later uses even with $name',
    ({ input }) => {
      const run = makeRun008({ currentHp: 2, heroeRec: 3 });
      const before = structuredClone(run);
      const randomSpy = vi.spyOn(Math, 'random');

      const result = healCampaign008(run, 1, defaultLookup, input);

      expect(result).toEqual({
        ok: true,
        run: expect.any(Object),
        printedHp: PRINTED_HP,
        healed: 3,
        rec: 3,
        boardMember: 'medicalDirector',
      });
      if (!result.ok) return;
      expect(result.run.players[0].heroeRec).toBe(3);
      expect(result.run.players[0].currentHp).toBe(5);
      expect(run).toEqual(before);
      expect(randomSpy).not.toHaveBeenCalled();
    },
  );

  it.each(['medicalDirector', 'surveillanceDirector', 'operationsDirector'] as const)(
    'accepts board member %s and reports the chosen career',
    (boardMember: SecretDirector) => {
      const result = healCampaign008(makeRun008(), 1, defaultLookup, {
        rec: 2,
        boardMember,
      });

      expect(result).toEqual({
        ok: true,
        run: expect.any(Object),
        printedHp: PRINTED_HP,
        healed: 2,
        rec: 2,
        boardMember,
      });
      if (result.ok) {
        expect(result.run.remainingSecrets?.[2]?.[boardMember]).toBe(3);
      }
    },
  );
});

describe('campaign 008 Expert heal effects', () => {
  it('clamps healing to printed HP and reports the actual healed damage', () => {
    const run = makeRun008({ currentHp: 8 });
    const before = structuredClone(run);
    const lookup = vi.fn<Campaign008HeroLookup>(() => ({ heroePrintedHp: 10 }));
    const randomSpy = vi.spyOn(Math, 'random');

    const result = healCampaign008(run, 1, lookup, {
      rec: 5,
      boardMember: 'surveillanceDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: 10,
      healed: 2,
      rec: 5,
      boardMember: 'surveillanceDirector',
    });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(10);
    expect(result.run.players[0].heroeRec).toBe(5);
    expect(result.run.remainingSecrets?.[2]?.surveillanceDirector).toBe(3);
    expect(run).toEqual(before);
    expect(lookup).toHaveBeenCalledWith(HEROE_ID);
    expect(randomSpy).not.toHaveBeenCalled();
    expect(canHealCampaign008(result.run, 1, lookup)).toBe(false);
  });

  it('uses the injected hero lookup printed HP', () => {
    const run = makeRun008({ currentHp: 8 });
    const lookup = vi.fn<Campaign008HeroLookup>(() => ({ heroePrintedHp: 12 }));

    const result = healCampaign008(run, 1, lookup, {
      rec: 3,
      boardMember: 'medicalDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: 12,
      healed: 3,
      rec: 3,
      boardMember: 'medicalDirector',
    });
    if (result.ok) {
      expect(result.run.players[0].currentHp).toBe(11);
      expect(canHealCampaign008(result.run, 1, lookup)).toBe(true);
    }
    expect(lookup).toHaveBeenCalledWith(HEROE_ID);
  });

  it.each(['scenario2', 'scenario3', 'scenario4'] as const)(
    'increments the selected director row for active %s by one',
    (activeScenario) => {
      const run = makeRun008({ activeScenario, currentHp: 5 });
      const before = structuredClone(run);
      const scenarioNumber = Number(activeScenario.replace('scenario', ''));

      const result = healCampaign008(run, 1, defaultLookup, {
        rec: 2,
        boardMember: 'operationsDirector',
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.run.remainingSecrets?.[scenarioNumber]?.medicalDirector).toBe(2);
      expect(result.run.remainingSecrets?.[scenarioNumber]?.surveillanceDirector).toBe(2);
      expect(result.run.remainingSecrets?.[scenarioNumber]?.operationsDirector).toBe(3);
      for (const other of [1, 2, 3, 4].filter((value) => value !== scenarioNumber)) {
        expect(result.run.remainingSecrets?.[other]).toEqual(run.remainingSecrets?.[other]);
      }
      expect(run).toEqual(before);
    },
  );

  it('clamps an Expert director increment at 3 and reports the Normal cap of 4', () => {
    expect(secretMaximum(makeRun008({ campaignDifficulty: 'NORMAL' }))).toBe(4);
    expect(secretMaximum(makeRun008({ campaignDifficulty: 'EXPERT' }))).toBe(3);

    const run = makeRun008({ currentHp: 4 });
    run.remainingSecrets![2]!.medicalDirector = 3;
    const before = structuredClone(run);

    const result = healCampaign008(run, 1, defaultLookup, {
      rec: 2,
      boardMember: 'medicalDirector',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(6);
    expect(result.run.remainingSecrets?.[2]?.medicalDirector).toBe(3);
    expect(run).toEqual(before);
  });

  it('does not add or change remainingSecrets when scenario 5 is current', () => {
    const run = makeRun008({ activeScenario: 'scenario5', currentHp: 4 });
    run.remainingSecrets![4] = {
      medicalDirector: 3,
      surveillanceDirector: 2,
      operationsDirector: 1,
    };
    const before = structuredClone(run);
    const originalSecrets = structuredClone(run.remainingSecrets);

    const result = healCampaign008(run, 1, defaultLookup, {
      rec: 3,
      boardMember: 'operationsDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 3,
      rec: 3,
      boardMember: 'operationsDirector',
    });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(7);
    expect(result.run.players[0].heroeRec).toBe(3);
    expect(result.run.remainingSecrets).toEqual(originalSecrets);
    expect(result.run.remainingSecrets?.[5]).toBeUndefined();
    expect(result.run.scenarios.scenario5.status).toBe('CURRENT');
    expect(run).toEqual(before);
  });

  it('leaves other players and their heroeRec untouched', () => {
    const run = makeRun008({ playerCount: 2, currentHp: 5 });
    run.players[1].currentHp = 4;
    (run.players[1] as PlayerData & { heroeRec?: number }).heroeRec = 2;
    const before = structuredClone(run);

    const result = healCampaign008(run, 1, defaultLookup, {
      rec: 3,
      boardMember: 'medicalDirector',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(8);
    expect(result.run.players[0].heroeRec).toBe(3);
    expect(result.run.players[1]).toEqual(run.players[1]);
    expect(result.run.players[1].currentHp).toBe(4);
    expect((result.run.players[1] as PlayerData & { heroeRec?: number }).heroeRec).toBe(2);
    expect(run).toEqual(before);
  });

  it('allows repeated uses while the player remains damaged, then refuses at full HP', () => {
    const first = healCampaign008(makeRun008({ currentHp: 2 }), 1, defaultLookup, {
      rec: 3,
      boardMember: 'medicalDirector',
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.healed).toBe(3);
    expect(first.run.players[0].currentHp).toBe(5);
    expect(first.run.players[0].heroeRec).toBe(3);
    expect(canHealCampaign008(first.run, 1, defaultLookup)).toBe(true);

    const second = healCampaign008(first.run, 1, defaultLookup, {
      boardMember: 'surveillanceDirector',
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.healed).toBe(3);
    expect(second.run.players[0].currentHp).toBe(8);
    expect(second.run.remainingSecrets?.[2]?.medicalDirector).toBe(3);
    expect(second.run.remainingSecrets?.[2]?.surveillanceDirector).toBe(3);
    expect(canHealCampaign008(second.run, 1, defaultLookup)).toBe(true);

    const third = healCampaign008(second.run, 1, defaultLookup, {
      boardMember: 'operationsDirector',
    });
    expect(third).toEqual({
      ok: true,
      run: expect.any(Object),
      printedHp: PRINTED_HP,
      healed: 2,
      rec: 3,
      boardMember: 'operationsDirector',
    });
    if (!third.ok) return;
    expect(third.run.players[0].currentHp).toBe(10);
    expect(third.run.players[0].heroeRec).toBe(3);
    expect(third.run.remainingSecrets?.[2]).toEqual({
      medicalDirector: 3,
      surveillanceDirector: 3,
      operationsDirector: 3,
    });
    expect(canHealCampaign008(third.run, 1, defaultLookup)).toBe(false);
    expect(healCampaign008(third.run, 1, defaultLookup, VALID_INPUT)).toEqual({
      ok: false,
      reason: 'HP_NOT_DAMAGED',
    });
  });

  it('does not call Math.random on eligibility checks or heal', () => {
    const randomSpy = vi.spyOn(Math, 'random');
    const run = makeRun008({ currentHp: 4 });

    expect(canHealCampaign008(run, 1, defaultLookup)).toBe(true);
    const result = healCampaign008(run, 1, defaultLookup, VALID_INPUT);
    expect(result.ok).toBe(true);
    expect(randomSpy).not.toHaveBeenCalled();
  });
});
