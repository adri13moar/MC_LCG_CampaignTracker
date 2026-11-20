import { describe, expect, it } from 'vitest';

import { CAMPAIGN_STATUSES, SCENARIO_STATUSES, validateCreateRun } from './campaign-run';
import { makeValidCreateInput, makeValidExpertPlayer, makeValidNormalPlayer } from './test-fixtures';

const TODAY = '2026-11-20';
const RUN_ID = '001-SMPP-LEADERSHIP-001';

describe('campaign-run domain contract', () => {
  it('exposes campaign and scenario status constants', () => {
    expect(CAMPAIGN_STATUSES).toEqual(['IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'LOST']);
    expect(SCENARIO_STATUSES).toEqual(['SUCCESSFUL', 'CURRENT', 'PENDING', 'FAILED']);
  });

  it('validates a normal run and returns a fully initialized CampaignRun', () => {
    const result = validateCreateRun(makeValidCreateInput(), { today: TODAY, runId: RUN_ID });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toEqual({
      runId: RUN_ID,
      campaignId: '001',
      status: 'IN_PROGRESS',
      startDate: TODAY,
      endDate: null,
      playerCount: 1,
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          currentHp: null,
        },
      ],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
      },
    });
  });

  it('assigns playerNumber by array position', () => {
    const input = makeValidCreateInput({
      playerCount: 2,
      players: [
        makeValidNormalPlayer({ playerName: 'Ana', heroeId: 'SMPP', heroeName: 'Spider-Man' }),
        makeValidNormalPlayer({ playerName: 'Luis', heroeId: 'CAPP', heroeName: 'Captain America', aspect: 'JUSTICE' }),
      ],
    });

    const result = validateCreateRun(input, { today: TODAY, runId: RUN_ID });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.players.map((player) => player.playerNumber)).toEqual([1, 2]);
  });

  it('defaults runId from campaign, first hero and aspect with 001 suffix', () => {
    const result = validateCreateRun(makeValidCreateInput(), { today: TODAY });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.runId).toBe('001-SMPP-LEADERSHIP-001');
  });

  it('rejects a future start date', () => {
    const result = validateCreateRun(makeValidCreateInput({ startDate: '2026-11-21' }), { today: TODAY, runId: RUN_ID });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('rejects invalid start date format', () => {
    const result = validateCreateRun(makeValidCreateInput({ startDate: '20-11-2026' }), { today: TODAY, runId: RUN_ID });

    expect(result.ok).toBe(false);
  });

  it('rejects empty campaignId', () => {
    const result = validateCreateRun(makeValidCreateInput({ campaignId: '' }), { today: TODAY, runId: RUN_ID });

    expect(result.ok).toBe(false);
  });

  it('rejects when playerCount does not match players length', () => {
    const result = validateCreateRun(
      makeValidCreateInput({ playerCount: 2, players: [makeValidNormalPlayer()] }),
      { today: TODAY, runId: RUN_ID },
    );

    expect(result.ok).toBe(false);
  });

  it('rejects playerCount outside 1..4', () => {
    const result = validateCreateRun(makeValidCreateInput({ playerCount: 0, players: [] }), { today: TODAY, runId: RUN_ID });

    expect(result.ok).toBe(false);
  });

  it('rejects empty player names, hero ids and hero names', () => {
    const result = validateCreateRun(
      makeValidCreateInput({
        players: [makeValidNormalPlayer({ playerName: '', heroeId: '', heroeName: '' })],
      }),
      { today: TODAY, runId: RUN_ID },
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects invalid aspect values', () => {
    const result = validateCreateRun(
      makeValidCreateInput({
        players: [makeValidNormalPlayer({ aspect: 'UNKNOWN' as never })],
      }),
      { today: TODAY, runId: RUN_ID },
    );

    expect(result.ok).toBe(false);
  });

  it('requires non-negative integer currentHp in EXPERT difficulty', () => {
    const missingHp = validateCreateRun(
      makeValidCreateInput({
        campaignDifficulty: 'EXPERT',
        players: [makeValidNormalPlayer({ currentHp: null })],
      }),
      { today: TODAY, runId: RUN_ID },
    );
    expect(missingHp.ok).toBe(false);

    const negativeHp = validateCreateRun(
      makeValidCreateInput({
        campaignDifficulty: 'EXPERT',
        players: [makeValidExpertPlayer({ currentHp: -1 })],
      }),
      { today: TODAY, runId: RUN_ID },
    );
    expect(negativeHp.ok).toBe(false);

    const floatHp = validateCreateRun(
      makeValidCreateInput({
        campaignDifficulty: 'EXPERT',
        players: [makeValidExpertPlayer({ currentHp: 1.5 })],
      }),
      { today: TODAY, runId: RUN_ID },
    );
    expect(floatHp.ok).toBe(false);
  });

  it('requires currentHp to be null in NORMAL difficulty', () => {
    const result = validateCreateRun(
      makeValidCreateInput({
        campaignDifficulty: 'NORMAL',
        players: [makeValidNormalPlayer({ currentHp: 10 })],
      }),
      { today: TODAY, runId: RUN_ID },
    );

    expect(result.ok).toBe(false);
  });

  it('rejects empty or duplicate scenario keys', () => {
    const empty = validateCreateRun(makeValidCreateInput({ scenarioKeys: [] }), { today: TODAY, runId: RUN_ID });
    expect(empty.ok).toBe(false);

    const duplicates = validateCreateRun(makeValidCreateInput({ scenarioKeys: ['scenario1', 'scenario1'] }), {
      today: TODAY,
      runId: RUN_ID,
    });
    expect(duplicates.ok).toBe(false);
  });

  it('initializes first scenario as CURRENT and remaining as PENDING', () => {
    const result = validateCreateRun(makeValidCreateInput({ scenarioKeys: ['scenario1', 'scenario2', 'scenario3'] }), {
      today: TODAY,
      runId: RUN_ID,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.scenarios).toEqual({
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
    });
  });

  it('collects all validation violations without throwing', () => {
    const result = validateCreateRun(
      {
        campaignId: '',
        startDate: 'bad-date',
        playerCount: 2,
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'NORMAL',
        players: [makeValidNormalPlayer({ playerName: '', heroeId: '', heroeName: '', aspect: 'X' as never, currentHp: null })],
        scenarioKeys: [],
      },
      { today: TODAY, runId: RUN_ID },
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThan(3);
  });
});
