import { describe, expect, it } from 'vitest';

import { getHeroByHeroeId } from '../../campaign-run-detail/data/hero-catalog';
import type { CampaignRun, PlayerData, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { validatePresentation } from '../../scenario-run-flow/domain/presentation-validation';
import type {
  BindingKind,
  BindingMutationResult,
  PresentationLayer,
  RulebookInstructionsSource,
  ScenarioPresentation,
  ScenarioRunBindingAdapter,
  ScenarioRunBindingHandler,
} from '../../scenario-run-flow/domain/presentation-types';
import {
  BASIC_UPGRADES,
  EXPERIMENTAL_WEAPONS,
  RESCUED_ALLIES,
  TECH_UPGRADES,
  getCatalogOption,
} from '../data/catalogs';
import { CAMPAIGN_001_SCENARIO_RUN_PRESENTATION } from '../data/scenario-run-presentation';
import { readScenarioData } from '../domain/scenario-data';
import { signatureAllyRemovalOptions } from '../domain/signature-ally';
import { createCampaign001ScenarioRunAdapter } from './scenario-run-adapter';

const adapter: ScenarioRunBindingAdapter = createCampaign001ScenarioRunAdapter();

function handlerFor<K extends ScenarioRunBindingHandler['kind']>(
  id: string,
  kind: K,
): Extract<ScenarioRunBindingHandler, { readonly kind: K }> {
  const handler = adapter.bindings[id] as ScenarioRunBindingHandler | undefined;
  if (handler === undefined || handler.kind !== kind) {
    throw new Error(`Expected a "${kind}" handler for binding "${id}".`);
  }
  return handler as Extract<ScenarioRunBindingHandler, { readonly kind: K }>;
}

function counterHandler(id: string) {
  return handlerFor(id, 'counter');
}

function checkboxHandler(id: string) {
  return handlerFor(id, 'checkbox');
}

function playerPickerHandler(id: string) {
  return handlerFor(id, 'playerPicker');
}

function playerChoiceHandler(id: string) {
  return handlerFor(id, 'playerChoice');
}

function perPlayerTotalHandler(id: string) {
  return handlerFor(id, 'perPlayerTotal');
}

function derivedValueHandler(id: string) {
  return handlerFor(id, 'derivedValue');
}

function recordedHandler(id: string) {
  return handlerFor(id, 'recorded');
}

function expectOk(result: BindingMutationResult): CampaignRun {
  if (!result.ok) {
    throw new Error(`Expected a successful mutation, received reason "${result.reason}".`);
  }
  return result.run;
}

function expectFailure(result: BindingMutationResult, reason: string): void {
  expect(result).toEqual({ ok: false, reason });
}

function requiredOption<T extends { readonly id: string }>(options: readonly T[], id: string): T {
  const option = options.find((candidate) => candidate.id === id);
  if (option === undefined) {
    throw new Error(`Expected option "${id}" to be listed.`);
  }
  return option;
}

type PlayerOverrides = Partial<Omit<PlayerData, 'playerNumber'>>;

interface RunFixtureOptions {
  readonly difficulty?: 'NORMAL' | 'EXPERT';
  readonly playerCount?: number;
  readonly players?: readonly PlayerOverrides[];
  readonly scenarios?: Readonly<Record<string, ScenarioEntry>>;
}

function scenariosWith(overrides: Record<string, ScenarioEntry> = {}): Record<string, ScenarioEntry> {
  return {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'CURRENT' },
    scenario3: { status: 'CURRENT' },
    scenario4: { status: 'CURRENT' },
    scenario5: { status: 'PENDING' },
    ...overrides,
  };
}

