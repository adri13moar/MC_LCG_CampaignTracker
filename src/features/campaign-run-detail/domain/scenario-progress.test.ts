import { describe, expect, it } from 'vitest';

import type { CampaignRun, HeroAspect } from '../../run-lifecycle/domain/campaign-run';
import type { HeroCatalogEntry } from '../data/hero-catalog';
import {
  prepareScenarioSuccessDraft,
  recordCampaignScenarioResult,
  resolveEndingHpInputs,
  setCampaignNotes,
  setPlayerAspects,
  setPlayerHp,
} from './scenario-progress';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';

const TODAY = '2026-11-23';

const heroLookup = (heroeId: string): HeroCatalogEntry | undefined => {
  if (heroeId === 'SMPP') {
    return {
      heroeId: 'SMPP',
      heroeName: 'Spiderman (Peter Parker)',
      heroeAlterEgo: 'Peter Parker',
      heroePrintedHp: 10,
      heroeSpecificAlly: [],
    };
  }
  if (heroeId === 'HULK') {
    return {
      heroeId: 'HULK',
      heroeName: 'Hulk',
      heroeAlterEgo: 'Bruce Banner',
      heroePrintedHp: 18,
      heroeSpecificAlly: [],
    };
  }
  if (heroeId === 'SPWO') {
    return {
      heroeId: 'SPWO',
      heroeName: 'Spiderwoman',
      heroeAlterEgo: 'Jessica Drew',
      heroePrintedHp: 11,
      heroeSpecificAlly: [],
    };
  }
  if (heroeId === 'ADWA') {
    return {
      heroeId: 'ADWA',
      heroeName: 'Adam Warlock',
      heroeAlterEgo: 'Adam Warlock',
      heroePrintedHp: 11,
      heroeSpecificAlly: [],
    };
  }
  return undefined;
};

function runForHero(heroeId: string, aspects: readonly HeroAspect[]): CampaignRun {
  return makeValidRun({
    players: [
      {
        playerNumber: 1,
        ...makeValidNormalPlayer({ heroeId }),
        aspects: [...aspects],
      },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
  });
}

function normalRun() {
  return runForHero('SMPP', ['LEADERSHIP']);
}

function expertRun(currentHp: number | null = 10, heroeId = 'SMPP') {
  return makeValidRun({
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp, heroeId }) }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
  });
}

function expertTwoPlayerRun() {
  return makeValidRun({
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    playerCount: 2,
    players: [
      { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 10 }) },
      { playerNumber: 2, ...makeValidExpertPlayer({ heroeId: 'HULK', currentHp: 18 }) },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
  });
}

function finalRun(difficulty: 'NORMAL' | 'EXPERT' = 'NORMAL') {
  return makeValidRun({
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players: [{ playerNumber: 1, ...makeValidExpertPlayer() }],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
      scenario3: { status: 'SUCCESSFUL' },
      scenario4: { status: 'SUCCESSFUL' },
      scenario5: { status: 'CURRENT' },
    },
  });
}

