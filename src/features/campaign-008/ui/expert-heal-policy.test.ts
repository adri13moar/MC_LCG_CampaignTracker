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
  ExpertHealDeps,
  ExpertHealField,
  ExpertHealPolicy,
} from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign008HealFailureReason } from '../domain/expert-heal';
import { campaign008ExpertHealPolicy } from './expert-heal-policy';

const policy: ExpertHealPolicy = campaign008ExpertHealPolicy;
const PRINTED_HP = 10;
const HEROE_ID = 'SMPP';

const EXPLANATION =
  'Coloca 1 contador de secreto en un entorno de Miembro de la Junta para curar daño igual al REC del héroe.';

const BOARD_MEMBER_OPTIONS = [
  { value: 'medicalDirector', label: 'Director médico' },
  { value: 'surveillanceDirector', label: 'Director de vigilancia' },
  { value: 'operationsDirector', label: 'Directora de operaciones' },
] as const;

const FAILURE_MESSAGES: Readonly<Record<Campaign008HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  INVALID_REC: 'Introduce un REC válido.',
  INVALID_BOARD_MEMBER: 'Selecciona un miembro de la Junta.',
};

type ActiveScenario = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5' | 'none';

interface RunOptions {
  campaignDifficulty?: Difficulty;
  status?: CampaignRun['status'];
  scenario1Status?: ScenarioEntry['status'];
  activeScenario?: ActiveScenario;
  currentHp?: number | null;
  playerCount?: number;
  heroeRec?: number;
}

function makeRun(options: RunOptions = {}): CampaignRun {
  const {
    campaignDifficulty = 'EXPERT',
    status = 'IN_PROGRESS',
    scenario1Status = 'SUCCESSFUL',
    activeScenario = 'scenario2',
    currentHp = 5,
    playerCount = 1,
    heroeRec,
  } = options;

  const players: PlayerData[] = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const shared = { playerName: `Player ${playerNumber}`, heroeId: HEROE_ID };
    const base =
      campaignDifficulty === 'EXPERT'
        ? makeValidExpertPlayer({ ...shared, currentHp })
        : makeValidNormalPlayer(shared);
    const player = { playerNumber, ...base } as PlayerData & { heroeRec?: number };
    if (heroeRec !== undefined) player.heroeRec = heroeRec;
    return player;
  });

  const run = makeValidRun({
    runId: '008-HEAL-POLICY-TEST-001',
    campaignId: '008',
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
      scenario5: {
        status: activeScenario === 'scenario5' ? 'CURRENT' : 'PENDING',
        guessedMole: null,
      },
    },
  });
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  return run;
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

function requiredField(
  fields: readonly ExpertHealField[],
  key: string,
): ExpertHealField {
  const field = fields.find((candidate) => candidate.key === key);
  if (field === undefined) throw new Error(`Expected heal field ${key}`);
  return field;
}

const VALID_RAW_INPUT = { rec: '3', boardMember: 'medicalDirector' };

