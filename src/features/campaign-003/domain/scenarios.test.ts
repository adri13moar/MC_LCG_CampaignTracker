import { describe, expect, it } from 'vitest';

import { getCampaignScenarioDefinitions } from '../../campaign-run-detail/domain/scenario-definitions';
import {
  CAMPAIGN_003_SCENARIOS,
  CAMPAIGN_003_SCENARIO_KEYS,
  campaign003ScenarioName,
  isCampaign003ScenarioKey,
  nextCampaign003ScenarioKey,
} from './scenarios';

describe('campaign 003 scenario definitions', () => {
  it('matches the five keys, source order and labels in the campaign source', () => {
    expect(CAMPAIGN_003_SCENARIO_KEYS).toEqual([
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ]);
    expect(CAMPAIGN_003_SCENARIOS).toEqual([
      { key: 'scenario1', name: 'Fauces Negras' },
      { key: 'scenario2', name: 'Defender la Torre' },
      { key: 'scenario3', name: 'Thanos' },
      { key: 'scenario4', name: 'Hela' },
      { key: 'scenario5', name: 'Loki' },
    ]);
  });

  it('recognizes only the five campaign keys', () => {
    for (const key of CAMPAIGN_003_SCENARIO_KEYS) {
      expect(isCampaign003ScenarioKey(key)).toBe(true);
    }
    expect(isCampaign003ScenarioKey('scenario6')).toBe(false);
    expect(isCampaign003ScenarioKey('unknown')).toBe(false);
  });

  it('walks the scenario order and stops after the last one', () => {
    expect(nextCampaign003ScenarioKey('scenario1')).toBe('scenario2');
    expect(nextCampaign003ScenarioKey('scenario4')).toBe('scenario5');
    expect(nextCampaign003ScenarioKey('scenario5')).toBeUndefined();
    expect(nextCampaign003ScenarioKey('unknown')).toBeUndefined();
  });

  it('looks up scenario names', () => {
    expect(campaign003ScenarioName('scenario1')).toBe('Fauces Negras');
    expect(campaign003ScenarioName('scenario5')).toBe('Loki');
    expect(campaign003ScenarioName('unknown')).toBeUndefined();
  });

  it('is resolved through the shared campaign registry', () => {
    expect(getCampaignScenarioDefinitions('003')).toEqual(CAMPAIGN_003_SCENARIOS);
  });
});
