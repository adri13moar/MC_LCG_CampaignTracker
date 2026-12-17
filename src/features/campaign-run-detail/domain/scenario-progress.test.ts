import { describe, expect, it } from 'vitest';

import type { HeroCatalogEntry } from '../data/hero-catalog';
import {
  recordCampaignScenarioResult,
  setCampaignNotes,
  setPlayerAspect,
  setPlayerHp,
} from './scenario-progress';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';

const TODAY = '2026-11-23';

const heroLookup = (heroeId: string): HeroCatalogEntry | undefined =>
  heroeId === 'SMPP'
    ? {
        heroeId: 'SMPP',
        heroeName: 'Spiderman (Peter Parker)',
        heroeAlterEgo: 'Peter Parker',
        heroePrintedHp: 10,
        heroeSpecificAlly: [],
      }
    : undefined;

function normalRun() {
  return makeValidRun({
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
  });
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
    expect(result.run.scenarios.scenario1).toEqual({ status: 'SUCCESSFUL', endingHp: { 1: 10 } });
    expect(result.run.scenarios.scenario2.status).toBe('CURRENT');
    expect(result.run.players[0].currentHp).toBe(10);
  });

  it('caps current and ending HP to the printed hero HP in Expert', () => {
    const result = recordCampaignScenarioResult(expertRun(25), 'scenario1', 'SUCCESSFUL', TODAY, heroLookup);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.run.players[0].currentHp).toBe(10);
    expect(result.run.scenarios.scenario1).toEqual({ status: 'SUCCESSFUL', endingHp: { 1: 10 } });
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

  it('changes aspects and rejects invalid values', () => {
    const changed = setPlayerAspect(normalRun(), 1, 'JUSTICE');

    expect(changed.ok).toBe(true);
    if (changed.ok) expect(changed.run.players[0].aspect).toBe('JUSTICE');
    expect(setPlayerAspect(normalRun(), 1, 'UNKNOWN' as never)).toEqual({
      ok: false,
      error: 'INVALID_ASPECT',
    });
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
