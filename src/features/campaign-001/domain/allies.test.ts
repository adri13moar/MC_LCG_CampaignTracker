import { describe, expect, it } from 'vitest';

import type { CampaignRun, ScenarioEntry, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { addRescuedAlly, canEditAllies, removeRescuedAlly, rescuedAlliesCountMismatch } from './allies';

function runWithPlayers(count: number, overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    playerCount: count,
    players: Array.from({ length: count }, (_, index) => ({
      playerNumber: index + 1,
      ...makeValidExpertPlayer({ playerName: `Player ${index + 1}` }),
    })),
    ...overrides,
  });
}

function scenario3(status: ScenarioStatus = 'CURRENT'): Record<string, ScenarioEntry> {
  return { scenario3: { status } };
}

describe('campaign 001 rescued allies', () => {
  it('adds allies up to four per player and blocks duplicates across players', () => {
    let run = runWithPlayers(2, { scenarios: scenario3() });

    for (const ally of ['SHANG_CHI', 'WHITE_TIGER', 'MOON_KNIGHT', 'ELEKTRA'] as const) {
      const added = addRescuedAlly(run, 1, ally);
      expect(added.ok).toBe(true);
      if (!added.ok) return;
      run = added.run;
    }

    expect(run.players[0].rescuedAlly).toEqual(['SHANG_CHI', 'WHITE_TIGER', 'MOON_KNIGHT', 'ELEKTRA']);
    expect(addRescuedAlly(run, 1, 'SHANG_CHI')).toEqual({ ok: false, reason: 'LIMIT_REACHED' });
    expect(addRescuedAlly(run, 2, 'SHANG_CHI')).toEqual({
      ok: false,
      reason: 'ALLY_HELD_BY_OTHER',
      holder: 1,
    });
  });

  it('keeps an empty array after removing the last ally', () => {
    const base = runWithPlayers(1, { scenarios: scenario3() });
    const added = addRescuedAlly(base, 1, 'ELEKTRA');
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const removed = removeRescuedAlly(added.run, 1, 'ELEKTRA');
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.run.players[0].rescuedAlly).toEqual([]);
  });

  it('allows removing only an ally actually held by the player', () => {
    const run = runWithPlayers(1, { scenarios: scenario3() });

    expect(removeRescuedAlly(run, 1, 'ELEKTRA')).toEqual({ ok: false, reason: 'NOT_RESCUED' });
    expect(removeRescuedAlly(run, 9, 'ELEKTRA')).toEqual({ ok: false, reason: 'UNKNOWN_PLAYER' });
  });

  it('enables editing only while scenario3 is CURRENT in an IN_PROGRESS run', () => {
    for (const status of ['CURRENT', 'PENDING', 'SUCCESSFUL', 'FAILED'] as const) {
      const run = runWithPlayers(1, { scenarios: scenario3(status) });
      expect(canEditAllies(run)).toBe(status === 'CURRENT');
      if (status !== 'CURRENT') {
        expect(addRescuedAlly(run, 1, 'ELEKTRA')).toEqual({ ok: false, reason: 'SCENARIO_NOT_CURRENT' });
        expect(removeRescuedAlly(run, 1, 'ELEKTRA')).toEqual({ ok: false, reason: 'SCENARIO_NOT_CURRENT' });
      }
    }
    for (const status of ['COMPLETED', 'ABANDONED', 'LOST'] as const) {
      const run = runWithPlayers(1, { scenarios: scenario3('CURRENT'), status });
      expect(canEditAllies(run)).toBe(false);
      expect(addRescuedAlly(run, 1, 'ELEKTRA')).toEqual({ ok: false, reason: 'SCENARIO_NOT_CURRENT' });
    }
  });

  it('reports a count mismatch without blocking the run', () => {
    const run = runWithPlayers(1, {
      scenarios: { scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 2 } },
    }) as CampaignRun;

    expect(rescuedAlliesCountMismatch(run)).toBe(true);

    const added = addRescuedAlly(runWithPlayers(1, { scenarios: scenario3() }), 1, 'ELEKTRA');
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    const matching = {
      ...added.run,
      scenarios: { scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 1 } },
    } as CampaignRun;
    expect(rescuedAlliesCountMismatch(matching)).toBe(false);
  });
});
