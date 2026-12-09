import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_004_SCENARIOS,
  CAMPAIGN_004_SCENARIO_KEYS,
  campaign004ScenarioName,
  isCampaign004ScenarioKey,
  nextCampaign004ScenarioKey,
} from './scenarios';

describe('campaign 004 scenario definitions', () => {
  it('matches the five keys, source order and labels in campaignData.json', () => {
    expect(CAMPAIGN_004_SCENARIO_KEYS).toEqual([
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ]);
    expect(CAMPAIGN_004_SCENARIOS).toEqual([
      { key: 'scenario1', name: 'Hombre de Arena' },
      { key: 'scenario2', name: 'Veneno' },
      { key: 'scenario3', name: 'Mysterio' },
      { key: 'scenario4', name: 'Los Seis Siniestros' },
      { key: 'scenario5', name: 'Duende Veneno' },
    ]);
  });

  it('provides key, label and next-scenario lookups without accepting unknown keys', () => {
    expect(isCampaign004ScenarioKey('scenario5')).toBe(true);
    expect(isCampaign004ScenarioKey('scenario6')).toBe(false);
    expect(campaign004ScenarioName('scenario4')).toBe('Los Seis Siniestros');
    expect(campaign004ScenarioName('unknown')).toBeUndefined();
    expect(nextCampaign004ScenarioKey('scenario1')).toBe('scenario2');
    expect(nextCampaign004ScenarioKey('scenario5')).toBeUndefined();
  });
});
