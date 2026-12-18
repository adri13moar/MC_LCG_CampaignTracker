import { describe, expect, it, vi } from 'vitest';

import type {
  CampaignRun,
  CampaignStatus,
  Difficulty,
  ScenarioEntry,
} from '../../run-lifecycle/domain/campaign-run';
import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import { recordCampaignScenarioResult } from '../../campaign-run-detail/domain/scenario-progress';
import {
  cloneDeep,
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import {
  addObligation,
  addRandomObligation,
  availableObligations,
  canAddObligation,
  canHeal,
  obligationLimitMessage,
} from './obligations';
import type { RedSkullObligation } from './run-fields';

const printedHp = 10;
const lookup = (heroeId: string): HeroCatalogEntry | undefined => ({
  heroeId,
  heroeName: 'Spider-Man',
  heroeAlterEgo: 'Peter Parker',
  heroePrintedHp: printedHp,
  heroeSpecificAlly: [],
});

function expertRun(playerCount: number, currentHp = 4, scenarioKey = 'scenario2'): CampaignRun {
  return makeValidRun({
    playerCount,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: Array.from({ length: playerCount }, (_, index) => ({
      playerNumber: index + 1,
      ...makeValidExpertPlayer({ playerName: `Player ${index + 1}`, currentHp }),
    })),
    scenarios: {
      scenario1: { status: 'PENDING' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
      [scenarioKey]: { status: 'CURRENT' },
    },
  });
}

interface HealRunOptions {
  playerCount?: number;
  currentHp?: number | null;
  status?: CampaignStatus;
  campaignDifficulty?: Difficulty;
  scenarios?: Record<string, ScenarioEntry>;
  obligationsByPlayer?: Partial<Record<number, RedSkullObligation[]>>;
}

function healRun(options: HealRunOptions = {}): CampaignRun {
  const {
    playerCount = 1,
    currentHp = 4,
    status = 'IN_PROGRESS',
    campaignDifficulty = 'EXPERT',
    scenarios = {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
    },
    obligationsByPlayer = {},
  } = options;

  return makeValidRun({
    status,
    campaignDifficulty,
    scenarioDifficulty: 'EXPERT',
    playerCount,
    players: Array.from({ length: playerCount }, (_, index) => {
      const playerNumber = index + 1;
      const obligations = obligationsByPlayer[playerNumber];
      return {
        playerNumber,
        ...makeValidExpertPlayer({ playerName: `Player ${playerNumber}`, currentHp }),
        ...(obligations ? { obligations: [...obligations] } : {}),
      };
    }),
    scenarios,
  });
}

function normalHealRun(): CampaignRun {
  return makeValidRun({
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'CURRENT' },
    },
  });
}

const allObligations: RedSkullObligation[] = [
  'ZOLA_ALGORITHM',
  'MEDICAL_EMERGENCY',
  'MARTIAL_LAW',
  'ANTI_HERO_PROPAGANDA',
];

type HeroLookupFn = (heroeId: string) => { heroePrintedHp: number } | undefined;
const missingHeroLookup = (): undefined => undefined;

type HealFailureReason =
  | 'NORMAL_DIFFICULTY'
  | 'RUN_NOT_EDITABLE'
  | 'SCENARIO1_NOT_COMPLETE'
  | 'SCENARIO_NOT_ACTIVE'
  | 'UNKNOWN_PLAYER'
  | 'LIMIT_REACHED'
  | 'UNKNOWN_HERO'
  | 'HP_NOT_DAMAGED';

