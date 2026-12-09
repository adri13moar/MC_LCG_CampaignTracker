import { describe, expect, it } from 'vitest';

import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  confirmShieldTechCard,
  dealShieldTechOffers,
  shieldTechPool,
} from './shield-tech';

function run004(playerCount = 4): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    playerCount,
    players: Array.from({ length: playerCount }, (_, index) => ({
      playerNumber: index + 1,
      ...makeValidNormalPlayer(),
    })),
  });
}

describe('S.H.I.E.L.D. Tech pool and deals', () => {
  it('excludes other players cards but includes the active players own card', () => {
    const run = run004(2);
    run.players[0].shieldTech = { cardId: '1', isUpgraded: false };
    run.players[1].shieldTech = { cardId: '2', isUpgraded: false };
    expect(shieldTechPool(run, 1).map((card) => card.setNumber)).toEqual(['1', '3', '4', '5', '6', '7', '8']);
    expect(shieldTechPool(run, 2).map((card) => card.setNumber)).toEqual(['2', '3', '4', '5', '6', '7', '8']);
  });

  it('deals exactly three distinct deterministic offers and rejects an insufficient catalog', () => {
    const run = run004();
    const offers = dealShieldTechOffers(run, 1, () => 0);
    expect(offers.map((card) => card.setNumber)).toEqual(['1', '2', '3']);
    expect(new Set(offers.map((card) => card.setNumber)).size).toBe(3);
    expect(dealShieldTechOffers(run, 1, () => 0, [])).toEqual([]);
  });

  it('keeps later offers free of every previously confirmed card', () => {
    const run = run004(4);
    const first = confirmShieldTechCard(run, 1, '1', 1);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(dealShieldTechOffers(first.run, 2, () => 0).map((card) => card.setNumber)).toEqual(['2', '3', '4']);
    const second = confirmShieldTechCard(first.run, 2, '2', 1);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(dealShieldTechOffers(second.run, 3, () => 0).map((card) => card.setNumber)).toEqual(['3', '4', '5']);
  });
});

describe('S.H.I.E.L.D. Tech confirmation', () => {
  it('stores only the chosen card and computes isUpgraded at confirmation', () => {
    const run = run004(1);
    const basic = confirmShieldTechCard(run, 1, '1', 12);
    expect(basic.ok).toBe(true);
    if (basic.ok) {
      expect(basic.run.players[0].shieldTech).toEqual({ cardId: '1', isUpgraded: false });
      expect(basic.run).not.toHaveProperty('shieldDraft');
    }
    const upgraded = confirmShieldTechCard(run, 1, '2', 13);
    expect(upgraded.ok).toBe(true);
    if (upgraded.ok) expect(upgraded.run.players[0].shieldTech).toEqual({ cardId: '2', isUpgraded: true });
  });

  it('clears a choice, allows changing it and rejects cards owned by another player', () => {
    const run = run004(2);
    run.players[0].shieldTech = { cardId: '1', isUpgraded: false };
    run.players[1].shieldTech = { cardId: '2', isUpgraded: false };
    expect(confirmShieldTechCard(run, 1, '2', 1)).toEqual({ ok: false, error: 'SHIELD_CARD_UNAVAILABLE' });
    expect(confirmShieldTechCard(run, 1, '1', 1).ok).toBe(true);

    const cleared = confirmShieldTechCard(run, 1, null, 1);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) {
      expect(cleared.run.players[0]).not.toHaveProperty('shieldTech');
      expect(shieldTechPool(cleared.run, 1).some((card) => card.setNumber === '1')).toBe(true);
      expect(cleared.run.players[1].shieldTech).toEqual({ cardId: '2', isUpgraded: false });
    }
  });

  it('rejects deals below level 1, in terminal runs and for unknown players or cards', () => {
    const run = run004(1);
    expect(confirmShieldTechCard(run, 1, '1', 0)).toEqual({ ok: false, error: 'SHIELD_TECH_LOCKED' });
    expect(confirmShieldTechCard({ ...run, status: 'LOST' }, 1, '1', 1)).toEqual({ ok: false, error: 'RUN_NOT_IN_PROGRESS' });
    expect(confirmShieldTechCard(run, 9, '1', 1)).toEqual({ ok: false, error: 'UNKNOWN_PLAYER' });
    expect(confirmShieldTechCard(run, 1, 'unknown', 1)).toEqual({ ok: false, error: 'SHIELD_CARD_UNAVAILABLE' });
  });
});
