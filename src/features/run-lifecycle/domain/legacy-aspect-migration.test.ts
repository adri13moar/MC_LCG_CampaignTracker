import { describe, expect, it } from 'vitest';

import {
  convertLegacyPlayerAspects,
  convertLegacyRunAspects,
} from './legacy-aspect-migration';

const STANDARD_PLAYER = {
  playerNumber: 1,
  playerName: 'Ana',
  heroeId: 'SMPP',
  heroeName: 'Spider-Man',
  aspect: 'LEADERSHIP',
  currentHp: null,
};

function asRecord(value: unknown): Record<string, unknown> {
  expect(value).toBeTypeOf('object');
  expect(value).not.toBeNull();
  expect(Array.isArray(value)).toBe(false);
  return value as Record<string, unknown>;
}

describe('convertLegacyPlayerAspects', () => {
  it.each(['LEADERSHIP', 'JUSTICE', 'PROTECTION', 'AGGRESSION', 'POOL'] as const)(
    'converts a legacy standard hero player with %s to a single-item aspects list',
    (aspect) => {
      const legacy = {
        ...STANDARD_PLAYER,
        aspect,
        currentHp: 7,
        obligations: ['ZOLA_ALGORITHM'],
        custom: { note: 'kept' },
      };
      const snapshot = structuredClone(legacy);

      const converted = asRecord(convertLegacyPlayerAspects(legacy));

      expect(converted).toEqual({
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'SMPP',
        heroeName: 'Spider-Man',
        aspects: [aspect],
        currentHp: 7,
        obligations: ['ZOLA_ALGORITHM'],
        custom: { note: 'kept' },
      });
      expect(converted).not.toBe(legacy);
      expect(converted).not.toHaveProperty('aspect');
      expect(legacy).toEqual(snapshot);
    },
  );

  it('keeps a legacy single aspect for Spiderwoman as a one-item aspects list', () => {
    const legacy = {
      ...STANDARD_PLAYER,
      heroeId: 'SPWO',
      heroeName: 'Spiderwoman',
      aspect: 'JUSTICE',
    };

    const converted = asRecord(convertLegacyPlayerAspects(legacy));

    expect(converted).toEqual({
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'SPWO',
      heroeName: 'Spiderwoman',
      aspects: ['JUSTICE'],
      currentHp: null,
    });
    expect(converted).not.toHaveProperty('aspect');
    expect(legacy.aspect).toBe('JUSTICE');
  });

  it('drops the obsolete aspect for Adam Warlock and stores an empty aspects list', () => {
    const legacy = {
      ...STANDARD_PLAYER,
      heroeId: 'ADWA',
      heroeName: 'Adam Warlock',
      aspect: 'JUSTICE',
    };
    const snapshot = structuredClone(legacy);

    const converted = asRecord(convertLegacyPlayerAspects(legacy));

    expect(converted).toEqual({
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'ADWA',
      heroeName: 'Adam Warlock',
      aspects: [],
      currentHp: null,
    });
    expect(converted).not.toBe(legacy);
    expect(converted).not.toHaveProperty('aspect');
    expect(legacy).toEqual(snapshot);
  });

  const alreadyMigratedCases: Array<[string, unknown]> = [
    ['a standard player with aspects', { heroeId: 'SMPP', aspects: ['LEADERSHIP'] }],
    ['Adam Warlock with an empty aspects list', { heroeId: 'ADWA', aspects: [] }],
    ['Spiderwoman with two aspects', { heroeId: 'SPWO', aspects: ['LEADERSHIP', 'JUSTICE'] }],
    [
      'a legacy aspect alongside an existing aspects field',
      { ...STANDARD_PLAYER, aspects: ['JUSTICE'] },
    ],
  ];

  it.each(alreadyMigratedCases)('returns the same reference for %s', (_label, player) => {
    expect(convertLegacyPlayerAspects(player)).toBe(player);
  });

  const invalidPlayerCases: Array<[string, unknown]> = [
    ['an unknown aspect', { heroeId: 'SMPP', aspect: 'UNKNOWN' }],
    ['a lowercase aspect', { heroeId: 'SMPP', aspect: 'leadership' }],
    ['a null aspect', { heroeId: 'SMPP', aspect: null }],
    ['a numeric aspect', { heroeId: 'SMPP', aspect: 42 }],
    ['an empty aspect', { heroeId: 'SMPP', aspect: '' }],
    ['a missing aspect', { heroeId: 'SMPP' }],
    ['an Adam Warlock player with a missing aspect', { heroeId: 'ADWA' }],
    ['an Adam Warlock player with an unknown aspect', { heroeId: 'ADWA', aspect: 'UNKNOWN' }],
  ];

  it.each(invalidPlayerCases)('returns the same reference for a player with %s', (_label, player) => {
    expect(convertLegacyPlayerAspects(player)).toBe(player);
  });

  const malformedPlayerInputs: Array<[string, unknown]> = [
    ['null', null],
    ['undefined', undefined],
    ['a string', 'LEADERSHIP'],
    ['a number', 42],
    ['a boolean', true],
    ['an array', ['LEADERSHIP']],
  ];

  it.each(malformedPlayerInputs)('returns malformed input %s unchanged', (_label, input) => {
    expect(convertLegacyPlayerAspects(input)).toBe(input);
  });
});

