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
  ExpertHealDeps,
  ExpertHealPolicy,
} from '../../campaign-run-detail/domain/expert-heal';
import { campaign004ExpertHealPolicy } from './expert-heal-policy';

const policy: ExpertHealPolicy = campaign004ExpertHealPolicy;
const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';

const EXPLANATIONS = {
  scenario2:
    'Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
  scenario3:
    'Recibe 2 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
  scenario4:
    'Recibe 2 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
  scenario5:
    'Recibe 3 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.',
} as const;

const FAILURE_MESSAGES = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
} as const;

type ExpectedReason = keyof typeof FAILURE_MESSAGES;
type ActiveScenario = keyof typeof EXPLANATIONS;

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  scenario1Status?: ScenarioEntry['status'];
  activeScenario?: ActiveScenario | 'none';
  currentHp?: number | null;
  playerCount?: number;
}

function makeRun(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    scenario1Status = 'SUCCESSFUL',
    activeScenario = 'scenario2',
    currentHp = 5,
    playerCount = 1,
  } = options;

  const players = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId: HEROE_ID };
    return {
      playerNumber,
      ...(campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared)),
    };
  });

  return makeValidRun({
    runId: '004-HEAL-POLICY-TEST',
    campaignId: '004',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-12-10',
    playerCount,
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    players,
    scenarios: {
      scenario1: { status: scenario1Status },
      scenario2: { status: activeScenario === 'scenario2' ? 'CURRENT' : 'PENDING' },
      scenario3: { status: activeScenario === 'scenario3' ? 'CURRENT' : 'PENDING' },
      scenario4: { status: activeScenario === 'scenario4' ? 'CURRENT' : 'PENDING' },
      scenario5: { status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING' },
    },
  });
}

const missingHeroLookup: ExpertHealDeps['heroLookup'] = () => undefined;

function makeDeps(
  heroLookupImpl: ExpertHealDeps['heroLookup'] = () => ({ heroePrintedHp: PRINTED_HP }),
) {
  const random = vi.fn<() => number>(() => 0.42);
  const heroLookup = vi.fn<ExpertHealDeps['heroLookup']>(heroLookupImpl);
  const deps: ExpertHealDeps = { random, heroLookup };
  return { deps, random, heroLookup };
}

