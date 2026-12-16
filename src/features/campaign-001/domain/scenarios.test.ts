import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_001_SCENARIOS,
  CAMPAIGN_001_SCENARIO_KEYS,
  campaign001ScenarioName,
  isCampaign001ScenarioKey,
  nextCampaign001ScenarioKey,
} from './scenarios';

describe('campaign 001 scenario definitions', () => {
  it('matches the five keys, source order and labels', () => {
    expect(CAMPAIGN_001_SCENARIO_KEYS).toEqual([
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ]);
    expect(CAMPAIGN_001_SCENARIOS).toEqual([
      { key: 'scenario1', name: 'Calavera' },
      { key: 'scenario2', name: 'Hombre Absorbente' },
      { key: 'scenario3', name: 'Supervisor' },
      { key: 'scenario4', name: 'Arnim Zola' },
      { key: 'scenario5', name: 'Cráneo Rojo' },
    ]);
  });

  it('recognizes keys and walks the order', () => {
    expect(isCampaign001ScenarioKey('scenario5')).toBe(true);
    expect(isCampaign001ScenarioKey('scenario6')).toBe(false);
    expect(nextCampaign001ScenarioKey('scenario5')).toBeUndefined();
  });

  it('looks up scenario names', () => {
    expect(campaign001ScenarioName('scenario1')).toBe('Calavera');
  });
});
