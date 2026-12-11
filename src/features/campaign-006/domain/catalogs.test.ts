import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_006_SCENARIOS,
  MARAUDERS,
  PLAYER_SIDE_SCHEMES,
  nextCampaign006ScenarioKey,
} from './catalogs';
import { readPlayerSideSchemes, readHopeDamage, readSavedMorlocks } from './run-fields';

describe('campaign 006 catalogs', () => {
  it('transcribes the five scenarios', () => {
    expect(CAMPAIGN_006_SCENARIOS.map((scenario) => scenario.name)).toEqual([
      'Asedio Morlock',
      'A la Fuga',
      'Juggernaut',
      'Mister Siniestro',
      'Dyscordia',
    ]);
    expect(nextCampaign006ScenarioKey('scenario4')).toBe('scenario5');
    expect(nextCampaign006ScenarioKey('scenario5')).toBeUndefined();
  });

  it('transcribes the seven Marauders', () => {
    expect(MARAUDERS.map((entry) => [entry.marauder, entry.spanishName])).toEqual([
      ['ARCLIGHT', 'Arco Voltaico'],
      ['BLOCKBUSTER', 'Demoledor'],
      ['CHIMERA', 'Quimera'],
      ['GREY_CROW', 'Cuervo Gris'],
      ['HARPOON', 'Arpón'],
      ['RIPTIDE', 'Marea'],
      ['VERTIGO', 'Vértigo'],
    ]);
  });

  it('transcribes the six side schemes with their labels', () => {
    expect(PLAYER_SIDE_SCHEMES).toHaveLength(6);
    expect(PLAYER_SIDE_SCHEMES[0]).toEqual({
      schemeKey: 'GATHER_THE_TEAM',
      schemeName: 'Reunir al equipo',
      encounterCard: 'Malicia',
      environment: 'Equipo reunido',
    });
    expect(PLAYER_SIDE_SCHEMES[5].schemeName).toBe('Preparar las defensas');
  });

  it('reads defaults and the fixed six-row side-scheme table', () => {
    const run = {} as import('./run-fields').Campaign006RunFields;
    expect(readSavedMorlocks(run)).toBeNull();
    expect(readHopeDamage(run, 3)).toBe(0);
    expect(readHopeDamage(run, 4)).toBe(0);
    expect(readPlayerSideSchemes(run)).toHaveLength(6);
    expect(readPlayerSideSchemes(run)[0]).toEqual({
      schemeKey: 'GATHER_THE_TEAM',
      chosenScenario: null,
      isAchieved: false,
      isLocked: false,
    });
  });
});
