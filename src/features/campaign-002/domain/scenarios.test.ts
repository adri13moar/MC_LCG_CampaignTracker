import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_002_SCENARIOS,
  CAMPAIGN_002_SCENARIO_KEYS,
  campaign002ScenarioName,
  isCampaign002ScenarioKey,
  nextCampaign002ScenarioKey,
} from './scenarios';

describe('campaign 002 scenario definitions', () => {
  it('matches the five keys, source order and labels in the campaign source', () => {
    expect(CAMPAIGN_002_SCENARIO_KEYS).toEqual([
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ]);
    expect(CAMPAIGN_002_SCENARIOS).toEqual([
      { key: 'scenario1', name: 'Hermandad de los Badoon' },
      { key: 'scenario2', name: 'Infiltrados en el museo' },
      { key: 'scenario3', name: 'Huida del museo' },
      { key: 'scenario4', name: 'Nébula' },
      { key: 'scenario5', name: 'Ronan el Acusador' },
    ]);
  });

  it('provides key, label and next-scenario lookups without accepting unknown keys', () => {
    expect(isCampaign002ScenarioKey('scenario1')).toBe(true);
    expect(isCampaign002ScenarioKey('scenario5')).toBe(true);
    expect(isCampaign002ScenarioKey('scenario6')).toBe(false);
    expect(isCampaign002ScenarioKey('unknown')).toBe(false);
    expect(campaign002ScenarioName('scenario4')).toBe('Nébula');
    expect(campaign002ScenarioName('scenario5')).toBe('Ronan el Acusador');
    expect(campaign002ScenarioName('unknown')).toBeUndefined();
    expect(nextCampaign002ScenarioKey('scenario1')).toBe('scenario2');
    expect(nextCampaign002ScenarioKey('scenario4')).toBe('scenario5');
    expect(nextCampaign002ScenarioKey('scenario5')).toBeUndefined();
    expect(nextCampaign002ScenarioKey('unknown')).toBeUndefined();
  });
});