interface RefusalCase {
  name: string;
  reason: Campaign008HealFailureReason;
  create: () => {
    run: CampaignRun;
    playerNumber?: number;
    lookup?: ExpertHealDeps['heroLookup'];
    input?: Readonly<Record<string, string>>;
  };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    reason: 'NORMAL_DIFFICULTY',
    create: () => ({
      run: makeRun({ campaignDifficulty: 'NORMAL' }),
      input: VALID_RAW_INPUT,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    reason: 'RUN_NOT_EDITABLE' as const,
    create: () => ({ run: makeRun({ status }), input: VALID_RAW_INPUT }),
  })),
  ...(['CURRENT', 'PENDING', 'FAILED'] as const).map((scenario1Status) => ({
    name: `Scenario 1 ${scenario1Status}`,
    reason: 'SCENARIO1_NOT_COMPLETE' as const,
    create: () => ({
      run: makeRun({ scenario1Status, activeScenario: 'none' }),
      input: VALID_RAW_INPUT,
    }),
  })),
  {
    name: 'no current scenario 2-5',
    reason: 'SCENARIO_NOT_ACTIVE',
    create: () => ({ run: makeRun({ activeScenario: 'none' }), input: VALID_RAW_INPUT }),
  },
  {
    name: 'unknown player',
    reason: 'UNKNOWN_PLAYER',
    create: () => ({ run: makeRun(), playerNumber: 9, input: VALID_RAW_INPUT }),
  },
  {
    name: 'unknown hero',
    reason: 'UNKNOWN_HERO',
    create: () => ({
      run: makeRun(),
      lookup: missingHeroLookup,
      input: VALID_RAW_INPUT,
    }),
  },
  ...([PRINTED_HP, PRINTED_HP + 3, null, Number.NaN] as const).map((currentHp) => ({
    name: `HP at or above printed value (${String(currentHp)})`,
    reason: 'HP_NOT_DAMAGED' as const,
    create: () => ({ run: makeRun({ currentHp }), input: VALID_RAW_INPUT }),
  })),
  ...([
    { name: 'missing REC', input: { boardMember: 'medicalDirector' } },
    { name: 'empty REC', input: { rec: '', boardMember: 'medicalDirector' } },
    { name: 'zero REC', input: { rec: '0', boardMember: 'medicalDirector' } },
    { name: 'negative REC', input: { rec: '-2', boardMember: 'medicalDirector' } },
    { name: 'fractional REC', input: { rec: '1.5', boardMember: 'medicalDirector' } },
    { name: 'non-numeric REC', input: { rec: 'abc', boardMember: 'medicalDirector' } },
    { name: 'infinite REC', input: { rec: 'Infinity', boardMember: 'medicalDirector' } },
  ] as const).map(({ name, input }) => ({
    name,
    reason: 'INVALID_REC' as const,
    create: () => ({ run: makeRun(), input }),
  })),
  ...([
    { name: 'missing board member', input: { rec: '3' } },
    { name: 'empty board member', input: { rec: '3', boardMember: '' } },
    { name: 'unknown board member', input: { rec: '3', boardMember: 'unknown' } },
    { name: 'wrong-case board member', input: { rec: '3', boardMember: 'MEDICAL' } },
  ] as const).map(({ name, input }) => ({
    name,
    reason: 'INVALID_BOARD_MEMBER' as const,
    create: () => ({ run: makeRun(), input }),
  })),
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('campaign 008 Expert heal policy fields', () => {
  it('returns the REC input and board member select when heroeRec is missing', () => {
    const run = makeRun();
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    const fields = policy.fields?.(run, 1, deps) ?? [];

    expect(fields.map((field) => field.key)).toEqual(['rec', 'boardMember']);
    const rec = requiredField(fields, 'rec');
    expect(rec.kind).toBe('number');
    expect(rec.label).toBe('REC del héroe');

    const board = requiredField(fields, 'boardMember');
    expect(board.kind).toBe('select');
    expect(board.label).toBe('Miembro de la Junta');
    if (board.kind !== 'select') throw new Error('Expected a select field');
    expect(board.initialValue).toBe('medicalDirector');
    expect(board.options).toEqual([...BOARD_MEMBER_OPTIONS]);

    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });

  it('hides the REC input when heroeRec is already stored', () => {
    const run = makeRun({ heroeRec: 3 });
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    const fields = policy.fields?.(run, 1, deps) ?? [];

    expect(fields.map((field) => field.key)).toEqual(['boardMember']);
    expect(fields.some((field) => field.key === 'rec')).toBe(false);
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 008 Expert heal policy eligibility and explanation', () => {
  it('delegates canHeal to campaign 008 eligibility using the injected hero lookup', () => {
    const run = makeRun();
    const before = structuredClone(run);
    const { deps, random, heroLookup } = makeDeps();

    expect(policy.canHeal(run, 1, deps)).toBe(true);
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
    expect(run).toEqual(before);
  });

  it('returns false for ineligible runs without drawing randomness', () => {
    const ineligibleRuns = [
      makeRun({ campaignDifficulty: 'NORMAL' }),
      makeRun({ status: 'COMPLETED' }),
      makeRun({ status: 'ABANDONED' }),
      makeRun({ status: 'LOST' }),
      makeRun({ scenario1Status: 'PENDING' }),
      makeRun({ activeScenario: 'none' }),
      makeRun({ currentHp: PRINTED_HP }),
    ];

    for (const run of ineligibleRuns) {
      const { deps, random } = makeDeps();
      expect(policy.canHeal(run, 1, deps)).toBe(false);
      expect(random).not.toHaveBeenCalled();
    }

    expect(policy.canHeal(makeRun(), 9, makeDeps().deps)).toBe(false);
    expect(policy.canHeal(makeRun(), 1, makeDeps(missingHeroLookup).deps)).toBe(false);
  });

  it('returns the exact Spanish explanation without drawing randomness or mutating the run', () => {
    const run = makeRun();
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    expect(policy.explanation(run, 1, deps)).toBe(EXPLANATION);
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 008 Expert heal policy successful heal', () => {
  it.each([
    {
      boardMember: 'medicalDirector',
      label: 'Director médico',
      currentHp: 3,
      rec: 4,
      healed: 4,
    },
    {
      boardMember: 'surveillanceDirector',
      label: 'Director de vigilancia',
      currentHp: 6,
      rec: 4,
      healed: 4,
    },
    {
      boardMember: 'operationsDirector',
      label: 'Directora de operaciones',
      currentHp: 8,
      rec: 5,
      healed: 2,
    },
  ] as const)(
    'heals with $boardMember and returns the exact Spanish result text',
    ({ boardMember, label, currentHp, rec, healed }) => {
      const run = makeRun({ currentHp });
      const before = structuredClone(run);
      const { deps, random, heroLookup } = makeDeps();

      const result = policy.heal(run, 1, deps, {
        rec: String(rec),
        boardMember,
      });

      expect(result).toEqual({
        ok: true,
        run: expect.any(Object),
        resultText: `Contador de secreto en ${label}: ${healed} puntos de vida curados.`,
      });
      if (!result.ok) return;
      expect(Object.keys(result).sort()).toEqual(['ok', 'resultText', 'run']);
      expect(result.run).not.toBe(run);
      expect(result.run.players[0].currentHp).toBe(currentHp + healed);
      expect(result.run.players[0].heroeRec).toBe(rec);
      expect(result.run.remainingSecrets?.[2]?.[boardMember]).toBe(3);
      expect(run).toEqual(before);
      expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('reuses stored heroeRec and ignores raw REC input on later uses', () => {
    const run = makeRun({ heroeRec: 2, currentHp: 5 });
    const before = structuredClone(run);
    const { deps, random } = makeDeps();

    const result = policy.heal(run, 1, deps, {
      rec: 'not-a-number',
      boardMember: 'surveillanceDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Contador de secreto en Director de vigilancia: 2 puntos de vida curados.',
    });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(7);
    expect(result.run.players[0].heroeRec).toBe(2);
    expect(result.run.remainingSecrets?.[2]?.surveillanceDirector).toBe(3);
    expect(run).toEqual(before);
    expect(random).not.toHaveBeenCalled();
  });

  it('uses the injected hero lookup printed HP for healing and result text', () => {
    const run = makeRun({ currentHp: 10 });
    const { deps, random, heroLookup } = makeDeps(() => ({ heroePrintedHp: 14 }));

    const result = policy.heal(run, 1, deps, {
      rec: '6',
      boardMember: 'medicalDirector',
    });

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Contador de secreto en Director médico: 4 puntos de vida curados.',
    });
    if (result.ok) {
      expect(result.run.players[0].currentHp).toBe(14);
      expect(result.run.players[0].heroeRec).toBe(6);
    }
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
    expect(random).not.toHaveBeenCalled();
  });
});

describe('campaign 008 Expert heal policy refusals', () => {
  it.each(refusalCases)(
    'refuses $name with the exact Spanish message, no mutation and no random draw',
    ({ create, reason }) => {
      const {
        run,
        playerNumber = 1,
        lookup = () => ({ heroePrintedHp: PRINTED_HP }),
        input = VALID_RAW_INPUT,
      } = create();
      const before = structuredClone(run);
      const { deps, random } = makeDeps(lookup);

      const result = policy.heal(run, playerNumber, deps, input);

      expect(result).toEqual({ ok: false, message: FAILURE_MESSAGES[reason] });
      expect(Object.keys(result).sort()).toEqual(['message', 'ok']);
      expect('run' in result).toBe(false);
      expect(run).toEqual(before);
      expect(random).not.toHaveBeenCalled();
    },
  );

  it('reports the exact missing hero message using the injected hero lookup', () => {
    const { deps, heroLookup } = makeDeps(() => undefined);

    const result = policy.heal(makeRun(), 1, deps, VALID_RAW_INPUT);

    expect(result).toEqual({
      ok: false,
      message: 'No se encontró el héroe en el catálogo.',
    });
    expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);
  });
});
