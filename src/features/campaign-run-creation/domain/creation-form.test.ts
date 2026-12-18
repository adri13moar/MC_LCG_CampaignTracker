import { describe, expect, it } from 'vitest';

import type { HeroCatalogEntry } from '../../campaign-run-detail/data/hero-catalog';
import type { PlayerDraft } from './creation-form';
import {
  createInitialDraft,
  heroOptionsFor,
  resizeDraftPlayers,
  toCreateRunInput,
  validateCreationDraft,
} from './creation-form';
import { PLAYABLE_CAMPAIGN_IDS, isPlayableCampaign } from './playable-campaigns';

const TODAY = '2026-12-10';

const CATALOG: readonly HeroCatalogEntry[] = [
  { heroeId: 'AAA1', heroeName: 'Alpha', heroeAlterEgo: 'A', heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: 'BBB2', heroeName: 'Beta', heroeAlterEgo: 'B', heroePrintedHp: 12, heroeSpecificAlly: [] },
  { heroeId: 'CCC3', heroeName: 'Gamma', heroeAlterEgo: 'C', heroePrintedHp: 14, heroeSpecificAlly: [] },
  { heroeId: 'ADWA', heroeName: 'Adam Warlock', heroeAlterEgo: 'Adam Warlock', heroePrintedHp: 11, heroeSpecificAlly: [] },
  { heroeId: 'SPWO', heroeName: 'Spiderwoman', heroeAlterEgo: 'Jessica Drew', heroePrintedHp: 11, heroeSpecificAlly: [] },
];

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3'];

function player(overrides: Partial<PlayerDraft> = {}): PlayerDraft {
  return {
    playerName: 'Ana',
    heroeId: 'AAA1',
    aspect: 'LEADERSHIP',
    secondaryAspect: null,
    ...overrides,
  };
}

describe('createInitialDraft', () => {
  it('starts with the current date, one empty player and Normal difficulties', () => {
    const draft = createInitialDraft('001', TODAY);

    expect(draft.campaignId).toBe('001');
    expect(draft.startDate).toBe(TODAY);
    expect(draft.playerCount).toBe(1);
    expect(draft.campaignDifficulty).toBe('NORMAL');
    expect(draft.scenarioDifficulty).toBe('NORMAL');
    expect(draft.players).toEqual([
      { playerName: '', heroeId: '', aspect: null, secondaryAspect: null },
    ]);
  });

  it('initializes campaign options from the campaign creation field defaults', () => {
    expect(createInitialDraft('010', TODAY).campaignOptions).toEqual({ villainMode: 'ORDER' });
    expect(createInitialDraft('001', TODAY).campaignOptions).toEqual({});
  });
});

describe('resizeDraftPlayers', () => {
  it('adds empty player sections and keeps the entered values', () => {
    const draft = { ...createInitialDraft('001', TODAY), players: [player()] };

    const resized = resizeDraftPlayers(draft, 3);

    expect(resized.playerCount).toBe(3);
    expect(resized.players).toEqual([
      player(),
      { playerName: '', heroeId: '', aspect: null, secondaryAspect: null },
      { playerName: '', heroeId: '', aspect: null, secondaryAspect: null },
    ]);
  });

  it('removes trailing players and discards their values', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 3,
      players: [player(), player({ playerName: 'Bea', heroeId: 'BBB2', aspect: 'JUSTICE' }), player({ playerName: 'Cid', heroeId: 'CCC3', aspect: 'POOL' })],
    };

    const resized = resizeDraftPlayers(draft, 1);

    expect(resized.playerCount).toBe(1);
    expect(resized.players).toEqual([player()]);
  });

  it('keeps the first player unchanged and re-adds an empty section when growing again', () => {
    const draft = { ...createInitialDraft('001', TODAY), players: [player()] };
    const shrunk = resizeDraftPlayers(draft, 1);

    const grown = resizeDraftPlayers(shrunk, 2);

    expect(grown.players[0]).toEqual(player());
    expect(grown.players[1]).toEqual({
      playerName: '',
      heroeId: '',
      aspect: null,
      secondaryAspect: null,
    });
  });
});

