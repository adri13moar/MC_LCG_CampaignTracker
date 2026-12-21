import { describe, expect, it, vi } from 'vitest';

import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import {
  makeValidExpertPlayer,
  makeValidNormalPlayer,
  makeValidRun,
} from '../../run-lifecycle/domain/test-fixtures';
import { ACTIVE_CAMPAIGN_IDS } from '../../campaign-registry/domain/campaign-ids';
import type { ExpertHealDeps } from '../domain/expert-heal';
import { getCampaignExpertHealPolicy } from './campaign-expert-heal-registry';

const HEROE_ID = 'SMPP';
const PRINTED_HP = 10;

function eligibleRun(campaignId: string): CampaignRun {
  return makeValidRun({
    runId: `${campaignId}-CONTRACT-001`,
    campaignId,
    status: 'IN_PROGRESS',
    playerCount: 1,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [
      {
        playerNumber: 1,
        ...makeValidExpertPlayer({ currentHp: 5 }),
      },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function fullHpRun(campaignId: string): CampaignRun {
  return makeValidRun({
    runId: `${campaignId}-CONTRACT-FULL`,
    campaignId,
    status: 'IN_PROGRESS',
    playerCount: 1,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [
      {
        playerNumber: 1,
        ...makeValidExpertPlayer({ currentHp: PRINTED_HP }),
      },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function normalRun(campaignId: string): CampaignRun {
  return makeValidRun({
    runId: `${campaignId}-CONTRACT-NORMAL`,
    campaignId,
    status: 'IN_PROGRESS',
    playerCount: 1,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [
      {
        playerNumber: 1,
        ...makeValidNormalPlayer(),
      },
    ],
    scenarios: {
      scenario1: { status: 'SUCCESSFUL', earnedUnits: 3 },
      scenario2: { status: 'CURRENT' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

function makeDeps() {
  const random = vi.fn<() => number>(() => 0);
  const heroLookup = vi.fn<ExpertHealDeps['heroLookup']>(() => ({
    heroePrintedHp: PRINTED_HP,
  }));
  return { deps: { random, heroLookup }, random, heroLookup };
}

const SUCCESS_INPUT = { rec: '3', boardMember: 'medicalDirector' };

describe('cross-campaign Expert heal policy contract', () => {
  it('registers exactly the active campaign policies', () => {
    for (const campaignId of ACTIVE_CAMPAIGN_IDS) {
      expect(getCampaignExpertHealPolicy(campaignId), campaignId).toBeDefined();
    }
    for (const campaignId of ['009', '101', '102', '999', 'unknown', '']) {
      expect(getCampaignExpertHealPolicy(campaignId), campaignId).toBeUndefined();
    }
  });

  it.each(ACTIVE_CAMPAIGN_IDS)(
    'campaign %s exposes the uniform success, refusal and non-mutation contract',
    (campaignId) => {
      const policy = getCampaignExpertHealPolicy(campaignId);
      if (policy === undefined) throw new Error(`Missing policy for ${campaignId}`);

      const run = eligibleRun(campaignId);
      const before = structuredClone(run);
      const { deps, heroLookup } = makeDeps();

      expect(policy.canHeal(run, 1, deps)).toBe(true);
      expect(policy.explanation(run, 1, deps).trim()).not.toBe('');

      const success = policy.heal(run, 1, deps, SUCCESS_INPUT);
      expect(Object.keys(success).sort()).toEqual(['ok', 'resultText', 'run']);
      if (!success.ok) throw new Error(`Expected ${campaignId} heal to succeed`);
      expect(success.resultText.trim()).not.toBe('');
      expect(success.run).not.toBe(run);
      expect(success.run.players[0]?.currentHp ?? 0).toBeGreaterThan(5);
      expect(run).toEqual(before);
      expect(heroLookup).toHaveBeenCalledWith(HEROE_ID);

      for (const refusalRun of [normalRun(campaignId), fullHpRun(campaignId)]) {
        const { deps: refusalDeps, random: refusalRandom } = makeDeps();
        const snapshot = structuredClone(refusalRun);
        expect(policy.canHeal(refusalRun, 1, refusalDeps)).toBe(false);
        const refusal = policy.heal(refusalRun, 1, refusalDeps, SUCCESS_INPUT);
        expect(Object.keys(refusal).sort()).toEqual(['message', 'ok']);
        expect(refusal.ok).toBe(false);
        if (!refusal.ok) {
          expect(refusal.message.trim()).not.toBe('');
        }
        expect(refusalRandom).not.toHaveBeenCalled();
        expect(refusalRun).toEqual(snapshot);
      }
    },
  );
});
