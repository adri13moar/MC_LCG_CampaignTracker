import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  FUTURE_PAST_CARDS,
  setFuturePastVictoryFlag,
  toggleFuturePastCard,
} from './future-past';
import { readFuturePastAssignments } from './run-fields';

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

  it('toggles multiple cards in one scenario without cross-scenario uniqueness', () => {
    const run = run005({
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });

    const first = toggleFuturePastCard(run, 1, 'NIMROD');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.run.futurePastEncounterDeck).toEqual({ 1: ['NIMROD'] });

    const second = toggleFuturePastCard(first.run, 1, 'BASTION');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.run.futurePastEncounterDeck).toEqual({ 1: ['NIMROD', 'BASTION'] });

    const sameCardOtherScenario = toggleFuturePastCard(second.run, 2, 'NIMROD');
    expect(sameCardOtherScenario.ok).toBe(true);
    if (!sameCardOtherScenario.ok) return;
    expect(sameCardOtherScenario.run.futurePastEncounterDeck).toEqual({
      1: ['NIMROD', 'BASTION'],
      2: ['NIMROD'],
    });

    const removed = toggleFuturePastCard(sameCardOtherScenario.run, 1, 'NIMROD');
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.run.futurePastEncounterDeck).toEqual({ 1: ['BASTION'], 2: ['NIMROD'] });
  });

  it('rejects scenario 5, unknown cards, pending scenarios and terminal runs', () => {
    const run = run005();
    expect(toggleFuturePastCard(run, 5, 'NIMROD')).toEqual({
      ok: false,
      error: 'UNKNOWN_SCENARIO',
    });
    expect(toggleFuturePastCard(run, 1, 'UNKNOWN' as never)).toEqual({
      ok: false,
      error: 'UNKNOWN_CARD',
    });
    expect(toggleFuturePastCard(run, 2, 'BASTION')).toEqual({
      ok: false,
      error: 'SCENARIO_NOT_EDITABLE',
    });
    expect(toggleFuturePastCard({ ...run, status: 'COMPLETED' }, 1, 'BASTION')).toEqual({
      ok: false,
      error: 'RUN_NOT_IN_PROGRESS',
    });
  });

  it('reads legacy single-card values as a one-element array and removes them', () => {
    const run = run005();
    run.futurePastEncounterDeck = { 1: 'NIMROD' };
    expect(readFuturePastAssignments(run, 1)).toEqual(['NIMROD']);

    const removed = toggleFuturePastCard(run, 1, 'NIMROD');
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.futurePastEncounterDeck).toEqual({});
  });

  it('toggles victory flags', () => {
    const run = run005();
    const flagged = setFuturePastVictoryFlag(run, 'nimrodInVictoryDisplay', true);
    expect(flagged.ok).toBe(true);
    if (!flagged.ok) return;
    expect(flagged.run.futurePastVictoryDisplay?.nimrodInVictoryDisplay).toBe(true);
  });
});
