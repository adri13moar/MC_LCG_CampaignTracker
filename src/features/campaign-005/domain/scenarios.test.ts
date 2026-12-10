import { describe, expect, it } from 'vitest';

import { getCampaignScenarioDefinitions } from '../../campaign-run-detail/domain/scenario-definitions';
import {
  CAMPAIGN_005_SCENARIOS,
  CAMPAIGN_005_SCENARIO_KEYS,
  campaign005ScenarioName,
  isCampaign005ScenarioKey,
  nextCampaign005ScenarioKey,
} from './scenarios';

describe('campaign 005 scenario definitions', () => {
  it('matches the five keys, source order and labels', () => {
    expect(CAMPAIGN_005_SCENARIO_KEYS).toEqual([
      'scenario1',
      'scenario2',
      'scenario3',
      'scenario4',
      'scenario5',
    ]);
    expect(CAMPAIGN_005_SCENARIOS).toEqual([
      { key: 'scenario1', name: 'Dientes de Sable' },
      { key: 'scenario2', name: 'Proyecto Despertar' },
      { key: 'scenario3', name: 'Molde Maestro' },
      { key: 'scenario4', name: 'Ataque a la Mansión' },
      { key: 'scenario5', name: 'Magneto' },
    ]);
  });

  it('recognizes keys and walks the order', () => {
    expect(isCampaign005ScenarioKey('scenario1')).toBe(true);
    expect(isCampaign005ScenarioKey('scenario6')).toBe(false);
    expect(nextCampaign005ScenarioKey('scenario1')).toBe('scenario2');
    expect(nextCampaign005ScenarioKey('scenario4')).toBe('scenario5');
    expect(nextCampaign005ScenarioKey('scenario5')).toBeUndefined();
  });

  it('looks up names and resolves the shared registry', () => {
    expect(campaign005ScenarioName('scenario5')).toBe('Magneto');
    expect(campaign005ScenarioName('unknown')).toBeUndefined();
    expect(getCampaignScenarioDefinitions('005')).toEqual(CAMPAIGN_005_SCENARIOS);
  });
});
