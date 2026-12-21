import { describe, expect, it } from 'vitest';

import type { CampaignRun } from './campaign-run';
import {
  BACKUP_FORMAT,
  CURRENT_SCHEMA_VERSION,
  decodeBackup,
  encodeBackup,
  isValidRun,
} from './backup-codec';
import { exportBackup, importBackup, mergeRuns } from './backup';
import { CURRENT_STORAGE_VERSION } from '../data/indexeddb-migrations';
import { EXPORTED_AT, KNOWN_CAMPAIGN_IDS, cloneDeep, makeValidRun } from './test-fixtures';

function makeAspectPlayer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    playerNumber: 1,
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...overrides,
  };
}

function makeV2Run(overrides: Record<string, unknown> = {}): CampaignRun {
  const base = makeValidRun();
  return {
    ...base,
    ...overrides,
    players: overrides.players ?? [makeAspectPlayer()],
  } as unknown as CampaignRun;
}

function makeLegacyPlayer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    playerNumber: 1,
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspect: 'LEADERSHIP',
    currentHp: null,
    ...overrides,
  };
}

function makeLegacyRun(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const base = makeValidRun();
  return {
    ...base,
    ...overrides,
    players: overrides.players ?? [makeLegacyPlayer()],
  };
}

describe('backup-codec', () => {
  it('uses backup schema version 2', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(2);
  });

  it('keeps the IndexedDB storage version at 4', () => {
    expect(CURRENT_STORAGE_VERSION).toBe(4);
  });

  it('round-trips endingAspects snapshots in a v2 backup', () => {
    const run = makeV2Run({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [makeAspectPlayer({ currentHp: 10 })],
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          endingHp: { 1: 10 },
          endingAspects: { 1: ['LEADERSHIP'] },
        },
        scenario2: { status: 'CURRENT' },
      },
    });

    const decoded = decodeBackup(encodeBackup([run], EXPORTED_AT));

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.envelope.schemaVersion).toBe(2);
    expect(isValidRun(decoded.envelope.runs[0])).toBe(true);
    expect(decoded.envelope.runs[0]).toEqual(run);
  });

  it('accepts a version 2 backup whose successful scenario omits endingAspects', () => {
    const run = makeV2Run({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [makeAspectPlayer({ currentHp: 10 })],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', endingHp: { 1: 10 } },
        scenario2: { status: 'CURRENT' },
      },
    });
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [run],
    });

    const decoded = decodeBackup(text);

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.envelope.schemaVersion).toBe(2);
    expect(isValidRun(decoded.envelope.runs[0])).toBe(true);
    expect(decoded.envelope.runs[0]).toEqual(run);
  });

  it('isValidRun accepts valid endingAspects snapshots when present', () => {
    const base = makeV2Run();
    const withScenario = (endingAspects: unknown) =>
      isValidRun({
        ...base,
        scenarios: { scenario1: { status: 'SUCCESSFUL', endingAspects } },
      });

    expect(withScenario(undefined)).toBe(true);
    expect(withScenario({ 1: ['LEADERSHIP'] })).toBe(true);
    expect(withScenario({ 2: ['LEADERSHIP', 'JUSTICE'] })).toBe(true);
    expect(withScenario({ 3: [] })).toBe(true);
    expect(withScenario({ 1: ['LEADERSHIP'], 2: [], 3: ['JUSTICE'], 4: ['AGGRESSION'] })).toBe(true);
  });

  it('isValidRun rejects malformed endingAspects snapshots', () => {
    const base = makeV2Run();
    const withScenario = (endingAspects: unknown) =>
      isValidRun({
        ...base,
        scenarios: { scenario1: { status: 'SUCCESSFUL', endingAspects } },
      });

    expect(withScenario(null)).toBe(false);
    expect(withScenario('LEADERSHIP')).toBe(false);
    expect(withScenario(['LEADERSHIP'])).toBe(false);
    expect(withScenario({ 1: 'LEADERSHIP' })).toBe(false);
    expect(withScenario({ 1: null })).toBe(false);
    expect(withScenario({ 1: ['UNKNOWN'] })).toBe(false);
    expect(withScenario({ 1: [123] })).toBe(false);
    expect(withScenario({ 1: ['LEADERSHIP', 'UNKNOWN'] })).toBe(false);
    expect(withScenario({ 0: ['LEADERSHIP'] })).toBe(false);
    expect(withScenario({ 5: ['LEADERSHIP'] })).toBe(false);
    expect(withScenario({ foo: ['LEADERSHIP'] })).toBe(false);
  });

  it('importBackup discards only a run with malformed endingAspects', () => {
    const local = makeV2Run({ runId: '001-SMPP-LEADERSHIP-001' });
    const valid = makeV2Run({
      runId: '001-SMPP-LEADERSHIP-002',
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [makeAspectPlayer({ currentHp: 10 })],
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          endingHp: { 1: 10 },
          endingAspects: { 1: ['LEADERSHIP'] },
        },
      },
    });
    const malformed = makeV2Run({
      runId: '001-SMPP-LEADERSHIP-003',
      scenarios: {
        scenario1: {
          status: 'SUCCESSFUL',
          endingAspects: { 1: ['UNKNOWN'] },
        },
      },
    });
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [valid, malformed],
    });

    const imported = importBackup([local], text, KNOWN_CAMPAIGN_IDS);

    expect(imported.outcome.error).toBeUndefined();
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 1 });
    expect(imported.runs).toHaveLength(2);
    expect(imported.runs[1]).toEqual(valid);
  });

  it('encodes backup envelope with format, schema version 2, exportedAt and runs only', () => {
    const run = makeV2Run();
    const json = encodeBackup([run], EXPORTED_AT);
    const parsed = JSON.parse(json) as {
      format: string;
      schemaVersion: number;
      exportedAt: string;
      runs: Array<{ players: Array<Record<string, unknown>> }>;
    };

    expect(parsed).toEqual({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [run],
    });
    expect(parsed).not.toHaveProperty('campaigns');
    expect(parsed).not.toHaveProperty('definitions');
    expect(parsed.runs[0].players[0].aspects).toEqual(['LEADERSHIP']);
    expect(parsed.runs[0].players[0]).not.toHaveProperty('aspect');
  });

  it('decodeBackup accepts a valid v2 envelope', () => {
    const json = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [makeV2Run()],
    });

    const result = decodeBackup(json);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.envelope.schemaVersion).toBe(2);
    expect(result.envelope.runs).toHaveLength(1);
  });

  it('converts a valid v1 backup to v2-shaped runs and reports schema version 2', () => {
    const normal = makeLegacyRun({
      runId: '001-SMPP-LEADERSHIP-001',
      notes: 'legacy normal',
      players: [makeLegacyPlayer({ aspect: 'LEADERSHIP' })],
    });
    const adamWarlock = makeLegacyRun({
      runId: '001-ADWA-LEADERSHIP-002',
      notes: 'legacy adam',
      players: [
        makeLegacyPlayer({
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspect: 'LEADERSHIP',
        }),
      ],
    });
    const spiderWoman = makeLegacyRun({
      runId: '001-SPWO-JUSTICE-003',
      notes: 'legacy spiderwoman',
      players: [
        makeLegacyPlayer({
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspect: 'JUSTICE',
        }),
      ],
    });
    const json = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      runs: [normal, adamWarlock, spiderWoman],
    });

    const result = decodeBackup(json);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.envelope.schemaVersion).toBe(2);
    expect(result.envelope.runs).toHaveLength(3);

    const runs = result.envelope.runs as Array<{
      runId: string;
      notes?: string;
      players: Array<Record<string, unknown>>;
    }>;
    expect(runs[0].runId).toBe('001-SMPP-LEADERSHIP-001');
    expect(runs[0].notes).toBe('legacy normal');
    expect(runs[0].players[0].aspects).toEqual(['LEADERSHIP']);
    expect(runs[0].players[0]).not.toHaveProperty('aspect');
    expect(runs[1].players[0].aspects).toEqual([]);
    expect(runs[1].players[0]).not.toHaveProperty('aspect');
    expect(runs[2].players[0].aspects).toEqual(['JUSTICE']);
    expect(runs[2].players[0]).not.toHaveProperty('aspect');
    runs.forEach((run) => expect(isValidRun(run)).toBe(true));
  });

  it('discards invalid runs from a v1 backup without changing local runs', () => {
    const local = makeV2Run({ runId: '001-SMPP-LEADERSHIP-001', notes: 'local' });
    const before = cloneDeep(local);
    const validLegacy = makeLegacyRun({
      runId: '001-SMPP-JUSTICE-002',
      players: [makeLegacyPlayer({ aspect: 'JUSTICE' })],
    });
    const invalidLegacy = makeLegacyRun({
      runId: '001-SMPP-LEADERSHIP-003',
      players: [makeLegacyPlayer({ aspect: 'UNKNOWN' })],
    });
    const unknownCampaign = makeLegacyRun({
      runId: '999-SMPP-LEADERSHIP-004',
      campaignId: '999',
    });
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      runs: [validLegacy, invalidLegacy, { runId: 'broken' }, unknownCampaign],
    });

    const decoded = decodeBackup(text);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.envelope.schemaVersion).toBe(2);
    expect(isValidRun(decoded.envelope.runs[1])).toBe(false);
    expect(isValidRun(decoded.envelope.runs[2])).toBe(false);

    const imported = importBackup([local], text, KNOWN_CAMPAIGN_IDS);

    expect(imported.outcome.error).toBeUndefined();
    expect(imported.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 3 });
    expect(imported.runs).toHaveLength(2);
    expect(imported.runs[0]).toEqual(before);
    expect(imported.runs[1].runId).toBe('001-SMPP-JUSTICE-002');
    expect(imported.runs[1].players[0].aspects).toEqual(['JUSTICE']);
    expect(imported.runs[1].players[0]).not.toHaveProperty('aspect');
    expect(local).toEqual(before);

    const merged = mergeRuns([local], decoded.envelope.runs, KNOWN_CAMPAIGN_IDS);
    expect(merged.result).toEqual({ imported: 1, ignored: 0, discarded: 3 });
    expect(merged.runs[0]).toEqual(before);
    expect(local).toEqual(before);
  });

  it('rejects invalid JSON', () => {
    const result = decodeBackup('{not-json');
    expect(result).toEqual({ ok: false, reason: 'INVALID_JSON' });
  });

  it('rejects wrong format', () => {
    const result = decodeBackup(
      JSON.stringify({ format: 'other', schemaVersion: 2, exportedAt: EXPORTED_AT, runs: [] }),
    );
    expect(result).toEqual({ ok: false, reason: 'INVALID_FORMAT' });
  });

  it('rejects unsupported or newer schema version', () => {
    const result = decodeBackup(
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 999, exportedAt: EXPORTED_AT, runs: [] }),
    );
    expect(result).toEqual({ ok: false, reason: 'UNSUPPORTED_VERSION' });
  });

  it('rejects invalid envelope structure before any mutation', () => {
    const missingRuns = decodeBackup(JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 2, exportedAt: EXPORTED_AT }));
    expect(missingRuns).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' });

    const runsNotArray = decodeBackup(
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 2, exportedAt: EXPORTED_AT, runs: {} }),
    );
    expect(runsNotArray).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' });
  });

  it('mergeRuns ignores existing local IDs, imports new valid runs, and discards invalid/unknown/duplicate backup runs', () => {
    const local = [makeV2Run({ runId: '001-SMPP-LEADERSHIP-001' })];
    const incoming = [
      makeV2Run({ runId: '001-SMPP-LEADERSHIP-001', status: 'COMPLETED', endDate: '2026-11-19' }),
      makeV2Run({ runId: '001-SMPP-LEADERSHIP-002' }),
      makeV2Run({ runId: '001-SMPP-LEADERSHIP-002', status: 'ABANDONED', endDate: '2026-11-18' }),
      makeV2Run({ runId: '999-UNKNOWN-LEADERSHIP-001', campaignId: '999' }),
      { runId: 'broken' } as never,
    ];

    const result = mergeRuns(local, incoming, KNOWN_CAMPAIGN_IDS);

    expect(result.runs.map((run) => run.runId)).toEqual(['001-SMPP-LEADERSHIP-001', '001-SMPP-LEADERSHIP-002']);
    expect(result.runs[0]).toEqual(local[0]);
    expect(result.result).toEqual({ imported: 1, ignored: 1, discarded: 3 });
  });

  it('mergeRuns leaves local runs not present in the import untouched', () => {
    const local = [makeV2Run({ runId: '001-SMPP-LEADERSHIP-001' }), makeV2Run({ runId: '001-CAPP-JUSTICE-001' })];
    const incoming = [makeV2Run({ runId: '001-SMPP-LEADERSHIP-002' })];

    const result = mergeRuns(local, incoming, KNOWN_CAMPAIGN_IDS);

    expect(result.runs).toHaveLength(3);
    expect(result.runs).toEqual(expect.arrayContaining(local));
  });

  it('importBackup validates before mutation and returns original runs on failure', () => {
    const local = [makeV2Run()];
    const before = cloneDeep(local);

    const invalidJson = importBackup(local, '{bad', KNOWN_CAMPAIGN_IDS);
    expect(invalidJson.runs).toEqual(before);
    expect(invalidJson.outcome).toEqual({ result: { imported: 0, ignored: 0, discarded: 0 }, error: 'INVALID_JSON' });

    const wrongVersion = importBackup(
      local,
      JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 99, exportedAt: EXPORTED_AT, runs: [] }),
      KNOWN_CAMPAIGN_IDS,
    );
    expect(wrongVersion.runs).toEqual(before);
    expect(wrongVersion.outcome).toEqual({ result: { imported: 0, ignored: 0, discarded: 0 }, error: 'UNSUPPORTED_VERSION' });

    expect(local).toEqual(before);
  });

  it('importBackup merges valid runs and reports counts', () => {
    const local = [makeV2Run({ runId: '001-SMPP-LEADERSHIP-001' })];
    const incoming = makeV2Run({ runId: '001-SMPP-LEADERSHIP-002' });
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      schemaVersion: 2,
      exportedAt: EXPORTED_AT,
      runs: [incoming],
    });

    const outcome = importBackup(local, text, KNOWN_CAMPAIGN_IDS);

    expect(outcome.outcome.error).toBeUndefined();
    expect(outcome.outcome.result).toEqual({ imported: 1, ignored: 0, discarded: 0 });
    expect(outcome.runs).toHaveLength(2);
    expect(outcome.runs[1]).toEqual(incoming);
    expect(outcome.runs[1].players[0].aspects).toEqual(['LEADERSHIP']);
  });

  it('exportBackup delegates to encodeBackup', () => {
    const runs = [makeV2Run()];
    const encoded = exportBackup(runs);
    expect(JSON.parse(encoded).runs).toEqual(runs);
    expect((JSON.parse(encoded) as { schemaVersion: number }).schemaVersion).toBe(2);
  });

  it('isValidRun validates required common CampaignRun fields', () => {
    expect(isValidRun(makeV2Run())).toBe(true);
    expect(isValidRun(null)).toBe(false);
    expect(isValidRun({})).toBe(false);
    expect(isValidRun({ ...makeV2Run(), runId: '' })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), campaignId: '' })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), status: 'UNKNOWN' })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), campaignDifficulty: 'HARD' })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), scenarioDifficulty: 'HARD' })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), playerCount: 2 })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), players: null })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), scenarios: null })).toBe(false);
  });

  it('isValidRun validates v2 player aspects against the hero policy', () => {
    const base = makeV2Run();
    const withPlayer = (player: Record<string, unknown>) =>
      isValidRun({ ...base, players: [player] });
    const standard = (aspects: unknown) => withPlayer(makeAspectPlayer({ aspects }));
    const adamWarlock = (aspects: unknown) =>
      withPlayer(makeAspectPlayer({ heroeId: 'ADWA', heroeName: 'Adam Warlock', aspects }));
    const spiderWoman = (aspects: unknown) =>
      withPlayer(makeAspectPlayer({ heroeId: 'SPWO', heroeName: 'Spiderwoman', aspects }));

    // Standard hero: exactly one valid aspect.
    expect(standard(['LEADERSHIP'])).toBe(true);
    expect(standard([])).toBe(false);
    expect(standard(['LEADERSHIP', 'JUSTICE'])).toBe(false);
    expect(standard(['UNKNOWN'])).toBe(false);
    expect(standard([123])).toBe(false);

    // Adam Warlock: no aspects.
    expect(adamWarlock([])).toBe(true);
    expect(adamWarlock(['LEADERSHIP'])).toBe(false);
    expect(adamWarlock(['LEADERSHIP', 'JUSTICE'])).toBe(false);
    expect(adamWarlock(['UNKNOWN'])).toBe(false);

    // Spiderwoman: two distinct valid aspects or a legacy single valid aspect.
    expect(spiderWoman(['LEADERSHIP', 'JUSTICE'])).toBe(true);
    expect(spiderWoman(['JUSTICE'])).toBe(true);
    expect(spiderWoman([])).toBe(false);
    expect(spiderWoman(['LEADERSHIP', 'LEADERSHIP'])).toBe(false);
    expect(spiderWoman(['LEADERSHIP', 'UNKNOWN'])).toBe(false);
    expect(spiderWoman(['LEADERSHIP', 'JUSTICE', 'AGGRESSION'])).toBe(false);
    expect(spiderWoman(['UNKNOWN'])).toBe(false);
  });

  it('isValidRun rejects players that only carry the legacy aspect field', () => {
    const base = makeV2Run();
    const legacyPlayer = (heroeId: string, heroeName: string, aspect: string) => ({
      playerNumber: 1,
      playerName: 'Ana',
      heroeId,
      heroeName,
      aspect,
      currentHp: null,
    });

    expect(isValidRun({ ...base, players: [legacyPlayer('SMPP', 'Spider-Man', 'LEADERSHIP')] })).toBe(false);
    expect(isValidRun({ ...base, players: [legacyPlayer('ADWA', 'Adam Warlock', 'LEADERSHIP')] })).toBe(false);
    expect(isValidRun({ ...base, players: [legacyPlayer('SPWO', 'Spiderwoman', 'JUSTICE')] })).toBe(false);
  });

  it('isValidRun accepts optional notes up to 2000 characters', () => {
    expect(isValidRun({ ...makeV2Run(), notes: 'texto' })).toBe(true);
    expect(isValidRun({ ...makeV2Run(), notes: 'x'.repeat(2000) })).toBe(true);
    expect(isValidRun({ ...makeV2Run(), notes: undefined })).toBe(true);
    expect(isValidRun({ ...makeV2Run(), notes: 'x'.repeat(2001) })).toBe(false);
    expect(isValidRun({ ...makeV2Run(), notes: 123 })).toBe(false);
  });

  it('backup round-trip preserves campaign notes', () => {
    const run = makeV2Run({ notes: 'Notas de campaña' });
    const decoded = decodeBackup(encodeBackup([run], EXPORTED_AT));

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(isValidRun(decoded.envelope.runs[0])).toBe(true);
    expect(decoded.envelope.runs[0]).toEqual(run);
  });

  it('round-trips standardized and legacy removed-ally strings through backup encoding', () => {
    const run = makeV2Run({
      scenarios: {
        scenario4: {
          status: 'CURRENT' as const,
          hydraPrisonDefeated: false,
          alliesRemovedFromCampaign: ['Spider-Man - Elektra', 'SHANG_CHI'],
        },
      },
    });

    const decoded = decodeBackup(encodeBackup([run], EXPORTED_AT));

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.envelope.runs[0]).toEqual(run);
  });

  it('isValidRun accepts additive campaign 001 fields', () => {
    const run = makeV2Run({
      players: [
        makeAspectPlayer({
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspects: ['LEADERSHIP'],
          currentHp: 10,
          obligations: ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY'],
          techUpgrade: 'LASER_CANNON',
          basicUpgrade: { type: 'ATTACK', tier: 'IMPROVED' },
          rescuedAlly: ['SHANG_CHI'],
        }),
      ],
      drafts: {
        techUpgrade: {
          kind: 'TECH',
          turnOrder: [1],
          resolutions: { 1: { status: 'SELECTED', value: 'LASER_CANNON' } },
          finalized: true,
        },
      },
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'] },
        scenario4: {
          status: 'CURRENT',
          hydraPrisonDefeated: false,
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [],
          alliesRemovedFromCampaign: ['ELEKTRA'],
        },
      },
    });

    expect(isValidRun(run)).toBe(true);
  });

  it('isValidRun rejects invalid additive campaign 001 fields', () => {
    const base = makeV2Run();

    expect(isValidRun({ ...base, players: [{ ...base.players[0], obligations: ['UNKNOWN'] }] })).toBe(false);
    expect(
      isValidRun({
        ...base,
        players: [{ ...base.players[0], obligations: ['ZOLA_ALGORITHM', 'ZOLA_ALGORITHM'] }],
      }),
    ).toBe(false);
    expect(
      isValidRun({
        ...base,
        players: [
          {
            ...base.players[0],
            obligations: ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY', 'MARTIAL_LAW', 'ANTI_HERO_PROPAGANDA', 'ZOLA_ALGORITHM'],
          },
        ],
      }),
    ).toBe(false);
    expect(isValidRun({ ...base, players: [{ ...base.players[0], techUpgrade: 'UNKNOWN' }] })).toBe(false);
    expect(
      isValidRun({ ...base, players: [{ ...base.players[0], basicUpgrade: { type: 'ATTACK', tier: 'PERFECT' } }] }),
    ).toBe(false);
    expect(
      isValidRun({ ...base, players: [{ ...base.players[0], rescuedAlly: ['SHANG_CHI', 'SHANG_CHI'] }] }),
    ).toBe(false);
    expect(isValidRun({ ...base, scenarios: { scenario1: { status: 'CURRENT', experimentalWeaponsAdded: ['UNKNOWN'] } } })).toBe(
      false,
    );
    expect(
      isValidRun({ ...base, scenarios: { scenario4: { status: 'CURRENT', playersEndedInHeroMode: [9] } } }),
    ).toBe(false);
    expect(
      isValidRun({
        ...base,
        drafts: {
          techUpgrade: {
            kind: 'TECH',
            turnOrder: [1, 1],
            resolutions: {},
            finalized: false,
          },
        },
      }),
    ).toBe(false);
    expect(
      isValidRun({
        ...base,
        drafts: {
          basicUpgrade: {
            kind: 'BASIC',
            turnOrder: [1],
            resolutions: { 1: { status: 'SELECTED', value: 'UNKNOWN' } },
            finalized: false,
          },
        },
      }),
    ).toBe(false);
  });

  it('backup round-trip preserves additive campaign 001 fields', () => {
    const run = makeV2Run({
      players: [
        makeAspectPlayer({
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspects: ['LEADERSHIP'],
          currentHp: 10,
          obligations: ['MARTIAL_LAW'],
          techUpgrade: 'TACTICAL_SCANNER',
          basicUpgrade: { type: 'DEFENSE', tier: 'BASIC' },
          rescuedAlly: ['MOON_KNIGHT'],
        }),
      ],
      drafts: {
        basicUpgrade: {
          kind: 'BASIC',
          turnOrder: [1],
          resolutions: { 1: { status: 'SKIPPED' } },
          finalized: true,
        },
      },
      scenarios: { scenario2: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 3 } },
    });

    const decoded = decodeBackup(encodeBackup([run], EXPORTED_AT));

    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(isValidRun(decoded.envelope.runs[0])).toBe(true);
    expect(decoded.envelope.runs[0]).toEqual(run);
  });
});