describe('campaign 001 Expert obligations', () => {
  it('offers all four obligations with assigned ones marked', () => {
    const run = expertRun(1);
    const added = addObligation(run, 1, 'ZOLA_ALGORITHM', lookup);
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const options = availableObligations(added.run, 1);
    expect(options.map((option) => option.key)).toEqual([
      'ZOLA_ALGORITHM',
      'MEDICAL_EMERGENCY',
      'MARTIAL_LAW',
      'ANTI_HERO_PROPAGANDA',
    ]);
    expect(options.map((option) => option.assigned)).toEqual([true, false, false, false]);
    expect(options[0].spanishName).toBe('Algoritmo de Zola');
  });

  it('prevents duplicate types for a player but allows sharing across players', () => {
    const first = addObligation(expertRun(2), 1, 'ZOLA_ALGORITHM', lookup);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    let run = first.run;

    const duplicate = addObligation(run, 1, 'ZOLA_ALGORITHM', lookup);
    expect(duplicate).toEqual({ ok: false, reason: 'DUPLICATE' });

    const shared = addObligation(run, 2, 'ZOLA_ALGORITHM', lookup);
    expect(shared.ok).toBe(true);
    if (!shared.ok) return;
    run = shared.run;
    expect(run.players.map((player) => player.obligations)).toEqual([['ZOLA_ALGORITHM'], ['ZOLA_ALGORITHM']]);
  });

  it('restores printed HP before the scenario ending HP is captured', () => {
    const run = expertRun(1, 4);
    const added = addObligation(run, 1, 'MEDICAL_EMERGENCY', lookup);
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    expect(added.run.players[0].currentHp).toBe(printedHp);

    const recorded = recordCampaignScenarioResult(added.run, 'scenario2', 'SUCCESSFUL', '2026-11-23', lookup);
    expect(recorded.ok).toBe(true);
    if (!recorded.ok) return;
    expect(recorded.run.scenarios.scenario2.endingHp).toEqual({ 1: printedHp });
  });

  it('does not restore HP when it is already at or above the printed value', () => {
    const run = expertRun(1, printedHp + 3);
    const added = addObligation(run, 1, 'MARTIAL_LAW', lookup);
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.run.players[0].currentHp).toBe(printedHp + 3);
  });

  it('limits each player to four obligations and reports the replacement message', () => {
    let run = expertRun(1);
    for (const obligation of ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY', 'MARTIAL_LAW', 'ANTI_HERO_PROPAGANDA'] as const) {
      const added = addObligation(run, 1, obligation, lookup);
      expect(added.ok).toBe(true);
      if (!added.ok) return;
      run = added.run;
    }

    expect(canAddObligation(run, 1)).toBe(false);
    expect(obligationLimitMessage(run, 1)).toBe('Todas las obligaciones han sido añadidas al mazo del jugador');
    expect(addObligation(run, 1, 'ZOLA_ALGORITHM', lookup)).toEqual({ ok: false, reason: 'LIMIT_REACHED' });
  });

  it('hides the mechanic in Normal runs and before scenario2', () => {
    const normal = makeValidRun({
      players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
      scenarios: { scenario2: { status: 'CURRENT' } },
    });

    expect(availableObligations(normal, 1)).toEqual([]);
    expect(canAddObligation(normal, 1)).toBe(false);
    expect(addObligation(normal, 1, 'ZOLA_ALGORITHM', lookup)).toEqual({ ok: false, reason: 'NORMAL_DIFFICULTY' });

    const firstScenario = expertRun(1, 4, 'scenario1');
    expect(canAddObligation(firstScenario, 1)).toBe(false);
    expect(addObligation(firstScenario, 1, 'ZOLA_ALGORITHM', lookup)).toEqual({
      ok: false,
      reason: 'SCENARIO_NOT_ACTIVE',
    });
  });

  it('rejects unknown obligations and players without changing the run', () => {
    const run = expertRun(1);

    expect(addObligation(run, 1, 'UNKNOWN' as never, lookup)).toEqual({ ok: false, reason: 'UNKNOWN_OBLIGATION' });
    expect(addObligation(run, 9, 'ZOLA_ALGORITHM', lookup)).toEqual({ ok: false, reason: 'UNKNOWN_PLAYER' });
  });
});

describe('campaign 001 Expert heal eligibility', () => {
  it('allows healing for an eligible damaged Expert run', () => {
    expect(canHeal(healRun(), 1, lookup)).toBe(true);
  });

  it('allows healing while some obligation types remain unassigned', () => {
    const run = healRun({ obligationsByPlayer: { 1: ['ZOLA_ALGORITHM'] } });

    expect(canHeal(run, 1, lookup)).toBe(true);
  });

  it.each(['scenario2', 'scenario3', 'scenario4', 'scenario5'])(
    'allows healing when %s is the active Scenario 2+ step',
    (activeScenario) => {
      const run = healRun({
        scenarios: {
          scenario1: { status: 'SUCCESSFUL' },
          [activeScenario]: { status: 'CURRENT' },
        },
      });

      expect(canHeal(run, 1, lookup)).toBe(true);
    },
  );

  it('refuses healing in Normal runs', () => {
    expect(canHeal(normalHealRun(), 1, lookup)).toBe(false);
  });

  it.each(['COMPLETED', 'ABANDONED', 'LOST'] as const)(
    'refuses healing when the run is %s',
    (status) => {
      expect(canHeal(healRun({ status }), 1, lookup)).toBe(false);
    },
  );

  it.each(['CURRENT', 'PENDING'] as const)(
    'refuses healing when Scenario 1 is %s',
    (status) => {
      const run = healRun({
        scenarios: {
          scenario1: { status },
          scenario2: { status: 'CURRENT' },
        },
      });

      expect(canHeal(run, 1, lookup)).toBe(false);
    },
  );

  it('refuses healing when no Scenario 2+ is CURRENT', () => {
    const run = healRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    expect(canHeal(run, 1, lookup)).toBe(false);
  });

  it.each([
    ['equal to printed HP', printedHp],
    ['above printed HP', printedHp + 3],
    ['missing (null)', null],
  ] as const)('refuses healing when current HP is %s', (_label, currentHp) => {
    expect(canHeal(healRun({ currentHp }), 1, lookup)).toBe(false);
  });

  it('refuses healing for an unknown player', () => {
    expect(canHeal(healRun(), 9, lookup)).toBe(false);
  });

  it('refuses healing when the hero lookup has no printed HP', () => {
    expect(canHeal(healRun(), 1, missingHeroLookup)).toBe(false);
  });

  it('refuses healing when all four obligation types are assigned', () => {
    const run = healRun({ obligationsByPlayer: { 1: allObligations } });

    expect(canHeal(run, 1, lookup)).toBe(false);
  });
});