function buildRun(options: RunFixtureOptions = {}): CampaignRun {
  const difficulty = options.difficulty ?? 'NORMAL';
  const playersInput = options.players ?? [];
  const playerCount = options.playerCount ?? (playersInput.length > 0 ? playersInput.length : 2);
  const players: PlayerData[] = Array.from({ length: playerCount }, (_, index) => {
    const playerNumber = index + 1;
    const overrides: PlayerOverrides = {
      playerName: `Player ${playerNumber}`,
      heroeName: `Hero ${playerNumber}`,
      ...(playersInput[index] ?? {}),
    };
    const base =
      difficulty === 'EXPERT' ? makeValidExpertPlayer(overrides) : makeValidNormalPlayer(overrides);
    return { playerNumber, ...base };
  });

  return makeValidRun({
    playerCount,
    campaignDifficulty: difficulty,
    scenarioDifficulty: difficulty,
    players,
    scenarios: options.scenarios ?? scenariosWith(),
  });
}

describe('campaign 001 scenario run adapter surface', () => {
  it('reports elections only for scenarios 1 and 2', () => {
    expect(adapter.hasElections('scenario1')).toBe(true);
    expect(adapter.hasElections('scenario2')).toBe(true);
    expect(adapter.hasElections('scenario3')).toBe(false);
    expect(adapter.hasElections('scenario4')).toBe(false);
    expect(adapter.hasElections('scenario5')).toBe(false);
    expect(adapter.hasElections('scenario6')).toBe(false);
  });

  it('registers exactly the authored handlers with their kinds and no other ids', () => {
    const expected: Readonly<Record<string, BindingKind>> = {
      'delay-counters': 'counter',
      'experimental-weapons': 'checkbox',
      'hydra-prison': 'checkbox',
      'hero-mode': 'checkbox',
      'engaged-players': 'checkbox',
      'rescued-allies': 'playerPicker',
      'removed-allies': 'playerPicker',
      'tech-upgrade': 'playerChoice',
      'basic-upgrade': 'playerChoice',
      'delay-counters-per-player': 'perPlayerTotal',
      'delay-counters-derived': 'derivedValue',
      'engaged-players-summary': 'recorded',
      'campaign-victory-summary': 'recorded',
    };

    expect(Object.keys(adapter.bindings).sort()).toEqual(Object.keys(expected).sort());
    for (const [id, kind] of Object.entries(expected)) {
      expect(adapter.bindings[id]?.kind, `binding "${id}"`).toBe(kind);
    }
    expect(adapter.bindings['nope']).toBeUndefined();
  });

  it('covers every binding referenced by the campaign 001 presentation with a matching kind', () => {
    const mismatches: string[] = [];
    const check = (kind: BindingKind, id: string): void => {
      const handler = adapter.bindings[id];
      if (handler === undefined || handler.kind !== kind) {
        mismatches.push(`binding "${id}" expected kind "${kind}"`);
      }
    };

    for (const scenario of Object.values(CAMPAIGN_001_SCENARIO_RUN_PRESENTATION.instructions)) {
      for (const entry of [...scenario.setup, ...scenario.victory]) {
        if (entry.binding !== undefined) {
          check(entry.binding.kind, entry.binding.id);
        }
      }
    }
    for (const lines of Object.values(CAMPAIGN_001_SCENARIO_RUN_PRESENTATION.summaries ?? {})) {
      for (const line of lines) {
        check(line.binding.kind, line.binding.id);
      }
    }

    expect(mismatches).toEqual([]);
  });
});

describe('delay counters counter binding', () => {
  it('reads the persisted value with a default of 0 and writes a new draft without mutating the input', () => {
    const run = buildRun();
    const handler = counterHandler('delay-counters');
    expect(handler.getValue(run, 'scenario2')).toBe(0);

    const snapshot = structuredClone(run);
    const updated = expectOk(handler.setValue(run, 'scenario2', 3));

    expect(readScenarioData(updated.scenarios.scenario2).delayCountersOnMainScheme).toBe(3);
    expect(updated).not.toBe(run);
    expect(run).toEqual(snapshot);
  });

  it('reads a persisted delay counter value instead of the default', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 2 } }),
    });

    expect(counterHandler('delay-counters').getValue(run, 'scenario2')).toBe(2);
  });

  it('rejects edits for a scenario that is not current', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario3: { status: 'PENDING' } }),
    });
    const snapshot = structuredClone(run);

    expectFailure(counterHandler('delay-counters').setValue(run, 'scenario3', 1), 'SCENARIO_NOT_EDITABLE');
    expect(run).toEqual(snapshot);
  });
});

