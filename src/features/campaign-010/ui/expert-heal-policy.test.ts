import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CampaignRun, Difficulty } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  ExpertHealDeps,
  ExpertHealField,
  ExpertHealPolicy,
  ExpertHealResult,
} from '../../campaign-run-detail/domain/expert-heal';
import { CAMPAIGN_010_SCENARIOS } from '../domain/catalogs';
import { initializeCampaign010Run } from '../domain/creation';
import { campaign010ExpertHealPolicy } from './expert-heal-policy';

const policy: ExpertHealPolicy = campaign010ExpertHealPolicy;
const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';
const EXPLANATION =
  'Recibe 1 carta de encuentro boca abajo para curar daño igual al REC del héroe.';

const FAILURE_MESSAGES = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  INVALID_REC: 'Introduce un REC válido.',
} as const;

type ExpectedReason = keyof typeof FAILURE_MESSAGES;

type PlayerWithRec = CampaignRun['players'][number] & { heroeRec?: number };

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  currentHp?: number | null;
  playerCount?: number;
  heroeRec?: number;
}

function makeRun010(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    currentHp = 5,
    playerCount = 1,
    heroeRec,
  } = options;

  const players = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = {
      playerName: `Player ${playerNumber}`,
      heroeId: HEROE_ID,
    };
    const base =
      campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared);
    const player = { playerNumber, ...base } as PlayerWithRec;
    if (heroeRec !== undefined) player.heroeRec = heroeRec;
    return player;
  });

  const run = makeValidRun({
    runId: '010-HEAL-POLICY-TEST',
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

const defaultHeroLookup: ExpertHealDeps['heroLookup'] = () => ({
  heroePrintedHp: PRINTED_HP,
});
const missingHeroLookup: ExpertHealDeps['heroLookup'] = () => undefined;

function makeDeps(heroLookupImpl: ExpertHealDeps['heroLookup'] = defaultHeroLookup) {
  const random = vi.fn<() => number>(() => 0.42);
  const heroLookup = vi.fn<ExpertHealDeps['heroLookup']>(heroLookupImpl);
  const deps: ExpertHealDeps = { random, heroLookup };
  return { deps, random, heroLookup };
}

function getFields(
  run: CampaignRun,
  playerNumber: number,
  deps: ExpertHealDeps,
): readonly ExpertHealField[] {
  if (policy.fields === undefined) {
    throw new Error('Expected campaign 010 Expert heal policy to expose fields.');
  }
  return policy.fields(run, playerNumber, deps);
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

describe('campaign 010 Expert heal policy eligibility', () => {
  it('delegates canHeal to campaign 010 eligibility using the injected lookup', () => {
    const run = makeRun010();
    const before = structuredClone(run);
    const { deps, random, heroLookup } = makeDeps();

    expect(policy.canHeal(run, 1, deps)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(before);
  });

  it('returns false for ineligible runs without drawing randomness', () => {
    const ineligibleRuns = [
      makeRun010({ campaignDifficulty: 'NORMAL' }),
      makeRun010({ status: 'COMPLETED' }),
      makeRun010({ status: 'ABANDONED' }),
      makeRun010({ status: 'LOST' }),
      makeRun010({ currentHp: PRINTED_HP }),
      makeRun010({ currentHp: null }),
    ];

    for (const run of ineligibleRuns) {
      const { deps, random } = makeDeps();
      expect(policy.canHeal(run, 1, deps)).toBe(false);
      expect(random).not.toHaveBeenCalled();
    }

    expect(policy.canHeal(makeRun010(), 9, makeDeps().deps)).toBe(false);
    expect(policy.canHeal(makeRun010(), 1, makeDeps(missingHeroLookup).deps)).toBe(false);
  });
});

describe('campaign 010 Expert heal policy fields', () => {
  it('returns the REC number field only when heroeRec is not stored', () => {
    const run = makeRun010();
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    expect(getFields(run, 1, deps)).toEqual([
      { key: 'rec', kind: 'number', label: 'REC del héroe' },
    ]);
    expect(run).toEqual(before);
    expect('heroeRec' in run.players[0]!).toBe(false);
    expect(random).not.toHaveBeenCalled();
  });

  it('returns no fields when heroeRec is already stored', () => {
    const run = makeRun010({ heroeRec: 3 });
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    expect(getFields(run, 1, deps)).toEqual([]);
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 010 Expert heal policy explanation', () => {
  it('returns the exact campaign 010 Spanish explanation without mutating or drawing randomness', () => {
    const run = makeRun010();
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    expect(policy.explanation(run, 1, deps)).toBe(EXPLANATION);
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 010 Expert heal policy successful heals', () => {
  it('heals damage equal to REC and returns the exact healed-amount result text', () => {
    const run = makeRun010({ currentHp: 5 });
    const before = structuredClone(run);
    const { deps, random, heroLookup } = makeDeps();

    const result: ExpertHealResult = policy.heal(run, 1, deps, { rec: '3' });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Carta de encuentro boca abajo: 3 puntos de vida curados.',
    });
    if (!result.ok) return;
    expect(Object.keys(result).sort()).toEqual(['ok', 'resultText', 'run']);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0]!.currentHp).toBe(8);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(3);
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
  });

  it('reports the clamped healed amount in the result text', () => {
    const run = makeRun010({ currentHp: 9, heroeRec: 5 });
    const { deps, random } = makeDeps();

    const result = policy.heal(run, 1, deps);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Carta de encuentro boca abajo: 1 puntos de vida curados.',
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(10);
    expect(random).not.toHaveBeenCalled();
  });
});

interface PolicyRefusalCase {
  name: string;
  reason: ExpectedReason;
  create: () => {
    run: CampaignRun;
    playerNumber?: number;
    heroLookup?: ExpertHealDeps['heroLookup'];
    inputs?: Readonly<Record<string, string>>;
  };
}

const policyRefusalCases: readonly PolicyRefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({ run: makeRun010({ campaignDifficulty: 'NORMAL', heroeRec: 4 }) }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun010({ status, heroeRec: 4 }) }),
  })),
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun010({ heroeRec: 4 }), playerNumber: 9 }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({ run: makeRun010({ heroeRec: 4 }), heroLookup: missingHeroLookup }),
  },
  {
    name: 'non-numeric hero printed HP',
    reason: 'UNKNOWN_HERO',
    create: () => ({
      run: makeRun010({ heroeRec: 4 }),
      heroLookup: () => ({ heroePrintedHp: Number.NaN }),
    }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun010({ currentHp, heroeRec: 4 }) }),
  })),
  {
    name: 'invalid REC input',
    reason: 'INVALID_REC',
    create: () => ({ run: makeRun010({ currentHp: 5 }), inputs: { rec: '' } }),
  },
];

