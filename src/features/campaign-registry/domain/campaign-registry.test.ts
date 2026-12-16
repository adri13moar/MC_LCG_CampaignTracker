import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { ACTIVE_CAMPAIGN_IDS, isActiveCampaignId } from './campaign-ids';
import { findScenarioKeyIssue, getCampaignScenarioDefinitions } from './campaign-scenarios';
import { campaignScenarioPolicy } from './campaign-policies';
import { isValidCampaignRunFields } from './campaign-validators';
import { initializeCampaignRun } from './campaign-initializers';

const EXPECTED_ACTIVE_CAMPAIGN_IDS = [
  '001',
  '002',
  '003',
  '004',
  '005',
  '006',
  '007',
  '008',
  '010',
] as const;

const KEYS_004 = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'];

describe('campaign registry campaign ids', () => {
  it('lists every active campaign id explicitly', () => {
    expect(ACTIVE_CAMPAIGN_IDS).toEqual(EXPECTED_ACTIVE_CAMPAIGN_IDS);
  });

  it('recognizes active campaign ids and rejects inactive or unknown ids', () => {
    for (const id of EXPECTED_ACTIVE_CAMPAIGN_IDS) {
      expect(isActiveCampaignId(id)).toBe(true);
    }
    expect(isActiveCampaignId('009')).toBe(false);
    expect(isActiveCampaignId('unknown')).toBe(false);
  });
});

describe('campaign registry scenario definitions', () => {
  it.each(EXPECTED_ACTIVE_CAMPAIGN_IDS)(
    'resolves a non-empty unique scenario definition list for campaign %s',
    (campaignId) => {
      const definitions = getCampaignScenarioDefinitions(campaignId);
      expect(Array.isArray(definitions)).toBe(true);
      expect(definitions?.length ?? 0).toBeGreaterThan(0);
      const keys = (definitions ?? []).map((scenario) => scenario.key);
      expect(new Set(keys).size).toBe(keys.length);
    },
  );

  it('returns undefined for inactive or unknown campaign ids', () => {
    expect(getCampaignScenarioDefinitions('009')).toBeUndefined();
    expect(getCampaignScenarioDefinitions('unknown')).toBeUndefined();
  });

  it('reports missing, extra and duplicated keys for campaign 004', () => {
    expect(findScenarioKeyIssue('004', KEYS_004.slice(0, 4))).toEqual({
      kind: 'MISSING_SCENARIO',
      key: 'scenario5',
    });
    expect(findScenarioKeyIssue('004', [...KEYS_004, 'scenario6'])).toEqual({
      kind: 'UNKNOWN_SCENARIO',
      key: 'scenario6',
    });
    expect(findScenarioKeyIssue('004', [...KEYS_004, 'scenario1'])).toEqual({
      kind: 'DUPLICATE_SCENARIO',
      key: 'scenario1',
    });
  });

  it('accepts a complete reversed key list and ignores unsupported campaigns', () => {
    expect(findScenarioKeyIssue('004', [...KEYS_004].reverse())).toBeUndefined();
    expect(findScenarioKeyIssue('009', [])).toBeUndefined();
  });
});

describe('campaign registry scenario policies', () => {
  it.each(EXPECTED_ACTIVE_CAMPAIGN_IDS)(
    'exposes boolean policy fields for campaign %s',
    (campaignId) => {
      const policy = campaignScenarioPolicy(campaignId);
      expect(policy).toBeDefined();
      expect(typeof policy?.allowNormalFinalDefeat).toBe('boolean');
      expect(typeof policy?.allowsRetry).toBe('boolean');
      expect(typeof policy?.losesOnExpertFinalDefeat).toBe('boolean');
    },
  );

  it('returns undefined for inactive or unknown campaign ids', () => {
    expect(campaignScenarioPolicy('009')).toBeUndefined();
    expect(campaignScenarioPolicy('unknown')).toBeUndefined();
  });

  it('declares each active campaign policy explicitly', () => {
    const strict = {
      allowNormalFinalDefeat: false,
      allowsRetry: false,
      losesOnExpertFinalDefeat: true,
    };
    const permissive = {
      allowNormalFinalDefeat: true,
      allowsRetry: true,
      losesOnExpertFinalDefeat: true,
    };
    const retryable = {
      allowNormalFinalDefeat: true,
      allowsRetry: true,
      losesOnExpertFinalDefeat: false,
    };
    const noRetry = {
      allowNormalFinalDefeat: true,
      allowsRetry: false,
      losesOnExpertFinalDefeat: true,
    };

    expect(campaignScenarioPolicy('001')).toEqual(strict);
    expect(campaignScenarioPolicy('005')).toEqual(strict);
    expect(campaignScenarioPolicy('006')).toEqual(strict);
    expect(campaignScenarioPolicy('010')).toEqual(strict);
    expect(campaignScenarioPolicy('002')).toEqual(permissive);
    expect(campaignScenarioPolicy('004')).toEqual(permissive);
    expect(campaignScenarioPolicy('008')).toEqual(permissive);
    expect(campaignScenarioPolicy('003')).toEqual(retryable);
    expect(campaignScenarioPolicy('007')).toEqual(noRetry);
  });
});

describe('campaign registry run field validation dispatch', () => {
  const value = {
    campaignId: '002',
    playerCount: 1,
    players: [{ playerNumber: 1, obligations: ['INVALID_OBLIGATION'] }],
    scenarios: {},
  };

  it('dispatches campaign-specific validation by campaign id', () => {
    expect(isValidCampaignRunFields('002', value, 1)).toBe(true);
    expect(isValidCampaignRunFields('001', value, 1)).toBe(false);
  });

  it('skips campaign-specific validation for unknown campaign ids', () => {
    expect(isValidCampaignRunFields('999', value, 1)).toBe(true);
  });
});

describe('campaign registry run initialization dispatch', () => {
  it.each(EXPECTED_ACTIVE_CAMPAIGN_IDS)(
    'initializes runs for campaign %s without throwing',
    (campaignId) => {
      const run = makeValidRun({ campaignId });
      const initialized = initializeCampaignRun(campaignId, run, { random: () => 0.5 });
      expect(initialized.campaignId).toBe(campaignId);
    },
  );

  it('initializes campaign 008 hidden mole state', () => {
    const initialized = initializeCampaignRun('008', makeValidRun({ campaignId: '008' }), {
      random: () => 0,
    });
    expect(initialized.moleRevealed).toBe(false);
    expect(initialized.moleTruth).toBeDefined();
  });

  it('passes the villain mode to campaign 010 initialization', () => {
    const initialized = initializeCampaignRun('010', makeValidRun({ campaignId: '010' }), {
      random: () => 0,
      campaignOptions: { villainMode: 'RANDOM' },
    });
    expect(initialized.villainMode).toBe('RANDOM');
  });

  it('throws for an unknown campaign id', () => {
    expect(() => initializeCampaignRun('999', makeValidRun(), { random: () => 0 })).toThrow();
  });
});