describe('experimental weapons checkbox binding', () => {
  function weaponsRun(): CampaignRun {
    return buildRun({
      scenarios: scenariosWith({
        scenario1: { status: 'CURRENT', experimentalWeaponsAdded: ['LASER_RIFLE'] },
      }),
    });
  }

  it('lists the catalog weapons with Spanish labels and persisted selection', () => {
    const run = weaponsRun();
    const options = checkboxHandler('experimental-weapons').getOptions(run, 'scenario1');

    expect(options).toHaveLength(4);
    expect(options.map((option) => option.id).sort()).toEqual(
      EXPERIMENTAL_WEAPONS.map((option) => option.key).sort(),
    );
    expect(options.map((option) => option.id)).toEqual(
      expect.arrayContaining(['LASER_RIFLE', 'ENERGY_SHIELD', 'POWER_GAUNTLETS', 'EXO_SUIT']),
    );
    for (const option of options) {
      expect(option.label).toBe(getCatalogOption(EXPERIMENTAL_WEAPONS, option.id)?.spanishName);
      expect(option.disabled).toBe(false);
    }
    expect(requiredOption(options, 'LASER_RIFLE').selected).toBe(true);
    expect(requiredOption(options, 'ENERGY_SHIELD').selected).toBe(false);
    expect(requiredOption(options, 'POWER_GAUNTLETS').selected).toBe(false);
    expect(requiredOption(options, 'EXO_SUIT').selected).toBe(false);
  });

  it('adds and removes weapons without mutating the input run', () => {
    const run = weaponsRun();
    const handler = checkboxHandler('experimental-weapons');
    const snapshot = structuredClone(run);

    const added = expectOk(handler.setSelected(run, 'scenario1', 'ENERGY_SHIELD', true));
    expect(readScenarioData(added.scenarios.scenario1).experimentalWeaponsAdded).toEqual(
      expect.arrayContaining(['LASER_RIFLE', 'ENERGY_SHIELD']),
    );
    expect(run).toEqual(snapshot);

    const removed = expectOk(handler.setSelected(added, 'scenario1', 'LASER_RIFLE', false));
    expect(readScenarioData(removed.scenarios.scenario1).experimentalWeaponsAdded).toEqual(['ENERGY_SHIELD']);
  });

  it('rejects an unknown weapon option', () => {
    const run = weaponsRun();

    expectFailure(
      checkboxHandler('experimental-weapons').setSelected(run, 'scenario1', 'BOGUS', true),
      'UNKNOWN_OPTION',
    );
  });
});

describe('hydra prison checkbox binding', () => {
  it('lists a single prison option reflecting the persisted flag', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario4: { status: 'CURRENT', hydraPrisonDefeated: false } }),
    });
    const options = checkboxHandler('hydra-prison').getOptions(run, 'scenario4');

    expect(options).toHaveLength(1);
    const option = requiredOption(options, 'hydra-prison');
    expect(option.label).toBe('Cárcel de Hydra derrotada');
    expect(option.selected).toBe(false);
    expect(option.disabled).toBe(false);
  });

  it('sets the prison flag and clears removed allies without mutating the input', () => {
    const run = buildRun({
      scenarios: scenariosWith({
        scenario4: {
          status: 'CURRENT',
          hydraPrisonDefeated: false,
          alliesRemovedFromCampaign: ['Stored Ally'],
        },
      }),
    });
    const snapshot = structuredClone(run);

    const updated = expectOk(checkboxHandler('hydra-prison').setSelected(run, 'scenario4', 'hydra-prison', true));
    const data = readScenarioData(updated.scenarios.scenario4);

    expect(data.hydraPrisonDefeated).toBe(true);
    expect(data.alliesRemovedFromCampaign).toEqual([]);
    expect(run).toEqual(snapshot);
  });

  it('shows the option as selected when the prison was already defeated', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario4: { status: 'CURRENT', hydraPrisonDefeated: true } }),
    });

    expect(requiredOption(checkboxHandler('hydra-prison').getOptions(run, 'scenario4'), 'hydra-prison').selected).toBe(
      true,
    );
  });
});

