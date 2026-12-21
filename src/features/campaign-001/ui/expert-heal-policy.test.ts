import { describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  Difficulty,
  ScenarioEntry,
  ScenarioStatus,
} from '../../run-lifecycle/domain/campaign-run';
import {
  cloneDeep,
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import type {
  ExpertHealDeps,
  ExpertHealPolicy,
} from '../../campaign-run-detail/domain/expert-heal';
import type { RedSkullObligation } from '../domain/run-fields';
import { campaign001ExpertHealPolicy } from './expert-heal-policy';

const policy: ExpertHealPolicy = campaign001ExpertHealPolicy;

const PRINTED_HP = 10;
const EXPLANATION =
  'Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.';

const ALL_OBLIGATIONS: readonly RedSkullObligation[] = [
  'ZOLA_ALGORITHM',
  'MEDICAL_EMERGENCY',
  'MARTIAL_LAW',
  'ANTI_HERO_PROPAGANDA',
];

const OBLIGATION_LABELS: Readonly<Record<RedSkullObligation, string>> = {
  ZOLA_ALGORITHM: 'Algoritmo de Zola',
  MEDICAL_EMERGENCY: 'Emergencia médica',
  MARTIAL_LAW: 'Ley marcial',
  ANTI_HERO_PROPAGANDA: 'Propaganda antiheroica',
};

type HeroLookup = ExpertHealDeps['heroLookup'];

const defaultHeroLookup: HeroLookup = () => ({ heroePrintedHp: PRINTED_HP });
const missingHeroLookup: HeroLookup = () => undefined;

interface RunOptions {
  playerCount?: number;
  currentHp?: number | null;
  status?: CampaignRun['status'];
  campaignDifficulty?: Difficulty;
  scenarios?: Record<string, ScenarioEntry>;
  obligationsByPlayer?: Partial<Record<number, readonly RedSkullObligation[]>>;
  heroeIds?: Partial<Record<number, string>>;
}

function makeRun(options: RunOptions = {}): CampaignRun {
  const {
    playerCount = 1,
    currentHp = 6,
    status = 'IN_PROGRESS',
    campaignDifficulty = 'EXPERT',
    scenarios = {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
    },
    obligationsByPlayer = {},
    heroeIds = {},
  } = options;

  const expert = campaignDifficulty === 'EXPERT';
  return makeValidRun({
    campaignId: '001',
    status,
    endDate: status === 'IN_PROGRESS' ? null : '2026-11-23',
    campaignDifficulty,
    scenarioDifficulty: campaignDifficulty,
    playerCount,
    players: Array.from({ length: playerCount }, (_, index) => {
      const playerNumber = index + 1;
      const obligations = obligationsByPlayer[playerNumber];
      const heroeId = heroeIds[playerNumber];
      const fields = {
        playerName: `Player ${playerNumber}`,
        ...(obligations !== undefined ? { obligations: [...obligations] } : {}),
        ...(heroeId !== undefined ? { heroeId } : {}),
      };
      return {
        playerNumber,
        ...(expert
          ? makeValidExpertPlayer({ currentHp, ...fields })
          : makeValidNormalPlayer(fields)),
      };
    }),
    scenarios,
  });
}

function makeDeps(
  randomValue: number | (() => number) = 0,
  heroLookup: HeroLookup = defaultHeroLookup,
) {
  const random = vi.fn<() => number>(
    typeof randomValue === 'function' ? randomValue : () => randomValue,
  );
  const lookupSpy = vi.fn<HeroLookup>(heroLookup);
  const deps: ExpertHealDeps = { random, heroLookup: lookupSpy };
  return { deps, random, heroLookup: lookupSpy };
}

describe('campaign 001 Expert heal policy eligibility', () => {
  it('allows healing for an eligible damaged Expert run', () => {
    const { deps } = makeDeps(0);

    expect(policy.canHeal(makeRun(), 1, deps)).toBe(true);
  });

  it('allows healing while some obligation types remain unassigned', () => {
    const run = makeRun({
      obligationsByPlayer: { 1: ['ZOLA_ALGORITHM', 'MARTIAL_LAW'] },
    });

    expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'] as const)(
    'allows healing when %s is the active Scenario 2+ step',
    (activeScenario) => {
      const run = makeRun({
        scenarios: {
          scenario1: { status: 'SUCCESSFUL' },
          [activeScenario]: { status: 'CURRENT' },
        },
      });

      expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(true);
    },
  );

  it('refuses healing in Normal runs', () => {
    const run = makeRun({ campaignDifficulty: 'NORMAL' });

    expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(false);
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)(
    'refuses healing when the run is %s',
    (status) => {
      expect(policy.canHeal(makeRun({ status }), 1, makeDeps(0).deps)).toBe(false);
    },
  );

  it.each(['CURRENT', 'PENDING', 'FAILED'] as const)(
    'refuses healing when Scenario 1 is %s',
    (status: ScenarioStatus) => {
      const run = makeRun({
        scenarios: {
          scenario1: { status },
          scenario2: { status: 'CURRENT' },
        },
      });

      expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(false);
    },
  );

  it('refuses healing when no Scenario 2+ is CURRENT', () => {
    const run = makeRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(false);
  });

  it('refuses healing for an unknown player', () => {
    expect(policy.canHeal(makeRun(), 9, makeDeps(0).deps)).toBe(false);
  });

  it.each([
    ['at the printed value', PRINTED_HP],
    ['above the printed value', PRINTED_HP + 3],
    ['missing (null)', null],
  ] as const)('refuses healing when current HP is %s', (_label, currentHp) => {
    expect(policy.canHeal(makeRun({ currentHp }), 1, makeDeps(0).deps)).toBe(false);
  });

  it('refuses healing when the injected hero lookup has no printed HP', () => {
    const { deps, heroLookup } = makeDeps(0, missingHeroLookup);

    expect(policy.canHeal(makeRun(), 1, deps)).toBe(false);
    expect(heroLookup).toHaveBeenCalledWith('SMPP');
  });

  it('refuses healing when all four obligation types are assigned', () => {
    const run = makeRun({ obligationsByPlayer: { 1: ALL_OBLIGATIONS } });

    expect(policy.canHeal(run, 1, makeDeps(0).deps)).toBe(false);
  });
});

describe('campaign 001 Expert heal policy explanation', () => {
  it('returns the exact campaign 001 Spanish explanation without randomness', () => {
    const { deps, random } = makeDeps(0);

    expect(policy.explanation(makeRun(), 1, deps)).toBe(EXPLANATION);
    expect(random).not.toHaveBeenCalled();
  });
});

interface SelectionCase {
  name: string;
  assigned: readonly RedSkullObligation[];
  randomValue: number;
  expected: RedSkullObligation;
}

const selectionCases: readonly SelectionCase[] = [
  {
    name: 'the low bound of all four',
    assigned: [],
    randomValue: 0,
    expected: 'ZOLA_ALGORITHM',
  },
  {
    name: 'the second of all four',
    assigned: [],
    randomValue: 0.25,
    expected: 'MEDICAL_EMERGENCY',
  },
  {
    name: 'the third of all four',
    assigned: [],
    randomValue: 0.5,
    expected: 'MARTIAL_LAW',
  },
  {
    name: 'the fourth of all four',
    assigned: [],
    randomValue: 0.75,
    expected: 'ANTI_HERO_PROPAGANDA',
  },
  {
    name: 'the upper bound of all four',
    assigned: [],
    randomValue: 0.999,
    expected: 'ANTI_HERO_PROPAGANDA',
  },
  {
    name: 'the first unassigned obligation after Zola',
    assigned: ['ZOLA_ALGORITHM'],
    randomValue: 0,
    expected: 'MEDICAL_EMERGENCY',
  },
  {
    name: 'the middle unassigned obligation after Zola',
    assigned: ['ZOLA_ALGORITHM'],
    randomValue: 0.5,
    expected: 'MARTIAL_LAW',
  },
  {
    name: 'the upper bound after Zola',
    assigned: ['ZOLA_ALGORITHM'],
    randomValue: 0.999,
    expected: 'ANTI_HERO_PROPAGANDA',
  },
  {
    name: 'skipping assigned lower keys at the low bound',
    assigned: ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY'],
    randomValue: 0,
    expected: 'MARTIAL_LAW',
  },
  {
    name: 'skipping an assigned upper key at the upper bound',
    assigned: ['ANTI_HERO_PROPAGANDA'],
    randomValue: 0.999,
    expected: 'MARTIAL_LAW',
  },
  {
    name: 'the only remaining obligation at the exact upper clamp',
    assigned: ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY', 'MARTIAL_LAW'],
    randomValue: 1,
    expected: 'ANTI_HERO_PROPAGANDA',
  },
];

describe('campaign 001 Expert heal policy successful heal', () => {
  it.each(selectionCases)(
    'adds $expected with $name, restores printed HP and leaves the source unchanged',
    ({ assigned, randomValue, expected }) => {
      const run = makeRun({
        playerCount: 2,
        currentHp: 6,
        obligationsByPlayer: { 1: assigned },
      });
      const before = cloneDeep(run);
      const { deps, random, heroLookup } = makeDeps(randomValue);

      const result = policy.heal(run, 1, deps);

      expect(result).toEqual({
        ok: true,
        run: expect.any(Object),
        resultText: `Obligación añadida: ${OBLIGATION_LABELS[expected]}`,
      });
      if (!result.ok) return;
      expect(Object.keys(result).sort()).toEqual(['ok', 'resultText', 'run']);
      expect(result.run).not.toBe(run);
      expect(result.run.players[0].obligations).toEqual([...assigned, expected]);
      expect(result.run.players[0].currentHp).toBe(PRINTED_HP);
      expect(result.run.players[1].obligations).toBeUndefined();
      expect(result.run.players[1].currentHp).toBe(6);
      expect(run).toEqual(before);
      expect(run.players[0].obligations ?? []).toEqual([...assigned]);
      expect(run.players[0].currentHp).toBe(6);
      expect(random).toHaveBeenCalledTimes(1);
      expect(heroLookup).toHaveBeenCalledWith('SMPP');
    },
  );

  it('uses the injected hero lookup for printed HP restoration', () => {
    const run = makeRun({
      currentHp: 5,
      heroeIds: { 1: 'CUSTOM_HERO' },
    });
    const before = cloneDeep(run);
    const { deps, random, heroLookup } = makeDeps(0, () => ({ heroePrintedHp: 8 }));

    const result = policy.heal(run, 1, deps);

    expect(result).toEqual({
      ok: true,
      run: expect.any(Object),
      resultText: 'Obligación añadida: Algoritmo de Zola',
    });
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(8);
    expect(result.run.players[0].obligations).toEqual(['ZOLA_ALGORITHM']);
    expect(run).toEqual(before);
    expect(random).toHaveBeenCalledTimes(1);
    expect(heroLookup).toHaveBeenCalledWith('CUSTOM_HERO');
  });
});

interface RefusalCase {
  name: string;
  message: string;
  create: () => { run: CampaignRun; playerNumber: number; heroLookup?: HeroLookup };
}

const refusalCases: readonly RefusalCase[] = [
  {
    name: 'Normal difficulty',
    message: 'Las obligaciones solo existen en Experto.',
    create: () => ({
      run: makeRun({ campaignDifficulty: 'NORMAL' }),
      playerNumber: 1,
    }),
  },
  ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
    name: `${status} run`,
    message: 'La partida no es editable.',
    create: () => ({ run: makeRun({ status }), playerNumber: 1 }),
  })),
  ...(['PENDING', 'CURRENT', 'FAILED'] as const).map((status) => ({
    name: `Scenario 1 ${status}`,
    message: 'Supera el escenario 1 antes de curar.',
    create: () => ({
      run: makeRun({
        scenarios: {
          scenario1: { status },
          scenario2: { status: 'CURRENT' },
        },
      }),
      playerNumber: 1,
    }),
  })),
  {
    name: 'no active Scenario 2+',
    message: 'Todavía no puedes añadir obligaciones.',
    create: () => ({
      run: makeRun({
        scenarios: {
          scenario1: { status: 'SUCCESSFUL' },
          scenario2: { status: 'PENDING' },
          scenario3: { status: 'PENDING' },
          scenario4: { status: 'PENDING' },
          scenario5: { status: 'PENDING' },
        },
      }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown player',
    message: 'Jugador desconocido.',
    create: () => ({ run: makeRun(), playerNumber: 9 }),
  },
  {
    name: 'four obligations already assigned',
    message: 'No se pueden añadir más opciones.',
    create: () => ({
      run: makeRun({ obligationsByPlayer: { 1: ALL_OBLIGATIONS } }),
      playerNumber: 1,
    }),
  },
  {
    name: 'unknown hero',
    message: 'No se encontró el héroe en el catálogo.',
    create: () => ({
      run: makeRun(),
      playerNumber: 1,
      heroLookup: missingHeroLookup,
    }),
  },
  {
    name: 'current HP at printed HP',
    message: 'El héroe ya tiene sus puntos de vida completos.',
    create: () => ({
      run: makeRun({ currentHp: PRINTED_HP }),
      playerNumber: 1,
    }),
  },
  {
    name: 'current HP above printed HP',
    message: 'El héroe ya tiene sus puntos de vida completos.',
    create: () => ({
      run: makeRun({ currentHp: PRINTED_HP + 3 }),
      playerNumber: 1,
    }),
  },
  {
    name: 'current HP missing (null)',
    message: 'El héroe ya tiene sus puntos de vida completos.',
    create: () => ({
      run: makeRun({ currentHp: null }),
      playerNumber: 1,
    }),
  },
];

describe('campaign 001 Expert heal policy refusals', () => {
  it.each(refusalCases)(
    'refuses $name with the exact message without drawing randomness or mutating the run',
    ({ create, message }) => {
      const { run, playerNumber, heroLookup } = create();
      const before = cloneDeep(run);
      const random = vi.fn<() => number>(() => 0);
      const lookup = vi.fn<HeroLookup>(heroLookup ?? defaultHeroLookup);
      const deps: ExpertHealDeps = { random, heroLookup: lookup };

      const result = policy.heal(run, playerNumber, deps);

      expect(result).toEqual({ ok: false, message });
      expect(Object.keys(result).sort()).toEqual(['message', 'ok']);
      expect(random).not.toHaveBeenCalled();
      expect(run).toEqual(before);
    },
  );
});
