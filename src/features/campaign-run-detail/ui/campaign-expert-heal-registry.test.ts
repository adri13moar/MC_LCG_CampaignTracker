import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ExpertHealPolicy } from '../domain/expert-heal';
import { ACTIVE_CAMPAIGN_IDS } from '../../campaign-registry/domain/campaign-ids';
import {
  CAMPAIGN_EXPERT_HEAL_POLICIES,
  getCampaignExpertHealPolicy,
  resolveExpertHealPolicy,
} from './campaign-expert-heal-registry';
import type { ExpertHealPolicyMap } from './campaign-expert-heal-registry';

function makePolicy(label: string): ExpertHealPolicy {
  return {
    canHeal: () => true,
    explanation: () => `Explicación sintética de campaña ${label}.`,
    heal: (run) => ({
      ok: true,
      run,
      resultText: `Resultado sintético de campaña ${label}.`,
    }),
  };
}

const POLICY_A = makePolicy('A');
const POLICY_B = makePolicy('B');

const PARTIAL_POLICIES: ExpertHealPolicyMap = {
  '001': POLICY_A,
  '002': POLICY_B,
};

const UNKNOWN_OR_INACTIVE_IDS = ['999', '009', '101', '102', 'unknown', ''] as const;

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('shared Expert heal policy registry lookup', () => {
  it('resolves the policy mapped to each active campaign identifier', () => {
    expect(resolveExpertHealPolicy(PARTIAL_POLICIES, '001')).toBe(POLICY_A);
    expect(resolveExpertHealPolicy(PARTIAL_POLICIES, '002')).toBe(POLICY_B);
  });

  it.each(UNKNOWN_OR_INACTIVE_IDS)(
    'returns undefined without falling back to campaign 001 for %j',
    (campaignId) => {
      expect(resolveExpertHealPolicy(PARTIAL_POLICIES, campaignId)).toBeUndefined();
      expect(resolveExpertHealPolicy(PARTIAL_POLICIES, campaignId)).not.toBe(POLICY_A);
      expect(resolveExpertHealPolicy(PARTIAL_POLICIES, campaignId)).not.toBe(POLICY_B);
      expect(resolveExpertHealPolicy({ '001': POLICY_A }, campaignId)).toBeUndefined();
    },
  );

  it('returns undefined for an active campaign missing from a partial map', () => {
    expect(resolveExpertHealPolicy(PARTIAL_POLICIES, '010')).toBeUndefined();
    expect(resolveExpertHealPolicy(PARTIAL_POLICIES, '010')).not.toBe(POLICY_A);
    expect(resolveExpertHealPolicy(PARTIAL_POLICIES, '010')).not.toBe(POLICY_B);
  });

  it('ignores policies stored under unknown or inactive keys even when present', () => {
    const polluted = {
      '001': POLICY_A,
      '999': POLICY_B,
      '009': POLICY_B,
      '101': POLICY_B,
      '102': POLICY_B,
      unknown: POLICY_B,
      '': POLICY_B,
    } as unknown as ExpertHealPolicyMap;

    for (const campaignId of UNKNOWN_OR_INACTIVE_IDS) {
      expect(resolveExpertHealPolicy(polluted, campaignId)).toBeUndefined();
    }
    expect(resolveExpertHealPolicy(polluted, '001')).toBe(POLICY_A);
  });
});

describe('shared Expert heal policy registry defaults', () => {
  it.each(UNKNOWN_OR_INACTIVE_IDS)(
    'has no policy for unknown or inactive campaign %j',
    (campaignId) => {
      expect(getCampaignExpertHealPolicy(campaignId)).toBeUndefined();
      expect(resolveExpertHealPolicy(CAMPAIGN_EXPERT_HEAL_POLICIES, campaignId)).toBeUndefined();
    },
  );

  it.each(['004', '005', '006', '007', '008', '010'])(
    'returns the registered campaign %s policy',
    (campaignId) => {
      expect(getCampaignExpertHealPolicy(campaignId)).toBeDefined();
    },
  );

  it('covers every active campaign identifier without fallback', () => {
    for (const campaignId of ACTIVE_CAMPAIGN_IDS) {
      expect(getCampaignExpertHealPolicy(campaignId)).toBeDefined();
    }
    expect(getCampaignExpertHealPolicy('009')).toBeUndefined();
    expect(getCampaignExpertHealPolicy('999')).toBeUndefined();
  });
});