describe('hero mode and engaged players checkbox bindings', () => {
  it('lists one hero mode option per player with hero names and persisted selection', () => {
    const run = buildRun({
      players: [{ heroeName: 'Alpha Hero' }, { heroeName: 'Beta Hero' }],
      scenarios: scenariosWith({ scenario4: { status: 'CURRENT', playersEndedInHeroMode: [2] } }),
    });
    const options = checkboxHandler('hero-mode').getOptions(run, 'scenario4');

    expect(options.map((option) => option.id)).toEqual(['1', '2']);
    expect(options.map((option) => option.label)).toEqual(['Alpha Hero', 'Beta Hero']);
    expect(options.map((option) => option.selected)).toEqual([false, true]);
  });

  it('adds a player to hero mode without mutating the input run', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario4: { status: 'CURRENT', playersEndedInHeroMode: [2] } }),
    });
    const snapshot = structuredClone(run);

    const updated = expectOk(checkboxHandler('hero-mode').setSelected(run, 'scenario4', '1', true));

    expect(readScenarioData(updated.scenarios.scenario4).playersEndedInHeroMode).toEqual(
      expect.arrayContaining([1, 2]),
    );
    expect(readScenarioData(updated.scenarios.scenario4).playersEndedInHeroMode).toHaveLength(2);
    expect(run).toEqual(snapshot);
  });

  it('promotes the basic upgrade tier when the prison is defeated and the player ends in hero mode', () => {
    const run = buildRun({
      players: [{ basicUpgrade: { type: 'ATTACK', tier: 'BASIC' } }, {}],
      scenarios: scenariosWith({
        scenario4: { status: 'CURRENT', hydraPrisonDefeated: true, playersEndedInHeroMode: [] },
      }),
    });
    const handler = checkboxHandler('hero-mode');

    const promoted = expectOk(handler.setSelected(run, 'scenario4', '1', true));
    expect(promoted.players[0]?.basicUpgrade).toEqual({ type: 'ATTACK', tier: 'IMPROVED' });

    const reverted = expectOk(handler.setSelected(promoted, 'scenario4', '1', false));
    expect(reverted.players[0]?.basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
  });

  it('lists engaged players per run player and adds selections without mutating the input', () => {
    const run = buildRun({
      players: [{ heroeName: 'Alpha Hero' }, { heroeName: 'Beta Hero' }],
      scenarios: scenariosWith({ scenario4: { status: 'CURRENT', playersEngagedWithEnemy: [1] } }),
    });
    const handler = checkboxHandler('engaged-players');
    const options = handler.getOptions(run, 'scenario4');

    expect(options.map((option) => option.id)).toEqual(['1', '2']);
    expect(options.map((option) => option.label)).toEqual(['Alpha Hero', 'Beta Hero']);
    expect(options.map((option) => option.selected)).toEqual([true, false]);

    const snapshot = structuredClone(run);
    const updated = expectOk(handler.setSelected(run, 'scenario4', '2', true));
    expect(readScenarioData(updated.scenarios.scenario4).playersEngagedWithEnemy).toEqual(
      expect.arrayContaining([1, 2]),
    );
    expect(run).toEqual(snapshot);
  });
});