describe('recordCampaignScenarioResult', () => {
  it('advances the current scenario without mutating the input', () => {
    const run = normalRun();

    const result = recordCampaignScenarioResult(run, 'scenario1', 'SUCCESSFUL', TODAY);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({ status: 'SUCCESSFUL' });
    expect(result.run.scenarios.scenario2).toEqual({ status: 'CURRENT' });
    expect(result.run.scenarios.scenario1).not.toHaveProperty('endingHp');
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('completes the run when the last scenario succeeds', () => {
    const result = recordCampaignScenarioResult(finalRun(), 'scenario5', 'SUCCESSFUL', TODAY);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.status).toBe('COMPLETED');
    expect(result.run.endDate).toBe(TODAY);
    expect(result.run.scenarios.scenario5).toEqual({ status: 'SUCCESSFUL' });
  });

  it('rejects invalid transitions', () => {
    const run = normalRun();
    expect(recordCampaignScenarioResult(run, 'scenario2', 'SUCCESSFUL', TODAY)).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_CURRENT',
    });
    expect(recordCampaignScenarioResult(run, 'scenario6', 'SUCCESSFUL', TODAY)).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
    expect(
      recordCampaignScenarioResult({ ...run, status: 'COMPLETED' }, 'scenario1', 'SUCCESSFUL', TODAY),
    ).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
  });

  it('captures ending HP and carries it to the next Expert scenario', () => {
    const result = recordCampaignScenarioResult(expertRun(10), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 10 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.players[0].currentHp).toBe(10);
  });

  it('caps current and ending HP to the printed hero HP in Expert', () => {
    const result = recordCampaignScenarioResult(expertRun(25), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(10);
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 10 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });
  });

  it('rejects invalid or missing Expert HP', () => {
    expect(recordCampaignScenarioResult(expertRun(null), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(recordCampaignScenarioResult(expertRun(10.5), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
  });

  it('rejects an unknown hero when Expert HP lookup is required', () => {
    expect(
      recordCampaignScenarioResult(expertRun(10, 'UNKNOWN'), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup),
    ).toEqual({ ok: false, error: 'UNKNOWN_HERO' });
  });

  it('does not capture ending HP in Normal difficulty', () => {
    const result = recordCampaignScenarioResult(normalRun(), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).not.toHaveProperty('endingHp');
  });

  it('stores ending aspect snapshots for single, dual ordered and empty aspect players', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 4,
      players: [
        {
          playerNumber: 1,
          ...makeValidExpertPlayer({
            heroeId: 'SMPP',
            heroeName: 'Spider-Man',
            aspects: ['JUSTICE'],
            currentHp: 8,
          }),
        },
        {
          playerNumber: 2,
          ...makeValidExpertPlayer({
            heroeId: 'SPWO',
            heroeName: 'Spiderwoman',
            aspects: ['JUSTICE', 'LEADERSHIP'],
            currentHp: 9,
          }),
        },
        {
          playerNumber: 3,
          ...makeValidExpertPlayer({
            heroeId: 'ADWA',
            heroeName: 'Adam Warlock',
            aspects: [],
            currentHp: 7,
          }),
        },
        {
          playerNumber: 4,
          ...makeValidExpertPlayer({
            heroeId: 'HULK',
            heroeName: 'Hulk',
            aspects: ['AGGRESSION'],
            currentHp: 15,
          }),
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
      },
    });

    const result = recordCampaignScenarioResult(run, 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 8, 2: 9, 3: 7, 4: 15 },
      endingAspects: {
        1: ['JUSTICE'],
        2: ['LEADERSHIP', 'JUSTICE'],
        3: [],
        4: ['AGGRESSION'],
      },
    });
    const snapshot = (result.run.scenarios.scenario1 as { endingAspects?: Record<number, HeroAspect[]> })
      .endingAspects;
    expect(snapshot).toBeDefined();
    result.run.players.forEach((player) => {
      expect(snapshot?.[player.playerNumber]).not.toBe(player.aspects);
    });
    expect(result.run.players[1].aspects).toEqual(['JUSTICE', 'LEADERSHIP']);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('keeps earlier endingAspects historical after later aspect edits and captures a new snapshot', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [
        {
          playerNumber: 1,
          ...makeValidExpertPlayer({ aspects: ['LEADERSHIP'], currentHp: 9 }),
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
      },
    });

    const first = recordCampaignScenarioResult(run, 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const edited = setPlayerAspects(first.run, 1, ['JUSTICE']);
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 9 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });

    const second = recordCampaignScenarioResult(edited.run, 'scenario2', 'SUCCESSFUL', TODAY, heroLookup);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 9 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });
    expect(second.run.scenarios.scenario2).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 9 },
      endingAspects: { 1: ['JUSTICE'] },
    });
  });

  it('deletes stored endingHp and endingAspects when a Normal scenario succeeds', () => {
    const run = makeValidRun({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: [{ playerNumber: 1, ...makeValidNormalPlayer({ aspects: ['LEADERSHIP'] }) }],
      scenarios: {
        scenario1: {
          status: 'CURRENT',
          endingHp: { 1: 4 },
          endingAspects: { 1: ['LEADERSHIP'] },
        },
        scenario2: { status: 'PENDING' },
      },
    });

    const result = recordCampaignScenarioResult(run, 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({ status: 'SUCCESSFUL' });
    expect(result.run.scenarios.scenario1).not.toHaveProperty('endingHp');
    expect(result.run.scenarios.scenario1).not.toHaveProperty('endingAspects');
  });

  it('sets LOST when the final Expert scenario fails', () => {
    const result = recordCampaignScenarioResult(finalRun('EXPERT'), 'scenario5', 'FAILED', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.status).toBe('LOST');
    expect(result.run.endDate).toBe(TODAY);
    expect(result.run.scenarios.scenario5).toEqual({ status: 'FAILED' });
  });

  it('does not allow other Expert scenarios or Normal runs to fail', () => {
    expect(recordCampaignScenarioResult(expertRun(), 'scenario1', 'FAILED', TODAY, heroLookup)).toEqual({
      ok: false,
      error: 'FAILED_NOT_ALLOWED',
    });
    expect(recordCampaignScenarioResult(finalRun(), 'scenario5', 'FAILED', TODAY, heroLookup)).toEqual({
      ok: false,
      error: 'FAILED_NOT_ALLOWED',
    });
  });
});

