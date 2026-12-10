import { describe, expect, it } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  availableUpgradeCards,
  isUpgradeUnlocked,
  randomUpgrade,
  toggleUpgrade,
} from './upgrades';

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  const run = makeValidRun({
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
  run.players[0].role = 'BRAWLER';
  run.players[0].roleAspects = ['Aggression', 'Protection'];
  run.players[0].roleUpgradesUsed = {};
  return run;
}

describe('campaign 005 role upgrades', () => {
  it('unlocks scenario 1 unconditionally and later scenarios by the previous defeat', () => {
    const run = run005();
    expect(isUpgradeUnlocked(run, 0)).toBe(false);
    expect(isUpgradeUnlocked(run, 1)).toBe(true);
    expect(isUpgradeUnlocked(run, 2)).toBe(false);

    run.scenarioDefeats = { scaredPoliceDefeated: true };
    expect(isUpgradeUnlocked(run, 2)).toBe(true);
    expect(isUpgradeUnlocked(run, 3)).toBe(false);

    run.scenarioDefeats = { scaredPoliceDefeated: true, enemyOfMyEnemyDefeated: true };
    expect(isUpgradeUnlocked(run, 3)).toBe(true);
  });

  it('toggles a card per scenario and removes it on the second toggle', () => {
    const run = run005();
    const added = toggleUpgrade(run, 1, 1, 176);
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.run.players[0].roleUpgradesUsed).toEqual({ 1: [176] });

    const removed = toggleUpgrade(added.run, 1, 1, 176);
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.run.players[0].roleUpgradesUsed).toEqual({ 1: [] });
  });

  it('keeps upgrades per scenario and allows successful scenarios', () => {
    const run = run005();
    run.players[0].roleUpgradesUsed = { 1: [176], 2: [177] };
    const edited = toggleUpgrade(run, 1, 1, 178);
    expect(edited.ok).toBe(true);
    if (edited.ok) {
      expect(edited.run.players[0].roleUpgradesUsed?.[1]).toEqual([176, 178]);
      expect(edited.run.players[0].roleUpgradesUsed?.[2]).toEqual([177]);
    }

    const successful = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(toggleUpgrade(successful, 1, 1, 176).ok).toBe(true);
  });

  it('rejects locked, pending, unknown and roleless upgrades', () => {
    const run = run005();
    expect(toggleUpgrade(run, 1, 2, 177)).toEqual({ ok: false, error: 'UPGRADES_LOCKED' });

    run.scenarioDefeats = { scaredPoliceDefeated: true };
    const pending = toggleUpgrade(run, 1, 2, 177);
    expect(pending).toEqual({ ok: false, error: 'SCENARIO_NOT_EDITABLE' });

    const current = run005({
      playerCount: 1,
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    current.players[0].role = 'BRAWLER';
    current.scenarioDefeats = { scaredPoliceDefeated: true };
    expect(toggleUpgrade(current, 1, 2, 190)).toEqual({ ok: false, error: 'UNKNOWN_CARD' });

    const noRole = run005();
    delete noRole.players[0].role;
    expect(toggleUpgrade(noRole, 1, 1, 176)).toEqual({ ok: false, error: 'NO_ROLE' });
  });

  it('offers only unused cards of the role and picks deterministically at random', () => {
    const run = run005();
    run.players[0].roleUpgradesUsed = { 1: [176] };
    expect(availableUpgradeCards(run, 1, 1).map((card) => card.cardNumber)).toEqual([
      177, 178, 179, 180,
    ]);

    const picked = randomUpgrade(run, 1, 1, () => 0.99);
    expect(picked.ok).toBe(true);
    if (picked.ok) {
      expect(picked.card).toBe(180);
      expect(picked.run.players[0].roleUpgradesUsed?.[1]).toEqual([176, 180]);
    }

    const full = run005();
    full.players[0].roleUpgradesUsed = { 1: [176, 177, 178, 179, 180] };
    expect(randomUpgrade(full, 1, 1)).toEqual({ ok: false, error: 'ALL_UPGRADES_USED' });
  });
});