describe('rescued allies player picker binding', () => {
  function rescuedRun(): CampaignRun {
    return buildRun({
      players: [{ rescuedAlly: ['SHANG_CHI'] }, {}],
      scenarios: scenariosWith({ scenario3: { status: 'CURRENT', rescuedAlliesCount: 1 } }),
    });
  }

  it('lists one group per player with catalog options, selection and holder disability', () => {
    const run = rescuedRun();
    const groups = playerPickerHandler('rescued-allies').getGroups(run, 'scenario3');

    expect(groups).toHaveLength(2);
    expect(groups.map((group) => group.id)).toEqual(['1', '2']);
    expect(groups[0]?.label).toContain('Hero 1');
    expect(groups[1]?.label).toContain('Hero 2');

    for (const group of groups) {
      expect(group.options.map((option) => option.id).sort()).toEqual(
        RESCUED_ALLIES.map((option) => option.key).sort(),
      );
      for (const option of group.options) {
        expect(option.label).toBe(getCatalogOption(RESCUED_ALLIES, option.id)?.spanishName);
      }
    }

    const firstGroup = groups[0];
    const secondGroup = groups[1];
    if (firstGroup === undefined || secondGroup === undefined) {
      throw new Error('Expected one rescued ally group per player.');
    }
    expect(requiredOption(firstGroup.options, 'SHANG_CHI').selected).toBe(true);
    expect(requiredOption(firstGroup.options, 'SHANG_CHI').disabled).toBe(false);
    expect(requiredOption(secondGroup.options, 'SHANG_CHI').selected).toBe(false);
    expect(requiredOption(secondGroup.options, 'SHANG_CHI').disabled).toBe(true);
    expect(requiredOption(secondGroup.options, 'WHITE_TIGER').disabled).toBe(false);
  });

  it('reads and writes the rescued allies count without mutating the input run', () => {
    const run = rescuedRun();
    const handler = playerPickerHandler('rescued-allies');
    const getCount = handler.getCount;
    const setCount = handler.setCount;
    if (getCount === undefined || setCount === undefined) {
      throw new Error('The rescued-allies handler must expose count controls.');
    }

    expect(getCount(run, 'scenario3')).toBe(1);

    const snapshot = structuredClone(run);
    const updated = expectOk(setCount(run, 'scenario3', 2));
    expect(readScenarioData(updated.scenarios.scenario3).rescuedAlliesCount).toBe(2);
    expect(run).toEqual(snapshot);
  });

  it('adds and removes rescued allies for a player without mutating the input run', () => {
    const run = rescuedRun();
    const handler = playerPickerHandler('rescued-allies');
    const snapshot = structuredClone(run);

    const added = expectOk(handler.setSelected(run, 'scenario3', '1', 'WHITE_TIGER', true));
    expect(added.players[0]?.rescuedAlly).toEqual(expect.arrayContaining(['SHANG_CHI', 'WHITE_TIGER']));
    expect(run).toEqual(snapshot);

    const removed = expectOk(handler.setSelected(added, 'scenario3', '1', 'SHANG_CHI', false));
    expect(removed.players[0]?.rescuedAlly).toEqual(['WHITE_TIGER']);
  });

  it('rejects an ally already held by another player', () => {
    expectFailure(
      playerPickerHandler('rescued-allies').setSelected(rescuedRun(), 'scenario3', '2', 'SHANG_CHI', true),
      'ALLY_HELD_BY_OTHER',
    );
  });

  it('rejects rescuing an ally the player already holds', () => {
    expectFailure(
      playerPickerHandler('rescued-allies').setSelected(rescuedRun(), 'scenario3', '1', 'SHANG_CHI', true),
      'ALREADY_RESCUED',
    );
  });

  it('rejects removing an ally the player has not rescued', () => {
    expectFailure(
      playerPickerHandler('rescued-allies').setSelected(rescuedRun(), 'scenario3', '1', 'WHITE_TIGER', false),
      'NOT_RESCUED',
    );
  });

  it('rejects ally edits when scenario 3 is not current', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario3: { status: 'PENDING' } }),
    });

    expectFailure(
      playerPickerHandler('rescued-allies').setSelected(run, 'scenario3', '1', 'WHITE_TIGER', true),
      'SCENARIO_NOT_CURRENT',
    );
  });
});