describe('campaign 010 Expert heal policy refusals', () => {
  it.each(policyRefusalCases)(
    'maps $name to $reason with the exact Spanish message, no mutation and no random draw',
    ({ create, reason }) => {
      const {
        run,
        playerNumber = 1,
        heroLookup = defaultHeroLookup,
        inputs = { rec: '3' },
      } = create();
      const before = structuredClone(run);
      const { deps, random } = makeDeps(heroLookup);

      const result = policy.heal(run, playerNumber, deps, inputs);

      expect(result).toEqual({ ok: false, message: FAILURE_MESSAGES[reason] });
      expect(Object.keys(result).sort()).toEqual(['message', 'ok']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect(random).not.toHaveBeenCalled();
    },
  );
});

describe('campaign 010 Expert heal policy REC input parsing', () => {
  it.each(['', 'abc', '0', '1.5', '-1'])(
    'refuses invalid raw REC %j with the exact message, no mutation and no random draw',
    (raw) => {
      const run = makeRun010({ currentHp: 5 });
      const before = structuredClone(run);
      const { deps, random } = makeDeps();

      expect(policy.canHeal(run, 1, deps)).toBe(true);
      const result = policy.heal(run, 1, deps, { rec: raw });

      expect(result).toEqual({ ok: false, message: FAILURE_MESSAGES.INVALID_REC });
      expect(run).toEqual(before);
      expect('heroeRec' in run.players[0]!).toBe(false);
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('accepts a valid raw positive integer, stores it and heals by REC', () => {
    const run = makeRun010({ currentHp: 5 });
    const before = structuredClone(run);
    const { deps, random, heroLookup } = makeDeps();

    const result = policy.heal(run, 1, deps, { rec: '4' });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Carta de encuentro boca abajo: 4 puntos de vida curados.',
    });
    if (!result.ok) return;
    expect(result.run.players[0]!.currentHp).toBe(9);
    expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(4);
    expect(run).toEqual(before);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
  });

  it('refuses when heroeRec is missing and no REC value is provided', () => {
    const run = makeRun010({ currentHp: 5 });
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    expect(policy.heal(run, 1, deps)).toEqual({
      ok: false,
      message: FAILURE_MESSAGES.INVALID_REC,
    });
    expect(policy.heal(run, 1, deps, {})).toEqual({
      ok: false,
      message: FAILURE_MESSAGES.INVALID_REC,
    });
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });

  it.each(['', 'abc', '0', '1.5', '-1', '3', '9'])(
    'ignores raw REC input %j when heroeRec is already stored',
    (raw) => {
      const run = makeRun010({ currentHp: 5, heroeRec: 2 });
      const before = structuredClone(run);
      const { deps, random } = makeDeps();

      const result = policy.heal(run, 1, deps, { rec: raw });

      expect(result).toEqual({
        ok: true,
        run: expect.any(Object),
        resultText: 'Carta de encuentro boca abajo: 2 puntos de vida curados.',
      });
      if (!result.ok) return;
      expect(result.run.players[0]!.currentHp).toBe(7);
      expect((result.run.players[0] as PlayerWithRec).heroeRec).toBe(2);
      expect(run).toEqual(before);
      expect(random).not.toHaveBeenCalled();
    },
  );
});