interface RefusalCase {
  name: string;
  reason: ExpectedReason;
  create: () => {
    run: CampaignRun;
    playerNumber: number;
    heroLookup?: ExpertHealDeps['heroLookup'];
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun({ status }), playerNumber: 1 }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({
      run: makeRun({ scenario1Status, activeScenario: 'none' }),
      playerNumber: 1,
    }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({
      run: makeRun({ activeScenario: 'none' }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun(), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun(), playerNumber: 1, heroLookup: missingHeroLookup }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun({ currentHp }), playerNumber: 1 }),
  })),
  {
    name: 'player already healed in the active scenario',
    reason: 'ALREADY_HEALED',
    create: () => {
      const run = makeRun();
      run.scenarios.scenario2.healedPlayers = [1];
      return { run, playerNumber: 1 };
    },
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 004 Expert heal policy eligibility', () => {
  it('delegates canHeal to campaign 004 eligibility using the injected hero lookup', () => {
    const run = makeRun();
    const before = structuredClone(run);
    const { deps, random, heroLookup } = makeDeps();

    expect(policy.canHeal(run, 1, deps)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(before);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the current scenario',
    (activeScenario) => {
      const { deps, random } = makeDeps();

      expect(policy.canHeal(makeRun({ activeScenario }), 1, deps)).toBe(true);
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('reports ineligible cases as false without drawing randomness', () => {
    const ineligibleRuns = [
      makeRun({ campaignDifficulty: 'NORMAL' }),
      makeRun({ status: 'COMPLETED' }),
      makeRun({ scenario1Status: 'PENDING' }),
      makeRun({ activeScenario: 'none' }),
      makeRun({ currentHp: PRINTED_HP }),
      (() => {
        const run = makeRun();
        run.scenarios.scenario2.healedPlayers = [1];
        return run;
      })(),
    ];

    for (const run of ineligibleRuns) {
      const { deps, random } = makeDeps();
      expect(policy.canHeal(run, 1, deps)).toBe(false);
      expect(random).not.toHaveBeenCalled();
    }

    expect(policy.canHeal(makeRun(), 1, makeDeps(missingHeroLookup).deps)).toBe(false);
    expect(policy.canHeal(makeRun(), 9, makeDeps().deps)).toBe(false);
  });
});

describe('campaign 004 Expert heal policy explanation', () => {
  it.each([
    ['scenario2', EXPLANATIONS.scenario2],
    ['scenario3', EXPLANATIONS.scenario3],
    ['scenario4', EXPLANATIONS.scenario4],
    ['scenario5', EXPLANATIONS.scenario5],
  ] as const)(
    'returns the exact Spanish explanation for %s without drawing randomness or mutating the run',
    (activeScenario, expected) => {
      const run = makeRun({ activeScenario });
      const before = structuredClone(run);
      const { deps, random } = makeDeps();

      expect(policy.explanation(run, 1, deps)).toBe(expected);
      expect(run).toEqual(before);
      expect(random).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 004 Expert heal policy successful heal', () => {
  it.each([
    {
      activeScenario: 'scenario2' as const,
      printedHp: 10,
      resultText: '1 carta de encuentro boca abajo: puntos de vida restaurados a 10.',
    },
    {
      activeScenario: 'scenario3' as const,
      printedHp: 12,
      resultText: '2 cartas de encuentro boca abajo: puntos de vida restaurados a 12.',
    },
    {
      activeScenario: 'scenario4' as const,
      printedHp: 14,
      resultText: '2 cartas de encuentro boca abajo: puntos de vida restaurados a 14.',
    },
    {
      activeScenario: 'scenario5' as const,
      printedHp: 9,
      resultText: '3 cartas de encuentro boca abajo: puntos de vida restaurados a 9.',
    },
  ])(
    'restores $printedHp printed HP in $activeScenario and returns "$resultText" without mutating the source',
    ({ activeScenario, printedHp, resultText }) => {
      const run = makeRun({ activeScenario, currentHp: 3, playerCount: 2 });
      run.players[1].currentHp = 2;
      const before = structuredClone(run);
      const { deps, random, heroLookup } = makeDeps(() => ({ heroePrintedHp: printedHp }));

      const result = policy.heal(run, 1, deps);

      expect(result).toEqual({ ok: true, run: expect.any(Object), resultText });
      if (!result.ok) return;
      expect(Object.keys(result).sort()).toEqual(['ok', 'resultText', 'run']);
      expect(result.run).not.toBe(run);
      expect(result.run.players[0].currentHp).toBe(printedHp);
      expect(result.run.players[1].currentHp).toBe(2);
      expect(result.run.scenarios[activeScenario].healedPlayers).toEqual([1]);
      expect(run).toEqual(before);
      expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
      expect(random).not.toHaveBeenCalled();
      expect(policy.canHeal(result.run, 1, deps)).toBe(false);
    },
  );

  it('uses the injected hero lookup for printed HP restoration and result text', () => {
    const run = makeRun({ currentHp: 4 });
    const { deps, random, heroLookup } = makeDeps(() => ({ heroePrintedHp: 14 }));

    const result = policy.heal(run, 1, deps);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: '1 carta de encuentro boca abajo: puntos de vida restaurados a 14.',
    });
    if (result.ok) expect(result.run.players[0].currentHp).toBe(14);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 004 Expert heal policy refusals', () => {
  it.each(refusalCases)(
    'refuses $name with the exact Spanish message, no mutation and no random draw',
    ({ create, reason }) => {
      const { run, playerNumber, heroLookup } = create();
      const before = structuredClone(run);
      const { deps, random, heroLookup: lookupSpy } = makeDeps(heroLookup);

      const result = policy.heal(run, playerNumber, deps);

      expect(result).toEqual({ ok: false, message: FAILURE_MESSAGES[reason] });
      expect(Object.keys(result).sort()).toEqual(['message', 'ok']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect(random).not.toHaveBeenCalled();
      if (heroLookup !== undefined) expect(lookupSpy).toHaveBeenCalledWith(HEROE_ID);
    },
  );

  it('reports the exact missing hero message using the injected lookup', () => {
    const { deps, heroLookup } = makeDeps(() => undefined);

    const result = policy.heal(makeRun(), 1, deps);

    expect(result).toEqual({
      ok: false,
      message: 'No se encontró el héroe en el catálogo.',
    });
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });
});