describe('removed allies player picker binding', () => {
  const storedAlly = 'Legacy Stored Ally';

  function removedRun(scenario4: ScenarioEntry): CampaignRun {
    return buildRun({ scenarios: scenariosWith({ scenario4 }) });
  }

  it('lists signature options plus stored legacy strings in a single labelled group', () => {
    const run = removedRun({
      status: 'CURRENT',
      hydraPrisonDefeated: false,
      alliesRemovedFromCampaign: [storedAlly],
    });
    const signatureOptions = signatureAllyRemovalOptions(run, getHeroByHeroeId);
    const expectedIds = [...signatureOptions];
    if (!expectedIds.includes(storedAlly)) {
      expectedIds.push(storedAlly);
    }

    const groups = playerPickerHandler('removed-allies').getGroups(run, 'scenario4');

    expect(groups).toHaveLength(1);
    const group = groups[0];
    if (group === undefined) {
      throw new Error('Expected a single removed allies group.');
    }
    expect(group.id).toBe('removed-allies');
    expect(group.label).toBe('Aliados eliminados de la campaña');
    expect(group.options.map((option) => option.id)).toEqual(expectedIds);
    for (const option of group.options) {
      expect(option.label).toBe(option.id);
      expect(option.disabled).toBe(false);
    }
    expect(requiredOption(group.options, storedAlly).selected).toBe(true);
    for (const signatureOption of signatureOptions) {
      expect(requiredOption(group.options, signatureOption).selected).toBe(false);
    }
  });

  it('adds a signature option to the removed allies without mutating the input run', () => {
    const run = removedRun({
      status: 'CURRENT',
      hydraPrisonDefeated: false,
      alliesRemovedFromCampaign: [storedAlly],
    });
    const signatureOption = signatureAllyRemovalOptions(run, getHeroByHeroeId)[0];
    if (signatureOption === undefined) {
      throw new Error('Expected the fixture heroes to offer a signature ally option.');
    }
    const snapshot = structuredClone(run);

    const updated = expectOk(
      playerPickerHandler('removed-allies').setSelected(run, 'scenario4', 'removed-allies', signatureOption, true),
    );

    expect(readScenarioData(updated.scenarios.scenario4).alliesRemovedFromCampaign).toEqual(
      expect.arrayContaining([storedAlly, signatureOption]),
    );
    expect(run).toEqual(snapshot);
  });

  it('disables every option while the hydra prison is defeated', () => {
    const run = removedRun({
      status: 'CURRENT',
      hydraPrisonDefeated: true,
      alliesRemovedFromCampaign: [storedAlly],
    });
    const groups = playerPickerHandler('removed-allies').getGroups(run, 'scenario4');
    const group = groups[0];
    if (group === undefined) {
      throw new Error('Expected a single removed allies group.');
    }

    expect(group.options.length).toBeGreaterThan(0);
    for (const option of group.options) {
      expect(option.disabled).toBe(true);
    }
    expect(requiredOption(group.options, storedAlly).selected).toBe(true);
  });
});

