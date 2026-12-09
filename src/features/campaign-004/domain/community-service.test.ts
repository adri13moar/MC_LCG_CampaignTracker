import { describe, expect, it } from 'vitest';

import { COMMUNITY_SERVICE_CARDS } from '../data/catalogs';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  availableCommunityServiceCards,
  selectCommunityServiceCard,
  selectRandomCommunityServiceCard,
} from './community-service';

function run004(): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: { status: 'CURRENT', communityServiceCard: '1' },
      scenario2: { status: 'PENDING', communityServiceCard: '2' },
      scenario3: { status: 'SUCCESSFUL', communityServiceCard: '3' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('community service cards', () => {
  it('offers the full catalog minus cards stored in other scenarios 1-4', () => {
    expect(availableCommunityServiceCards(run004(), 'scenario1').map((card) => card.setNumber)).toEqual(['1', '4', '5']);
    expect(availableCommunityServiceCards(run004(), 'scenario4').map((card) => card.setNumber)).toEqual(['4', '5']);
  });

  it('selects, replaces and clears a card so it returns to the pool', () => {
    const run = run004();
    run.scenarios.scenario2.status = 'CURRENT';
    const selected = selectCommunityServiceCard(run, 'scenario2', '4');
    expect(selected.ok).toBe(true);
    if (!selected.ok) return;
    expect(selected.run.scenarios.scenario2.communityServiceCard).toBe('4');
    expect(availableCommunityServiceCards(selected.run, 'scenario1').map((card) => card.setNumber)).toEqual(['1', '2', '5']);

    const cleared = selectCommunityServiceCard(selected.run, 'scenario2', undefined);
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.run.scenarios.scenario2).not.toHaveProperty('communityServiceCard');
    expect(run.scenarios.scenario2.communityServiceCard).toBe('2');
  });

  it('rejects unknown, duplicated and non-current selections without changing the run', () => {
    const run = run004();
    expect(selectCommunityServiceCard(run, 'scenario1', 'unknown')).toEqual({ ok: false, error: 'UNKNOWN_COMMUNITY_CARD' });
    expect(selectCommunityServiceCard(run, 'scenario1', '2')).toEqual({ ok: false, error: 'COMMUNITY_CARD_UNAVAILABLE' });
    expect(selectCommunityServiceCard(run, 'scenario2', '4')).toEqual({ ok: false, error: 'SCENARIO_NOT_CURRENT' });
    expect(run.scenarios.scenario1.communityServiceCard).toBe('1');
  });

  it('picks uniformly from currently available cards only when Aleatorio is invoked', () => {
    const run = run004();
    const random = selectRandomCommunityServiceCard(run, 'scenario1', () => 0.999);
    expect(random.ok).toBe(true);
    if (random.ok) expect(random.run.scenarios.scenario1.communityServiceCard).toBe('5');

    const first = selectRandomCommunityServiceCard(run, 'scenario1', () => 0);
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.run.scenarios.scenario1.communityServiceCard).toBe('1');
  });

  it('disables random selection when the catalog or remaining pool is empty', () => {
    expect(selectRandomCommunityServiceCard(run004(), 'scenario1', () => 0, [])).toEqual({
      ok: false,
      error: 'COMMUNITY_CATALOG_UNAVAILABLE',
    });
    const exhausted = run004();
    delete exhausted.scenarios.scenario1.communityServiceCard;
    exhausted.scenarios.scenario2.communityServiceCard = '1';
    exhausted.scenarios.scenario3.communityServiceCard = '2';
    exhausted.scenarios.scenario4.communityServiceCard = '3';
    expect(availableCommunityServiceCards(exhausted, 'scenario1', COMMUNITY_SERVICE_CARDS.slice(0, 3))).toEqual([]);
    expect(selectRandomCommunityServiceCard(exhausted, 'scenario1', () => 0, COMMUNITY_SERVICE_CARDS.slice(0, 3))).toEqual({
      ok: false,
      error: 'COMMUNITY_CATALOG_UNAVAILABLE',
    });
  });
});