describe('prepareScenarioSuccessDraft', () => {
  it('prepares an Expert draft from carried HP without mutating the run', () => {
    const run = expertRun(7);

    const result = prepareScenarioSuccessDraft(run, 'scenario1', heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].currentHp).toBe(7);
    expect(result.run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
    expect(run.players[0].currentHp).toBe(7);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });

  it('prefers preserved scenario endingHp over carried currentHp', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 9 }) }],
      scenarios: {
        scenario1: {
          status: 'CURRENT',
          endingHp: { 1: 4 },
          endingAspects: { 1: ['JUSTICE'] },
        },
        scenario2: { status: 'PENDING' },
      },
    });

    const result = prepareScenarioSuccessDraft(run, 'scenario1', heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(4);
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'CURRENT',
      endingHp: { 1: 4 },
      endingAspects: { 1: ['JUSTICE'] },
    });
    expect(run.players[0].currentHp).toBe(9);
  });

  it('prepares every player in a multi-player run from preserved or carried HP', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [
        { playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 9 }) },
        { playerNumber: 2, ...makeValidExpertPlayer({ heroeId: 'HULK', currentHp: 15 }) },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT', endingHp: { 1: 4 } },
        scenario2: { status: 'PENDING' },
      },
    });

    const result = prepareScenarioSuccessDraft(run, 'scenario1', heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players.map((player) => player.currentHp)).toEqual([4, 15]);
  });

  it('falls back to printed HP when carried HP is missing', () => {
    const result = prepareScenarioSuccessDraft(expertRun(null), 'scenario1', heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(10);
  });

  it('clamps prepared HP to 0..printed HP', () => {
    const overPrinted = prepareScenarioSuccessDraft(expertRun(25), 'scenario1', heroLookup);
    expect(overPrinted.ok).toBe(true);
    if (overPrinted.ok) expect(overPrinted.run.players[0].currentHp).toBe(10);

    const preservedOverPrinted = prepareScenarioSuccessDraft(
      makeValidRun({
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'EXPERT',
        players: [{ playerNumber: 1, ...makeValidExpertPlayer({ currentHp: 9 }) }],
        scenarios: {
          scenario1: { status: 'CURRENT', endingHp: { 1: 25 } },
          scenario2: { status: 'PENDING' },
        },
      }),
      'scenario1',
      heroLookup,
    );
    expect(preservedOverPrinted.ok).toBe(true);
    if (preservedOverPrinted.ok) expect(preservedOverPrinted.run.players[0].currentHp).toBe(10);
  });

  it('rejects an unknown hero in Expert', () => {
    expect(prepareScenarioSuccessDraft(expertRun(10, 'UNKNOWN'), 'scenario1', heroLookup)).toEqual({
      ok: false,
      error: 'UNKNOWN_HERO',
    });
  });

  it('returns a cloned unchanged Normal run', () => {
    const run = normalRun();

    const result = prepareScenarioSuccessDraft(run, 'scenario1', heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run).toEqual(run);
    expect(result.run).not.toBe(run);
    expect(result.run.players[0].currentHp).toBeNull();
  });
});

