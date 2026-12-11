import { describe, expect, it } from 'vitest';

import {
  findScenarioKeyIssue,
  getCampaignScenarioDefinitions,
} from './scenario-definitions';

const KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'];

describe('campaign scenario definition registry', () => {
  it('resolves only the explicitly supported campaigns', () => {
    expect(getCampaignScenarioDefinitions('001')?.map((scenario) => scenario.name)).toEqual([
      'Calavera',
      'Hombre Absorbente',
      'Supervisor',
      'Arnim Zola',
      'Cráneo Rojo',
    ]);
    expect(getCampaignScenarioDefinitions('004')?.map((scenario) => scenario.name)).toEqual([
      'Hombre de Arena',
      'Veneno',
      'Mysterio',
      'Los Seis Siniestros',
      'Duende Veneno',
    ]);
    expect(getCampaignScenarioDefinitions('002')?.map((scenario) => scenario.key)).toEqual(KEYS);
    expect(getCampaignScenarioDefinitions('002')?.map((scenario) => scenario.name)).toEqual([
      'Hermandad de los Badoon',
      'Infiltrados en el museo',
      'Huida del museo',
      'Nébula',
      'Ronan el Acusador',
    ]);
    expect(getCampaignScenarioDefinitions('009')).toBeUndefined();
    expect(getCampaignScenarioDefinitions('unknown')).toBeUndefined();
  });

  it('accepts a complete stored key set in any object order', () => {
    expect(findScenarioKeyIssue('004', [...KEYS].reverse())).toBeUndefined();
  });

  it('reports missing, extra and duplicated keys instead of reinterpreting them', () => {
    expect(findScenarioKeyIssue('004', KEYS.slice(0, 4))).toEqual({
      kind: 'MISSING_SCENARIO',
      key: 'scenario5',
    });
    expect(findScenarioKeyIssue('004', [...KEYS, 'scenario6'])).toEqual({
      kind: 'UNKNOWN_SCENARIO',
      key: 'scenario6',
    });
    expect(findScenarioKeyIssue('004', [...KEYS, 'scenario1'])).toEqual({
      kind: 'DUPLICATE_SCENARIO',
      key: 'scenario1',
    });
  });

  it('does not report key issues for an unsupported campaign', () => {
    expect(findScenarioKeyIssue('009', [])).toBeUndefined();
  });
});