describe('convertLegacyRunAspects', () => {
  function makeLegacyRun() {
    return {
      runId: '001-SMPP-LEADERSHIP-001',
      campaignId: '001',
      status: 'IN_PROGRESS',
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          currentHp: null,
        },
        {
          playerNumber: 2,
          playerName: 'Luis',
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspect: 'JUSTICE',
          currentHp: null,
        },
        {
          playerNumber: 3,
          playerName: 'Marta',
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspect: 'PROTECTION',
          currentHp: 10,
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT' },
      },
      notes: 'keep me',
      customField: { nested: true },
    };
  }

  it('maps legacy players, preserves unrelated run fields and leaves the source untouched', () => {
    const run = makeLegacyRun();
    const snapshot = structuredClone(run);

    const converted = asRecord(convertLegacyRunAspects(run));

    expect(converted).not.toBe(run);
    expect(converted).toEqual({
      runId: '001-SMPP-LEADERSHIP-001',
      campaignId: '001',
      status: 'IN_PROGRESS',
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspects: ['LEADERSHIP'],
          currentHp: null,
        },
        {
          playerNumber: 2,
          playerName: 'Luis',
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspects: [],
          currentHp: null,
        },
        {
          playerNumber: 3,
          playerName: 'Marta',
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspects: ['PROTECTION'],
          currentHp: 10,
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT' },
      },
      notes: 'keep me',
      customField: { nested: true },
    });

    const players = converted.players as Array<Record<string, unknown>>;
    for (const player of players) {
      expect(player).not.toHaveProperty('aspect');
    }
    expect(converted.players).not.toBe(run.players);
    expect(run).toEqual(snapshot);
  });

  it('maps only legacy players and keeps already migrated player records unchanged', () => {
    const migrated = {
      playerNumber: 2,
      playerName: 'Luis',
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspects: ['JUSTICE'],
      currentHp: null,
    };
    const legacy = {
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspect: 'LEADERSHIP',
      currentHp: null,
    };
    const run = {
      runId: '001-SMPP-LEADERSHIP-001',
      players: [legacy, migrated],
      extra: 'kept',
    };

    const converted = asRecord(convertLegacyRunAspects(run));

    expect(converted).not.toBe(run);
    expect(converted.extra).toBe('kept');
    const players = converted.players as Array<Record<string, unknown>>;
    expect(players[0]).toEqual({
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspects: ['LEADERSHIP'],
      currentHp: null,
    });
    expect(players[0]).not.toHaveProperty('aspect');
    expect(players[1]).toBe(migrated);
    expect(legacy.aspect).toBe('LEADERSHIP');
  });

  it('preserves malformed player entries while converting valid legacy players', () => {
    const legacy = {
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'ADWA',
      heroeName: 'Adam Warlock',
      aspect: 'JUSTICE',
      currentHp: null,
    };
    const run = {
      runId: '001-ADWA-MULTIASPECT-001',
      players: [null, 'not-a-player', legacy, { heroeId: 'SMPP', aspect: 'UNKNOWN' }],
    };

    const converted = asRecord(convertLegacyRunAspects(run));

    expect(converted).not.toBe(run);
    expect(converted.players).toEqual([
      null,
      'not-a-player',
      {
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'ADWA',
        heroeName: 'Adam Warlock',
        aspects: [],
        currentHp: null,
      },
      { heroeId: 'SMPP', aspect: 'UNKNOWN' },
    ]);
  });

  it('returns the same run reference when every player is already migrated', () => {
    const run = {
      runId: '001-SMPP-LEADERSHIP-001',
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspects: ['LEADERSHIP'],
          currentHp: null,
        },
      ],
      scenarios: { scenario1: { status: 'CURRENT' } },
    };

    expect(convertLegacyRunAspects(run)).toBe(run);
  });

  it('returns the same run reference when there are no players to convert', () => {
    const emptyPlayersRun = { runId: '001-SMPP-LEADERSHIP-001', players: [] };
    const malformedPlayersRun = {
      runId: '001-SMPP-LEADERSHIP-001',
      players: [null, 'not-a-player', { heroeId: 'SMPP', aspect: 'UNKNOWN' }],
    };

    expect(convertLegacyRunAspects(emptyPlayersRun)).toBe(emptyPlayersRun);
    expect(convertLegacyRunAspects(malformedPlayersRun)).toBe(malformedPlayersRun);
  });

  const malformedRunInputs: Array<[string, unknown]> = [
    ['null', null],
    ['undefined', undefined],
    ['a string', 'run'],
    ['a number', 7],
    ['an array', []],
    ['a record without players', { runId: '001-SMPP-LEADERSHIP-001', scenarios: {} }],
    ['a record with non-array players', { runId: '001-SMPP-LEADERSHIP-001', players: 'not-an-array' }],
    ['a record with null players', { runId: '001-SMPP-LEADERSHIP-001', players: null }],
  ];

  it.each(malformedRunInputs)('returns %s unchanged', (_label, value) => {
    expect(convertLegacyRunAspects(value)).toBe(value);
  });
});