describe('heroOptionsFor', () => {
  it('offers the whole catalog to a player when nobody has chosen a hero', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 2,
      players: [player({ heroeId: '', aspect: null }), player({ heroeId: '', aspect: null })],
    };

    const options = heroOptionsFor(draft, 0, CATALOG);

    expect(options.map((entry) => entry.heroeId)).toEqual([
      'AAA1',
      'BBB2',
      'CCC3',
      'ADWA',
      'SPWO',
    ]);
  });

  it('excludes the heroes selected by the other players and keeps the catalog order', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 3,
      players: [player({ heroeId: '', aspect: null }), player({ heroeId: 'BBB2' }), player({ heroeId: 'CCC3' })],
    };

    const options = heroOptionsFor(draft, 0, CATALOG);

    expect(options.map((entry) => entry.heroeId)).toEqual(['AAA1', 'ADWA', 'SPWO']);
  });

  it('keeps the player own hero in the options so the selection stays visible', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 2,
      players: [player({ heroeId: 'AAA1' }), player({ heroeId: 'BBB2' })],
    };

    const options = heroOptionsFor(draft, 0, CATALOG);

    expect(options.map((entry) => entry.heroeId)).toEqual(['AAA1', 'CCC3', 'ADWA', 'SPWO']);
  });
});