describe('technology upgrade player choice binding', () => {
  function techRun(): CampaignRun {
    return buildRun({
      players: [{}, { techUpgrade: 'LASER_CANNON' }],
    });
  }

  it('exposes its label, eligibility, current value and available options', () => {
    const run = techRun();
    const handler = playerChoiceHandler('tech-upgrade');

    expect(handler.label).toBe('Mejora de Tecnología');
    expect(handler.getEligiblePlayers(run)).toEqual([1, 2]);
    expect(handler.getValue(run, 1)).toBeUndefined();
    expect(handler.getValue(run, 2)).toBe('LASER_CANNON');

    const firstOptions = handler.getOptions(run, 1);
    expect(firstOptions.map((option) => option.id)).not.toContain('LASER_CANNON');
    for (const option of firstOptions) {
      expect(option.label).toBe(getCatalogOption(TECH_UPGRADES, option.id)?.spanishName);
      expect(option.selected).toBe(false);
    }

    const secondOptions = handler.getOptions(run, 2);
    expect(requiredOption(secondOptions, 'LASER_CANNON').label).toBe(
      getCatalogOption(TECH_UPGRADES, 'LASER_CANNON')?.spanishName,
    );
    expect(requiredOption(secondOptions, 'LASER_CANNON').selected).toBe(true);
  });

  it('excludes defeated players from eligibility in expert runs', () => {
    const run = buildRun({
      difficulty: 'EXPERT',
      players: [{ currentHp: 10 }, { currentHp: 0 }],
    });

    expect(playerChoiceHandler('tech-upgrade').getEligiblePlayers(run)).toEqual([1]);
  });

  it('assigns a unique technology upgrade and clears it with undefined without mutating the input', () => {
    const run = techRun();
    const handler = playerChoiceHandler('tech-upgrade');
    const snapshot = structuredClone(run);

    const assigned = expectOk(handler.setValue(run, 1, 'EMERGENCY_TELEPORTER'));
    expect(assigned.players[0]?.techUpgrade).toBe('EMERGENCY_TELEPORTER');
    expect(run).toEqual(snapshot);

    const cleared = expectOk(handler.setValue(assigned, 1, undefined));
    expect(cleared.players[0]?.techUpgrade).toBeUndefined();
  });

  it('rejects an upgrade already taken by another player', () => {
    expectFailure(playerChoiceHandler('tech-upgrade').setValue(techRun(), 1, 'LASER_CANNON'), 'OPTION_UNAVAILABLE');
  });

  it('rejects an unknown technology upgrade', () => {
    expectFailure(playerChoiceHandler('tech-upgrade').setValue(techRun(), 1, 'BOGUS'), 'UNKNOWN_OPTION');
  });
});

describe('basic upgrade player choice binding', () => {
  it('exposes its label, current value and catalog options excluding other players choices', () => {
    const run = buildRun({
      players: [{ basicUpgrade: { type: 'DEFENSE', tier: 'BASIC' } }, { basicUpgrade: { type: 'ATTACK', tier: 'BASIC' } }],
    });
    const handler = playerChoiceHandler('basic-upgrade');

    expect(handler.label).toBe('Mejora básica');
    expect(handler.getValue(run, 1)).toBe('DEFENSE');

    const options = handler.getOptions(run, 1);
    expect(options.map((option) => option.id)).not.toContain('ATTACK');
    for (const option of options) {
      expect(option.label).toBe(getCatalogOption(BASIC_UPGRADES, option.id)?.spanishName);
    }
    expect(requiredOption(options, 'DEFENSE').selected).toBe(true);
  });

  it('assigns a basic upgrade at basic tier and clears it with undefined', () => {
    const run = buildRun({ players: [{}, {}] });
    const handler = playerChoiceHandler('basic-upgrade');
    const snapshot = structuredClone(run);

    const assigned = expectOk(handler.setValue(run, 1, 'ATTACK'));
    expect(assigned.players[0]?.basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    expect(run).toEqual(snapshot);

    const cleared = expectOk(handler.setValue(assigned, 1, undefined));
    expect(cleared.players[0]?.basicUpgrade).toBeUndefined();
  });
});

describe('delay counters per-player total and derived value bindings', () => {
  it('resolves the persisted base value per player and multiplied by the player count', () => {
    const run = buildRun({
      playerCount: 4,
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 1 } }),
    });

    expect(perPlayerTotalHandler('delay-counters-per-player').resolve(run)).toEqual({
      perPlayer: 1,
      total: 4,
      sourceLabel: 'contadores de Demora',
    });
  });

  it('resolves other persisted base values against the run player count', () => {
    const run = buildRun({
      playerCount: 2,
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 3 } }),
    });

    expect(perPlayerTotalHandler('delay-counters-per-player').resolve(run)).toEqual({
      perPlayer: 3,
      total: 6,
      sourceLabel: 'contadores de Demora',
    });
  });

  it('resolves zero per player and in total when no delay counters were recorded', () => {
    const run = buildRun({ playerCount: 4 });

    expect(perPlayerTotalHandler('delay-counters-per-player').resolve(run)).toEqual({
      perPlayer: 0,
      total: 0,
      sourceLabel: 'contadores de Demora',
    });
  });

  it('counts a defeated player with zero hit points in the run player count', () => {
    const run = buildRun({
      difficulty: 'EXPERT',
      playerCount: 4,
      players: [{ currentHp: 10 }, { currentHp: 10 }, { currentHp: 10 }, { currentHp: 0 }],
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 1 } }),
    });

    expect(perPlayerTotalHandler('delay-counters-per-player').resolve(run)).toEqual({
      perPlayer: 1,
      total: 4,
      sourceLabel: 'contadores de Demora',
    });
  });

  it('resolves the derived delay counter value with its Spanish label', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 2 } }),
    });

    expect(derivedValueHandler('delay-counters-derived').resolve(run)).toEqual({
      label: 'contadores de Demora',
      value: 2,
    });
  });

  it('resolves the derived delay counter value as zero when unrecorded', () => {
    expect(derivedValueHandler('delay-counters-derived').resolve(buildRun())).toEqual({
      label: 'contadores de Demora',
      value: 0,
    });
  });
});

