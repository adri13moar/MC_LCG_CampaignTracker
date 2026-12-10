import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  FUTURE_PAST_CARDS,
  availableFuturePastCards,
  clearFuturePastCard,
  futurePastCompleteness,
  setFuturePastCard,
  setFuturePastVictoryFlag,
} from './future-past';

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 1,
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 005 Future Past cards', () => {
  it('transcribes the five cards with Spanish labels', () => {
    expect(FUTURE_PAST_CARDS).toEqual([
      { card: 'NIMROD', spanishName: 'Nimrod' },
      { card: 'BASTION', spanishName: 'Bastión' },
      { card: 'NIMROD_GATE', spanishName: 'Portal de Nimrod' },
      { card: 'BASTIONS_MACHINATIONS', spanishName: 'Las maquinaciones de Bastión' },
      { card: 'NANOSENTINEL_TECH', spanishName: 'Tecnología de Nanocentinela' },
    ]);
  });

  it('assigns a card and excludes it from the other scenarios', () => {
    const run = run005();
    const assigned = setFuturePastCard(run, 1, 'NIMROD');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    expect(assigned.run.futurePastEncounterDeck).toEqual({ 1: 'NIMROD' });
    expect(availableFuturePastCards(assigned.run, 2).map((card) => card.card)).not.toContain(
      'NIMROD',
    );
  });

  it('rejects duplicates, unknown cards, pending scenarios and terminal runs', () => {
    const run = run005();
    run.futurePastEncounterDeck = { 1: 'NIMROD' };
    expect(setFuturePastCard(run, 2, 'NIMROD')).toEqual({
      ok: false,
      error: 'CARD_ALREADY_ASSIGNED',
    });
    expect(setFuturePastCard(run, 2, 'UNKNOWN' as never)).toEqual({
      ok: false,
      error: 'UNKNOWN_CARD',
    });
    expect(setFuturePastCard(run, 2, 'BASTION')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
    expect(setFuturePastCard({ ...run, status: 'COMPLETED' }, 1, 'BASTION')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('allows edits on successful scenarios and clears an assignment', () => {
    const run = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    const assigned = setFuturePastCard(run, 1, 'NIMROD');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;

    const cleared = clearFuturePastCard(assigned.run, 1);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.futurePastEncounterDeck).toEqual({});
  });

  it('toggles victory flags and reports completeness', () => {
    const run = run005();
    expect(futurePastCompleteness(run)).toEqual({ assigned: 0, total: 5, complete: false });

    const flagged = setFuturePastVictoryFlag(run, 'nimrodInVictoryDisplay', true);
    expect(flagged.ok).toBe(true);
    if (!flagged.ok) return;
    expect(flagged.run.futurePastVictoryDisplay?.nimrodInVictoryDisplay).toBe(true);

    flagged.run.futurePastEncounterDeck = {
      1: 'NIMROD',
      2: 'BASTION',
      3: 'NIMROD_GATE',
      4: 'BASTIONS_MACHINATIONS',
      5: 'NANOSENTINEL_TECH',
    };
    expect(futurePastCompleteness(flagged.run)).toEqual({ assigned: 5, total: 5, complete: true });
  });
});