describe('validateCreationDraft', () => {
  it('reports every required field at once and focuses the player name first', () => {
    const draft = createInitialDraft('001', TODAY);

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.startDate).toBeUndefined();
    expect(result.errors.players[0]).toEqual({
      playerName: 'REQUIRED_PLAYER_NAME',
      heroeId: 'REQUIRED_HERO',
      aspect: 'REQUIRED_ASPECT',
    });
    expect(result.firstInvalidField).toBe('player1.playerName');
  });

  it('rejects a future start date before any player error', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      startDate: '2026-12-11',
      players: [player()],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.startDate).toBe('FUTURE_DATE');
    expect(result.firstInvalidField).toBe('startDate');
  });

  it('rejects an invalid calendar date', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      startDate: '2026-02-30',
      players: [player()],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.errors.startDate).toBe('INVALID_DATE');
  });

  it('rejects a hero that is not in the catalog', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'ZZZZ' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.errors.players[0]?.heroeId).toBe('UNKNOWN_HERO');
  });

  it('marks both players and focuses the later one when two heroes repeat', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 2,
      players: [player({ heroeId: 'AAA1' }), player({ playerName: 'Bea', heroeId: 'AAA1' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.errors.players[0]?.heroeId).toBe('DUPLICATE_HERO');
    expect(result.errors.players[1]?.heroeId).toBe('DUPLICATE_HERO');
    expect(result.firstInvalidField).toBe('player2.heroeId');
  });

  it('accepts a complete valid draft', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player()],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result).toEqual({ ok: true, errors: { players: [{}] }, firstInvalidField: undefined });
  });

  it('accepts two players sharing an aspect', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      playerCount: 2,
      players: [player({ heroeId: 'AAA1' }), player({ playerName: 'Bea', heroeId: 'BBB2' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(true);
  });

  it('ignores secondaryAspect for standard heroes', () => {
    const withStraySecondary = {
      ...createInitialDraft('001', TODAY),
      players: [player({ secondaryAspect: 'JUSTICE' })],
    };
    const valid = validateCreationDraft(withStraySecondary, { today: TODAY, catalog: CATALOG });

    expect(valid.ok).toBe(true);
    expect(valid.errors.players[0]).toEqual({});

    const missingPrimary = {
      ...createInitialDraft('001', TODAY),
      players: [player({ aspect: null, secondaryAspect: 'JUSTICE' })],
    };
    const invalid = validateCreationDraft(missingPrimary, { today: TODAY, catalog: CATALOG });

    expect(invalid.ok).toBe(false);
    expect(invalid.errors.players[0]).toEqual({ aspect: 'REQUIRED_ASPECT' });
    expect(invalid.firstInvalidField).toBe('player1.aspect');
  });

  it('does not require aspects from Adam Warlock and ignores aspect draft fields', () => {
    const empty = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'ADWA', aspect: null, secondaryAspect: null })],
    };
    const emptyResult = validateCreationDraft(empty, { today: TODAY, catalog: CATALOG });

    expect(emptyResult).toEqual({
      ok: true,
      errors: { players: [{}] },
      firstInvalidField: undefined,
    });

    const populated = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'ADWA', aspect: 'JUSTICE', secondaryAspect: 'LEADERSHIP' })],
    };
    const populatedResult = validateCreationDraft(populated, {
      today: TODAY,
      catalog: CATALOG,
    });

    expect(populatedResult).toEqual({
      ok: true,
      errors: { players: [{}] },
      firstInvalidField: undefined,
    });
  });

  it('requires both Spiderwoman aspects and checks the primary aspect before the secondary one', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: null, secondaryAspect: null })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.players[0]).toEqual({
      aspect: 'REQUIRED_ASPECT',
      secondaryAspect: 'REQUIRED_ASPECT',
    });
    expect(result.firstInvalidField).toBe('player1.aspect');
  });

  it('requires the first Spiderwoman aspect when only the second one is selected', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: null, secondaryAspect: 'JUSTICE' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.players[0]).toEqual({ aspect: 'REQUIRED_ASPECT' });
    expect(result.firstInvalidField).toBe('player1.aspect');
  });

  it('requires the second Spiderwoman aspect when only the first one is selected', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'JUSTICE', secondaryAspect: null })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.players[0]).toEqual({ secondaryAspect: 'REQUIRED_ASPECT' });
    expect(result.firstInvalidField).toBe('player1.secondaryAspect');
  });

  it('rejects duplicate Spiderwoman aspects on the secondary field', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'JUSTICE', secondaryAspect: 'JUSTICE' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result.ok).toBe(false);
    expect(result.errors.players[0]).toEqual({ secondaryAspect: 'DUPLICATE_ASPECT' });
    expect(result.firstInvalidField).toBe('player1.secondaryAspect');
  });

  it('accepts Spiderwoman with two distinct aspects', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'JUSTICE', secondaryAspect: 'LEADERSHIP' })],
    };

    const result = validateCreationDraft(draft, { today: TODAY, catalog: CATALOG });

    expect(result).toEqual({
      ok: true,
      errors: { players: [{}] },
      firstInvalidField: undefined,
    });
  });
});

