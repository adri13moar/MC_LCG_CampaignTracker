import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  currentDraftPlayer,
  openDraft,
  openDraftAfterSuccess,
  reevaluateBasicUpgradeTier,
  selectDraftOption,
  skipDraftOption,
} from './upgrades';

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

function runWithBasicUpgrades(): CampaignRun {
  const base = runWithPlayers(2);
  return {
    ...base,
    players: base.players.map((player) => ({
      ...player,
      basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
    })),
  } as CampaignRun;
}

describe('campaign 001 upgrade drafts', () => {
  it('opens the tech draft with all players unresolved when scenario1 succeeds', () => {
    const run = runWithPlayers(3, { scenarios: { scenario1: { status: 'SUCCESSFUL' } } });

    const opened = openDraftAfterSuccess(run, 'scenario1');

    expect(opened.drafts?.techUpgrade).toEqual({
      kind: 'TECH',
      turnOrder: [1, 2, 3],
      resolutions: {
        1: { status: 'UNRESOLVED' },
        2: { status: 'UNRESOLVED' },
        3: { status: 'UNRESOLVED' },
      },
      finalized: false,
    });
    expect(opened.players.every((player) => player.techUpgrade === undefined)).toBe(true);
    expect(openDraftAfterSuccess(run, 'scenario3')).toBe(run);
  });

  it('opens the basic draft when scenario2 succeeds', () => {
    const run = runWithPlayers(1);

    expect(openDraftAfterSuccess(run, 'scenario2').drafts?.basicUpgrade?.kind).toBe('BASIC');
  });

  it('runs the draft in player order, removes taken options, supports skip and finalizes', () => {
    let run = openDraft(runWithPlayers(3), 'TECH');

    expect(currentDraftPlayer(run, 'TECH')).toBe(1);

    const first = selectDraftOption(run, 'TECH', 1, 'LASER_CANNON');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    run = first.run;
    expect(currentDraftPlayer(run, 'TECH')).toBe(2);
    expect(selectDraftOption(run, 'TECH', 2, 'LASER_CANNON')).toEqual({
      ok: false,
      reason: 'OPTION_UNAVAILABLE',
    });
    expect(selectDraftOption(run, 'TECH', 1, 'TACTICAL_SCANNER')).toEqual({
      ok: false,
      reason: 'NOT_YOUR_TURN',
    });

    const skipped = skipDraftOption(run, 'TECH', 2);
    expect(skipped.ok).toBe(true);
    if (!skipped.ok) return;
    run = skipped.run;

    const last = selectDraftOption(run, 'TECH', 3, 'TACTICAL_SCANNER');
    expect(last.ok).toBe(true);
    if (!last.ok) return;
    run = last.run;

    expect(run.drafts?.techUpgrade?.finalized).toBe(true);
    expect(run.players.map((player) => player.techUpgrade)).toEqual([
      'LASER_CANNON',
      undefined,
      'TACTICAL_SCANNER',
    ]);
    expect(selectDraftOption(run, 'TECH', 2, 'EMERGENCY_TELEPORTER')).toEqual({
      ok: false,
      reason: 'DRAFT_FINALIZED',
    });
  });

  it('resumes a partially completed draft after a reload', () => {
    const opened = openDraft(runWithPlayers(2), 'BASIC');
    const first = selectDraftOption(opened, 'BASIC', 1, 'ATTACK');
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const reloaded = JSON.parse(JSON.stringify(first.run)) as CampaignRun;

    expect(currentDraftPlayer(reloaded, 'BASIC')).toBe(2);
    expect(openDraft(reloaded, 'BASIC')).toBe(reloaded);
    expect(skipDraftOption(reloaded, 'BASIC', 2).ok).toBe(true);
  });

  it('rejects unknown options and players without changing the run', () => {
    const run = openDraft(runWithPlayers(1), 'TECH');

    expect(selectDraftOption(run, 'TECH', 1, 'UNKNOWN')).toEqual({ ok: false, reason: 'UNKNOWN_OPTION' });
    expect(skipDraftOption(run, 'TECH', 9)).toEqual({ ok: false, reason: 'UNKNOWN_PLAYER' });
  });
});

describe('campaign 001 basic upgrade tier', () => {
  it('promotes and reverts the tier with the scenario 4 milestones', () => {
    const base = runWithBasicUpgrades();

    const eligible = {
      ...base,
      scenarios: {
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: true,
          playersEndedInHeroMode: [1, 2],
        },
      },
    } as CampaignRun;

    const promoted = reevaluateBasicUpgradeTier(eligible);
    expect(promoted.players.map((player) => player.basicUpgrade?.tier)).toEqual(['IMPROVED', 'IMPROVED']);

    const partiallyReverted = reevaluateBasicUpgradeTier({
      ...eligible,
      scenarios: {
        scenario4: { ...eligible.scenarios.scenario4, playersEndedInHeroMode: [1] },
      },
    } as CampaignRun);
    expect(partiallyReverted.players.map((player) => player.basicUpgrade?.tier)).toEqual(['IMPROVED', 'BASIC']);

    const prisonNotDefeated = reevaluateBasicUpgradeTier({
      ...eligible,
      scenarios: {
        scenario4: { ...eligible.scenarios.scenario4, hydraPrisonDefeated: false },
      },
    } as CampaignRun);
    expect(prisonNotDefeated.players.map((player) => player.basicUpgrade?.tier)).toEqual(['BASIC', 'BASIC']);
  });

  it('requires scenario4 to be successful', () => {
    const base = runWithBasicUpgrades();
    const currentScenario4 = {
      ...base,
      scenarios: { scenario4: { status: 'CURRENT', hydraPrisonDefeated: true, playersEndedInHeroMode: [1, 2] } },
    } as CampaignRun;

    expect(reevaluateBasicUpgradeTier(currentScenario4).players.map((player) => player.basicUpgrade?.tier)).toEqual([
      'BASIC',
      'BASIC',
    ]);
  });

  it('keeps the tier frozen in a terminal run', () => {
    const base = runWithBasicUpgrades();
    const terminal = {
      ...base,
      status: 'COMPLETED',
      scenarios: { scenario4: { status: 'SUCCESSFUL', hydraPrisonDefeated: true, playersEndedInHeroMode: [1, 2] } },
    } as CampaignRun;

    expect(reevaluateBasicUpgradeTier(terminal)).toBe(terminal);

    for (const status of ['ABANDONED', 'LOST'] as const) {
      const other = { ...terminal, status } as CampaignRun;
      expect(reevaluateBasicUpgradeTier(other)).toBe(other);
    }
  });

  it('does not change players without a basic upgrade', () => {
    const run = runWithPlayers(1);

    expect(reevaluateBasicUpgradeTier(run)).toBe(run);
  });
});