describe('resolveEndingHpInputs', () => {
  it('resolves raw Expert HP inputs into a cloned run with multiple players', () => {
    const run = expertTwoPlayerRun();

    const result = resolveEndingHpInputs(run, { 1: '7', 2: '12' }, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run).not.toBe(run);
    expect(result.run.players.map((player) => player.currentHp)).toEqual([7, 12]);
    expect(run.players.map((player) => player.currentHp)).toEqual([10, 18]);
  });

  it('clamps negative and over-printed raw Expert HP values', () => {
    const negative = resolveEndingHpInputs(expertRun(10), { 1: '-3' }, heroLookup);
    expect(negative.ok).toBe(true);
    if (negative.ok) expect(negative.run.players[0].currentHp).toBe(0);

    const overPrinted = resolveEndingHpInputs(expertRun(10), { 1: '25' }, heroLookup);
    expect(overPrinted.ok).toBe(true);
    if (overPrinted.ok) expect(overPrinted.run.players[0].currentHp).toBe(10);

    const overPrintedMulti = resolveEndingHpInputs(expertTwoPlayerRun(), { 1: '7', 2: '99' }, heroLookup);
    expect(overPrintedMulti.ok).toBe(true);
    if (overPrintedMulti.ok) {
      expect(overPrintedMulti.run.players.map((player) => player.currentHp)).toEqual([7, 18]);
    }
  });

  it('rejects empty, whitespace, decimal, non-numeric and missing raw values', () => {
    expect(resolveEndingHpInputs(expertRun(10), { 1: '' }, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(resolveEndingHpInputs(expertRun(10), { 1: '   ' }, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(resolveEndingHpInputs(expertRun(10), { 1: '10.5' }, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(resolveEndingHpInputs(expertRun(10), { 1: 'abc' }, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(resolveEndingHpInputs(expertRun(10), {}, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
    expect(resolveEndingHpInputs(expertTwoPlayerRun(), { 1: '7' }, heroLookup)).toEqual({
      ok: false,
      error: 'INVALID_HP',
    });
  });

  it('rejects an unknown hero when resolving raw Expert HP', () => {
    expect(resolveEndingHpInputs(expertRun(10, 'UNKNOWN'), { 1: '5' }, heroLookup)).toEqual({
      ok: false,
      error: 'UNKNOWN_HERO',
    });
  });
});

describe('Expert ending HP modal capture flow', () => {
  it('stores modal ending HP and carries it into the next scenario', () => {
    const run = expertTwoPlayerRun();

    const draft = prepareScenarioSuccessDraft(run, 'scenario1', heroLookup);
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    const resolved = resolveEndingHpInputs(draft.run, { 1: '4', 2: '15' }, heroLookup);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;

    const result = recordCampaignScenarioResult(resolved.run, 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 4, 2: 15 },
      endingAspects: { 1: ['LEADERSHIP'], 2: ['LEADERSHIP'] },
    });
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.players.map((player) => player.currentHp)).toEqual([4, 15]);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
    expect(run.players.map((player) => player.currentHp)).toEqual([10, 18]);
  });

  it('captures carried HP directly without draft preparation (regression)', () => {
    const run = expertRun(7);

    const result = recordCampaignScenarioResult(run, 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.scenarios.scenario1).toEqual({
      status: 'SUCCESSFUL',
      endingHp: { 1: 7 },
      endingAspects: { 1: ['LEADERSHIP'] },
    });
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.players[0].currentHp).toBe(7);
    expect(run.scenarios.scenario1).toEqual({ status: 'CURRENT' });
  });
});

describe('player edits', () => {
  it('caps and validates current HP in Expert', () => {
    const capped = setPlayerHp(expertRun(10), 1, -5, heroLookup);
    expect(capped.ok).toBe(true);
    if (capped.ok) expect(capped.run.players[0].currentHp).toBe(0);

    const maximum = setPlayerHp(expertRun(10), 1, 99, heroLookup);
    expect(maximum.ok).toBe(true);
    if (maximum.ok) expect(maximum.run.players[0].currentHp).toBe(10);

    expect(setPlayerHp(expertRun(10), 1, null, heroLookup)).toEqual({ ok: false, error: 'INVALID_HP' });
    expect(setPlayerHp(normalRun(), 1, 5, heroLookup)).toEqual({ ok: false, error: 'INVALID_HP' });
    expect(setPlayerHp(expertRun(10), 9, 5, heroLookup)).toEqual({ ok: false, error: 'INVALID_HP' });
  });

  it('stores notes within the 2000-character limit', () => {
    const stored = setCampaignNotes(normalRun(), 'x'.repeat(2000));

    expect(stored.ok).toBe(true);
    if (stored.ok) expect(stored.run.notes).toBe('x'.repeat(2000));
    expect(setCampaignNotes(normalRun(), 'x'.repeat(2001))).toEqual({
      ok: false,
      error: 'INVALID_NOTES',
    });
  });
});

describe('setPlayerAspects', () => {
  it('sets one valid aspect for a standard hero and returns a clone without mutating the input', () => {
    const run = runForHero('SMPP', ['LEADERSHIP']);
    const before = structuredClone(run);

    const result = setPlayerAspects(run, 1, ['JUSTICE']);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run).not.toBe(run);
    expect(result.run.players[0]).not.toBe(run.players[0]);
    expect(result.run.players[0].aspects).toEqual(['JUSTICE']);
    expect(run).toEqual(before);
  });

  it('rejects aspect lists that do not match the standard hero policy', () => {
    const run = runForHero('SMPP', ['LEADERSHIP']);

    for (const aspects of [
      [],
      ['JUSTICE', 'LEADERSHIP'],
      ['JUSTICE', 'JUSTICE'],
      ['UNKNOWN'],
      ['JUSTICE', 'UNKNOWN'],
    ]) {
      expect(setPlayerAspects(run, 1, aspects as never)).toEqual({
        ok: false,
        error: 'INVALID_ASPECT',
      });
    }
  });

  it('accepts only an empty aspect list for Adam Warlock', () => {
    const run = runForHero('ADWA', []);
    const before = structuredClone(run);

    const valid = setPlayerAspects(run, 1, []);
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.run).not.toBe(run);
      expect(valid.run.players[0].aspects).toEqual([]);
    }
    expect(run).toEqual(before);

    for (const aspects of [['JUSTICE'], ['JUSTICE', 'LEADERSHIP'], ['UNKNOWN']]) {
      expect(setPlayerAspects(run, 1, aspects as never)).toEqual({
        ok: false,
        error: 'INVALID_ASPECT',
      });
    }
  });

  it('accepts two distinct aspects for Spiderwoman and stores them in catalog order', () => {
    const run = runForHero('SPWO', ['LEADERSHIP', 'JUSTICE']);
    const before = structuredClone(run);

    const result = setPlayerAspects(run, 1, ['JUSTICE', 'LEADERSHIP']);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run).not.toBe(run);
    expect(result.run.players[0]).not.toBe(run.players[0]);
    expect(result.run.players[0].aspects).toEqual(['LEADERSHIP', 'JUSTICE']);
    expect(run).toEqual(before);
  });

  it('rejects duplicate, incomplete, excess and unknown aspect lists for Spiderwoman', () => {
    const run = runForHero('SPWO', ['LEADERSHIP', 'JUSTICE']);

    for (const aspects of [
      [],
      ['JUSTICE'],
      ['JUSTICE', 'JUSTICE'],
      ['JUSTICE', 'UNKNOWN'],
      ['UNKNOWN'],
      ['JUSTICE', 'LEADERSHIP', 'PROTECTION'],
    ]) {
      expect(setPlayerAspects(run, 1, aspects as never)).toEqual({
        ok: false,
        error: 'INVALID_ASPECT',
      });
    }
  });

  it('rejects aspect edits for an unknown player', () => {
    const run = runForHero('SMPP', ['LEADERSHIP']);

    expect(setPlayerAspects(run, 2, ['JUSTICE'])).toEqual({
      ok: false,
      error: 'INVALID_ASPECT',
    });
  });
});