describe('toCreateRunInput', () => {
  it('trims names, resolves the hero name and stores null HP in Normal', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ playerName: '  Ana  ' })],
    };

    const input = toCreateRunInput(draft, CATALOG, SCENARIO_KEYS);

    expect(input).toEqual({
      campaignId: '001',
      startDate: TODAY,
      playerCount: 1,
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      scenarioKeys: SCENARIO_KEYS,
      players: [
        {
          playerName: 'Ana',
          heroeId: 'AAA1',
          heroeName: 'Alpha',
          aspects: ['LEADERSHIP'],
          currentHp: null,
        },
      ],
    });
  });

  it('initializes each Expert player with the printed HP of the selected hero', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      campaignDifficulty: 'EXPERT' as const,
      playerCount: 2,
      players: [player({ heroeId: 'AAA1' }), player({ playerName: 'Bea', heroeId: 'CCC3' })],
    };

    const input = toCreateRunInput(draft, CATALOG, SCENARIO_KEYS);

    expect(input.players.map((entry) => entry.currentHp)).toEqual([10, 14]);
    expect(input.players.map((entry) => entry.heroeName)).toEqual(['Alpha', 'Gamma']);
  });

  it('passes campaign options through to the create run input', () => {
    const draft = {
      ...createInitialDraft('010', TODAY),
      players: [player()],
      campaignOptions: { villainMode: 'RANDOM' },
    };

    const input = toCreateRunInput(draft, CATALOG, SCENARIO_KEYS);

    expect(input.campaignOptions).toEqual({ villainMode: 'RANDOM' });
  });

  it('ignores a stray secondary aspect for a standard hero', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ secondaryAspect: 'JUSTICE' })],
    };

    const input = toCreateRunInput(draft, CATALOG, SCENARIO_KEYS);

    expect(input.players[0]?.aspects).toEqual(['LEADERSHIP']);
  });

  it('maps Adam Warlock to an empty aspect list', () => {
    const emptyDraft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'ADWA', aspect: null, secondaryAspect: null })],
    };
    const populatedDraft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'ADWA', aspect: 'JUSTICE', secondaryAspect: 'LEADERSHIP' })],
    };

    expect(toCreateRunInput(emptyDraft, CATALOG, SCENARIO_KEYS).players[0]?.aspects).toEqual([]);
    expect(toCreateRunInput(populatedDraft, CATALOG, SCENARIO_KEYS).players[0]?.aspects).toEqual(
      [],
    );
  });

  it('maps Spiderwoman aspects in aspect-catalog order regardless of selection order', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'JUSTICE', secondaryAspect: 'LEADERSHIP' })],
    };

    const input = toCreateRunInput(draft, CATALOG, SCENARIO_KEYS);

    expect(input.players[0]?.aspects).toEqual(['LEADERSHIP', 'JUSTICE']);
  });

  it('throws when a standard hero is missing its aspect', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ aspect: null })],
    };

    expect(() => toCreateRunInput(draft, CATALOG, SCENARIO_KEYS)).toThrow(
      'The creation draft is incomplete.',
    );
  });

  it('throws when Spiderwoman is missing either aspect', () => {
    const missingSecondary = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'JUSTICE', secondaryAspect: null })],
    };
    const missingPrimary = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: null, secondaryAspect: 'JUSTICE' })],
    };

    expect(() => toCreateRunInput(missingSecondary, CATALOG, SCENARIO_KEYS)).toThrow(
      'The creation draft is incomplete.',
    );
    expect(() => toCreateRunInput(missingPrimary, CATALOG, SCENARIO_KEYS)).toThrow(
      'The creation draft is incomplete.',
    );
  });

  it('throws when Spiderwoman has the same aspect twice', () => {
    const draft = {
      ...createInitialDraft('001', TODAY),
      players: [player({ heroeId: 'SPWO', aspect: 'LEADERSHIP', secondaryAspect: 'LEADERSHIP' })],
    };

    expect(() => toCreateRunInput(draft, CATALOG, SCENARIO_KEYS)).toThrow(
      'The creation draft is incomplete.',
    );
  });
});

describe('playable campaigns', () => {
  it('offers creation for every implemented campaign', () => {
    expect(PLAYABLE_CAMPAIGN_IDS).toEqual(['001', '002', '003', '004', '005', '006', '007', '008', '010']);
    expect(isPlayableCampaign('001')).toBe(true);
    expect(isPlayableCampaign('002')).toBe(true);
    expect(isPlayableCampaign('003')).toBe(true);
    expect(isPlayableCampaign('004')).toBe(true);
    expect(isPlayableCampaign('005')).toBe(true);
    expect(isPlayableCampaign('006')).toBe(true);
    expect(isPlayableCampaign('007')).toBe(true);
    expect(isPlayableCampaign('008')).toBe(true);
    expect(isPlayableCampaign('010')).toBe(true);
    expect(isPlayableCampaign('101')).toBe(false);
  });
});