describe('recorded summary bindings and resolved summary lines', () => {
  it('resolves the engaged players summary line by id only', () => {
    const line = recordedHandler('engaged-players-summary').resolve(buildRun(), 'scenario4', 'EXPERT');

    expect(line.id).toBe('engaged-players-summary');
    expect(line.label).toBeUndefined();
    expect(line.value).toBeUndefined();
  });

  it('resolves the campaign victory summary line by id only', () => {
    const line = recordedHandler('campaign-victory-summary').resolve(buildRun(), 'scenario5', 'NORMAL');

    expect(line.id).toBe('campaign-victory-summary');
    expect(line.label).toBeUndefined();
    expect(line.value).toBeUndefined();
  });

  it('resolves the scenario 2 delay counter consequence line', () => {
    const run = buildRun({
      scenarios: scenariosWith({ scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 2 } }),
    });
    const lines = adapter.resolveSummaryLines(run, 'scenario2', 'NORMAL');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toEqual({
      id: 'scenario2-delay-counters',
      label: 'contadores de Demora',
      value: 2,
    });
  });

  it('resolves the scenario 4 expert engaged consequence line', () => {
    const lines = adapter.resolveSummaryLines(buildRun(), 'scenario4', 'EXPERT');

    expect(lines).toHaveLength(1);
    expect(lines[0]?.id).toBe('scenario4-expert-engaged');
  });

  it('resolves the scenario 5 campaign victory line', () => {
    const lines = adapter.resolveSummaryLines(buildRun(), 'scenario5', 'NORMAL');

    expect(lines).toHaveLength(1);
    expect(lines[0]?.id).toBe('scenario5-campaign-victory');
  });
});

describe('binding kind mismatch validation', () => {
  it('fails explicitly when a binding kind does not match the registered handler kind', () => {
    const source: RulebookInstructionsSource = {
      campaignId: '001',
      placeholder: false,
      scenarios: [
        {
          scenarioNumber: 2,
          setup: [],
          victory: [
            {
              textEnglish: 'Record the delay counters.',
              textSpanish: 'Anota los contadores de Demora.',
              expertOnly: false,
            },
          ],
        },
      ],
    };
    const presentation: ScenarioPresentation = {
      scenarioNumbers: { scenario2: 2 },
      instructions: {
        2: {
          setup: [],
          victory: [
            {
              scenarioNumber: 2,
              kind: 'victory',
              index: 0,
              difficulty: 'both',
              copy: {
                spanish: 'Anota los contadores de Demora.',
                english: 'Record the delay counters.',
              },
              binding: { kind: 'checkbox', id: 'delay-counters' },
            },
          ],
        },
      },
      summaries: {},
    };
    const layer: PresentationLayer = {
      campaignId: '001',
      source,
      presentation,
      adapter,
    };

    const issues = validatePresentation(layer.campaignId, layer.source, layer.presentation, layer.adapter);

    expect(issues.some((issue) => issue.code === 'INVALID_BINDING' && issue.field === 'binding')).toBe(true);
  });
});
