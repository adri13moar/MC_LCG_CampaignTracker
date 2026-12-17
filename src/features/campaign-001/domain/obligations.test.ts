import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import { recordCampaignScenarioResult } from '../../campaign-run-detail/domain/scenario-progress';
import { makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { addObligation, availableObligations, canAddObligation, obligationLimitMessage } from './obligations';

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