describe('campaign 001 Expert random heal obligation', () => {
  const selectionCases: Array<{
    name: string;
    assigned: RedSkullObligation[];
    randomValue: number;
    expected: RedSkullObligation;
    spanishName: string;
  }> = [
    {
      name: 'first of all four',
      assigned: [],
      randomValue: 0,
      expected: 'ZOLA_ALGORITHM',
      spanishName: 'Algoritmo de Zola',
    },
    {
      name: 'second of all four',
      assigned: [],
      randomValue: 0.25,
      expected: 'MEDICAL_EMERGENCY',
      spanishName: 'Emergencia médica',
    },
    {
      name: 'third of all four',
      assigned: [],
      randomValue: 0.5,
      expected: 'MARTIAL_LAW',
      spanishName: 'Ley marcial',
    },
    {
      name: 'fourth of all four',
      assigned: [],
      randomValue: 0.75,
      expected: 'ANTI_HERO_PROPAGANDA',
      spanishName: 'Propaganda antiheroica',
    },
    {
      name: 'upper clamp of all four',
      assigned: [],
      randomValue: 1,
      expected: 'ANTI_HERO_PROPAGANDA',
      spanishName: 'Propaganda antiheroica',
    },
    {
      name: 'first unassigned after Zola',
      assigned: ['ZOLA_ALGORITHM'],
      randomValue: 0,
      expected: 'MEDICAL_EMERGENCY',
      spanishName: 'Emergencia médica',
    },
    {
      name: 'middle unassigned after Zola',
      assigned: ['ZOLA_ALGORITHM'],
      randomValue: 0.5,
      expected: 'MARTIAL_LAW',
      spanishName: 'Ley marcial',
    },
    {
      name: 'last unassigned near one after Zola',
      assigned: ['ZOLA_ALGORITHM'],
      randomValue: 0.999,
      expected: 'ANTI_HERO_PROPAGANDA',
      spanishName: 'Propaganda antiheroica',
    },
    {
      name: 'upper clamp after Zola',
      assigned: ['ZOLA_ALGORITHM'],
      randomValue: 1,
      expected: 'ANTI_HERO_PROPAGANDA',
      spanishName: 'Propaganda antiheroica',
    },
  ];

  it.each(selectionCases)(
    'adds the expected obligation when random is $randomValue ($name)',
    ({ assigned, randomValue, expected, spanishName }) => {
      const run = healRun({ obligationsByPlayer: { 1: assigned } });
      const before = cloneDeep(run);
      const random = vi.fn(() => randomValue);

      const result = addRandomObligation(run, 1, lookup, random);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.obligation).toBe(expected);
      expect(result.run.players[0].obligations).toEqual([...assigned, expected]);
      expect(result.run.players[0].currentHp).toBe(printedHp);
      expect(result.run).not.toBe(run);
      expect(run).toEqual(before);
      expect(random).toHaveBeenCalledTimes(1);
      expect(
        availableObligations(result.run, 1).find((option) => option.key === expected)?.spanishName,
      ).toBe(spanishName);
    },
  );

  it('lets a second player receive the same obligation type without sharing mutable state', () => {
    const run = healRun({ playerCount: 2, currentHp: 4 });
    const before = cloneDeep(run);
    const firstRandom = vi.fn(() => 0);

    const first = addRandomObligation(run, 1, lookup, firstRandom);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.obligation).toBe('ZOLA_ALGORITHM');
    expect(first.run.players[0].obligations).toEqual(['ZOLA_ALGORITHM']);
    expect(first.run.players[0].currentHp).toBe(printedHp);
    expect(first.run.players[1].obligations ?? []).toEqual([]);
    expect(first.run.players[1].currentHp).toBe(4);
    expect(firstRandom).toHaveBeenCalledTimes(1);
    expect(run).toEqual(before);
    expect(run.players[0].obligations ?? []).toEqual([]);
    expect(run.players[1].obligations ?? []).toEqual([]);
    expect(run.players.map((player) => player.currentHp)).toEqual([4, 4]);

    const firstRunBefore = cloneDeep(first.run);
    const secondRandom = vi.fn(() => 0);

    const second = addRandomObligation(first.run, 2, lookup, secondRandom);
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.obligation).toBe('ZOLA_ALGORITHM');
    expect(second.run.players.map((player) => player.obligations)).toEqual([
      ['ZOLA_ALGORITHM'],
      ['ZOLA_ALGORITHM'],
    ]);
    expect(second.run.players.map((player) => player.currentHp)).toEqual([printedHp, printedHp]);
    expect(secondRandom).toHaveBeenCalledTimes(1);
    expect(second.run).not.toBe(first.run);
    expect(second.run.players).not.toBe(first.run.players);
    expect(second.run.players[0]).not.toBe(first.run.players[0]);
    expect(second.run.players[0].obligations).not.toBe(first.run.players[0].obligations);
    expect(first.run).toEqual(firstRunBefore);
    expect(first.run.players[1].obligations ?? []).toEqual([]);
    expect(first.run.players[1].currentHp).toBe(4);
  });

  const refusalCases: Array<{
    name: string;
    reason: HealFailureReason;
    create: () => { run: CampaignRun; playerNumber: number; heroLookup: HeroLookupFn };
  }> = [
    {
      name: 'Normal difficulty run',
      reason: 'NORMAL_DIFFICULTY',
      create: () => ({ run: normalHealRun(), playerNumber: 1, heroLookup: lookup }),
    },
    ...(['COMPLETED', 'ABANDONED', 'LOST'] as const).map((status) => ({
      name: `${status} run`,
      reason: 'RUN_NOT_EDITABLE' as const,
      create: () => ({ run: healRun({ status }), playerNumber: 1, heroLookup: lookup }),
    })),
    {
      name: 'Scenario 1 not successful',
      reason: 'SCENARIO1_NOT_COMPLETE',
      create: () => ({
        run: healRun({
          scenarios: {
            scenario1: { status: 'PENDING' },
            scenario2: { status: 'CURRENT' },
          },
        }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
    {
      name: 'no Scenario 2+ CURRENT',
      reason: 'SCENARIO_NOT_ACTIVE',
      create: () => ({
        run: healRun({
          scenarios: {
            scenario1: { status: 'SUCCESSFUL' },
            scenario2: { status: 'PENDING' },
          },
        }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
    {
      name: 'unknown player',
      reason: 'UNKNOWN_PLAYER',
      create: () => ({ run: healRun(), playerNumber: 9, heroLookup: lookup }),
    },
    {
      name: 'four obligations already assigned',
      reason: 'LIMIT_REACHED',
      create: () => ({
        run: healRun({ obligationsByPlayer: { 1: allObligations } }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
    {
      name: 'unknown hero',
      reason: 'UNKNOWN_HERO',
      create: () => ({ run: healRun(), playerNumber: 1, heroLookup: missingHeroLookup }),
    },
    {
      name: 'current HP equal to printed HP',
      reason: 'HP_NOT_DAMAGED',
      create: () => ({
        run: healRun({ currentHp: printedHp }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
    {
      name: 'current HP above printed HP',
      reason: 'HP_NOT_DAMAGED',
      create: () => ({
        run: healRun({ currentHp: printedHp + 3 }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
    {
      name: 'current HP missing',
      reason: 'HP_NOT_DAMAGED',
      create: () => ({
        run: healRun({ currentHp: null }),
        playerNumber: 1,
        heroLookup: lookup,
      }),
    },
  ];

  it.each(refusalCases)(
    'refuses $name with $reason without calling random or mutating the run',
    ({ create, reason }) => {
      const { run, playerNumber, heroLookup } = create();
      const before = cloneDeep(run);
      const random = vi.fn(() => 0);

      const result = addRandomObligation(run, playerNumber, heroLookup, random);

      expect(result).toEqual({ ok: false, reason });
      expect(random).not.toHaveBeenCalled();
      expect(run).toEqual(before);
    },
  );
});
