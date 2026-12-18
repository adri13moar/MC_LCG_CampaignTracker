import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createRun } from '../domain/lifecycle';
import { TODAY, makeValidCreateInput, makeValidNormalPlayer, makeValidRun } from '../domain/test-fixtures';
import { CAMPAIGN_002_SCENARIO_KEYS } from '../../campaign-002/domain/scenarios';
import { CAMPAIGN_003_SCENARIO_KEYS } from '../../campaign-003/domain/scenarios';
import { readCampaign003Flag } from '../../campaign-003/domain/flags';
import { CAMPAIGN_005_SCENARIO_KEYS } from '../../campaign-005/domain/scenarios';
import { readScenarioDefeats, readRoleUpgradesForScenario } from '../../campaign-005/domain/run-fields';
import { CAMPAIGN_006_SCENARIO_KEYS } from '../../campaign-006/domain/catalogs';
import { CAMPAIGN_008_SCENARIO_KEYS } from '../../campaign-008/domain/catalogs';
import { CAMPAIGN_010_SCENARIO_KEYS } from '../../campaign-010/domain/catalogs';
import { readMoleTruth, readRemainingSecrets, readRevealedEvidence } from '../../campaign-008/domain/run-fields';
import {
  readDefeatedMarauders,
  readHopeDamage,
  readMarauderScenario2,
  readPlayerSideSchemes,
  readSavedMorlocks,
} from '../../campaign-006/domain/run-fields';
import {
  readCardsInCollection,
  readEarnedUnits,
  readEliminatedPlayers,
  readEvasionCounters,
  readGalacticArtifacts,
  readHeadhunterDefeated,
  readPowerGemControl,
  readPurchasedMarketCards,
} from '../../campaign-002/domain/run-fields';
import { IndexedDbRunRepository } from './indexeddb-run-repository';
import { IndexedDbRunIdCounterStore } from './indexeddb-run-id-counter';
import { CURRENT_STORAGE_VERSION, STORE_NAME, openDatabase } from './indexeddb-migrations';
import type { RunRepository } from './run-repository';

let databaseCounter = 0;
let databaseName: string;

beforeEach(() => {
  databaseCounter += 1;
  databaseName = `mc-lcg-creation-integration-${databaseCounter}`;
});

function createRepository(name = databaseName): IndexedDbRunRepository {
  return new IndexedDbRunRepository({ indexedDb: indexedDB, name });
}

function createCounters(name = databaseName): IndexedDbRunIdCounterStore {
  return new IndexedDbRunIdCounterStore({ indexedDb: indexedDB, name });
}

describe('create -> immediate persistence (SC-009)', () => {
  it('persists a validated run in IndexedDB immediately and is visible from a fresh adapter', async () => {
    const repository = createRepository();
    const created = await createRun(repository, makeValidCreateInput(), {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('001-SMPP-LEADERSHIP-001');
    expect(created.players[0]).not.toHaveProperty('aspect');
    expect(created.players[0].aspects).toEqual(['LEADERSHIP']);
    await expect(repository.get(created.runId)).resolves.toEqual(created);
    await expect(createRepository().get(created.runId)).resolves.toEqual(created);
  });

  it('creates the current storage version with the runs object store', async () => {
    const repository = createRepository();
    await createRun(repository, makeValidCreateInput(), { today: TODAY, counters: createCounters() });

    const database = await openDatabase(indexedDB, databaseName, CURRENT_STORAGE_VERSION);
    expect(database.version).toBe(CURRENT_STORAGE_VERSION);
    expect(database.objectStoreNames.contains(STORE_NAME)).toBe(true);
    database.close();
  });

  it('does not persist anything when creation input is invalid', async () => {
    const repository = createRepository();
    const invalid = makeValidCreateInput({ startDate: '2026-12-01' });

    await expect(
      createRun(repository, invalid, { today: TODAY, counters: createCounters() }),
    ).rejects.toThrow();
    await expect(repository.getAll()).resolves.toEqual([]);
  });

  it('does not consume a sequence when creation input is invalid', async () => {
    const repository = createRepository();
    const invalid = makeValidCreateInput({ startDate: '2026-12-01' });

    await expect(
      createRun(repository, invalid, { today: TODAY, counters: createCounters() }),
    ).rejects.toThrow();

    const created = await createRun(repository, makeValidCreateInput(), {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('001-SMPP-LEADERSHIP-001');
  });

  it('persists the reserved counter so a fresh counter store allocates the next sequence', async () => {
    const repository = createRepository();

    const first = await createRun(repository, makeValidCreateInput(), {
      today: TODAY,
      counters: createCounters(),
    });
    const second = await createRun(repository, makeValidCreateInput(), {
      today: TODAY,
      counters: createCounters(),
    });

    expect(first.runId).toBe('001-SMPP-LEADERSHIP-001');
    expect(second.runId).toBe('001-SMPP-LEADERSHIP-002');
    await expect(createRepository().getAll()).resolves.toHaveLength(2);
  });

  it('reports no success and persists nothing when storage rejects the write', async () => {
    const idbRepository = createRepository();
    const failingPut = vi.fn(async () => {
      throw new Error('storage full');
    });
    const failingRepository: RunRepository = {
      get: (id) => idbRepository.get(id),
      getAll: () => idbRepository.getAll(),
      put: failingPut,
      delete: (id) => idbRepository.delete(id),
    };

    await expect(
      createRun(failingRepository, makeValidCreateInput(), { today: TODAY, counters: createCounters() }),
    ).rejects.toThrow('storage full');
    expect(failingPut).toHaveBeenCalledTimes(1);
    await expect(idbRepository.getAll()).resolves.toEqual([]);
  });

  it('does not reuse a sequence when a failed write leaves a gap', async () => {
    const idbRepository = createRepository();
    const failingPut = vi.fn(async () => {
      throw new Error('storage full');
    });
    const failingRepository: RunRepository = {
      get: (id) => idbRepository.get(id),
      getAll: () => idbRepository.getAll(),
      put: failingPut,
      delete: (id) => idbRepository.delete(id),
    };

    await expect(
      createRun(failingRepository, makeValidCreateInput(), { today: TODAY, counters: createCounters() }),
    ).rejects.toThrow('storage full');

    const created = await createRun(createRepository(), makeValidCreateInput(), {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('001-SMPP-LEADERSHIP-002');
    await expect(idbRepository.getAll()).resolves.toEqual([created]);
  });

  it('reports no success when a retryable write keeps failing', async () => {
    const idbRepository = createRepository();
    const transient = Object.assign(new Error('aborted'), { name: 'AbortError' });
    const failingPut = vi.fn(async () => {
      throw transient;
    });
    const failingRepository: RunRepository = {
      get: (id) => idbRepository.get(id),
      getAll: () => idbRepository.getAll(),
      put: failingPut,
      delete: (id) => idbRepository.delete(id),
    };

    const run = makeValidRun();
    await expect(
      createRun(failingRepository, makeValidCreateInput(), { today: TODAY, counters: createCounters() }),
    ).rejects.toThrow('aborted');
    await expect(idbRepository.get(run.runId)).resolves.toBeUndefined();
    await expect(idbRepository.getAll()).resolves.toEqual([]);
  });
});

describe('hero aspect exceptions creation', () => {
  it('persists Adam Warlock with empty aspects and a MULTIASPECT run id', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      players: [
        makeValidNormalPlayer({
          heroeId: 'ADWA',
          heroeName: 'Adam Warlock',
          aspects: [],
        }),
      ],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('001-ADWA-MULTIASPECT-001');
    expect(created.players[0].aspects).toEqual([]);
    expect(created.players[0]).not.toHaveProperty('aspect');
    await expect(repository.get(created.runId)).resolves.toEqual(created);
    await expect(createRepository().get(created.runId)).resolves.toEqual(created);
  });

  it('persists Spiderwoman with two aspects and a MULTIASPECT run id', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      players: [
        makeValidNormalPlayer({
          heroeId: 'SPWO',
          heroeName: 'Spiderwoman',
          aspects: ['LEADERSHIP', 'JUSTICE'],
        }),
      ],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('001-SPWO-MULTIASPECT-001');
    expect(created.players[0].aspects).toEqual(['LEADERSHIP', 'JUSTICE']);
    expect(created.players[0]).not.toHaveProperty('aspect');
    await expect(repository.get(created.runId)).resolves.toEqual(created);
    await expect(createRepository().get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 002 creation', () => {
  it('creates a run with five scenarios, a canonical identifier and documented defaults', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '002',
      scenarioKeys: [...CAMPAIGN_002_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('002-SMPP-LEADERSHIP-001');
    expect(Object.keys(created.scenarios)).toEqual([...CAMPAIGN_002_SCENARIO_KEYS]);
    expect(CAMPAIGN_002_SCENARIO_KEYS.map((key) => created.scenarios[key].status)).toEqual([
      'CURRENT',
      'PENDING',
      'PENDING',
      'PENDING',
      'PENDING',
    ]);
    expect(readEarnedUnits(created.scenarios.scenario1)).toBe(0);
    expect(readHeadhunterDefeated(created.scenarios.scenario1)).toBe(false);
    expect(readEvasionCounters(created.scenarios.scenario4)).toBeNull();
    expect(readEliminatedPlayers(created.scenarios.scenario1, created.playerCount)).toEqual([]);
    expect(readPurchasedMarketCards(created.players[0])).toEqual([]);
    expect(readCardsInCollection(created)).toEqual([]);
    expect(readGalacticArtifacts(created)).toEqual([]);
    expect(readPowerGemControl(created)).toBeNull();
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 003 creation', () => {
  it('creates a run with five scenarios, a canonical identifier and absent flags', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '003',
      scenarioKeys: [...CAMPAIGN_003_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('003-SMPP-LEADERSHIP-001');
    expect(Object.keys(created.scenarios)).toEqual([...CAMPAIGN_003_SCENARIO_KEYS]);
    expect(CAMPAIGN_003_SCENARIO_KEYS.map((key) => created.scenarios[key].status)).toEqual([
      'CURRENT',
      'PENDING',
      'PENDING',
      'PENDING',
      'PENDING',
    ]);
    expect(created.scenarios.scenario1.hasCosmoBeenAdded).toBeUndefined();
    expect(readCampaign003Flag(created.scenarios.scenario1, 'hasCosmoBeenAdded')).toBe(false);
    expect(created.scenarios.scenario5.hasCosmoBeenAdded).toBeUndefined();
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 005 creation', () => {
  it('creates a run with five scenarios, a canonical identifier and empty role fields', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '005',
      scenarioKeys: [...CAMPAIGN_005_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('005-SMPP-LEADERSHIP-001');
    expect(Object.keys(created.scenarios)).toEqual([...CAMPAIGN_005_SCENARIO_KEYS]);
    expect(CAMPAIGN_005_SCENARIO_KEYS.map((key) => created.scenarios[key].status)).toEqual([
      'CURRENT',
      'PENDING',
      'PENDING',
      'PENDING',
      'PENDING',
    ]);
    expect(created.players[0].role).toBeUndefined();
    expect(created.players[0].roleUpgradesUsed).toBeUndefined();
    expect(readRoleUpgradesForScenario(created.players[0], 1)).toEqual([]);
    expect(readScenarioDefeats(created).scaredPoliceDefeated).toBe(false);
    expect(created.futurePastEncounterDeck).toBeUndefined();
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 006 creation', () => {
  it('creates a run with five scenarios, a canonical identifier and empty 006 fields', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '006',
      scenarioKeys: [...CAMPAIGN_006_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('006-SMPP-LEADERSHIP-001');
    expect(Object.keys(created.scenarios)).toEqual([...CAMPAIGN_006_SCENARIO_KEYS]);
    expect(CAMPAIGN_006_SCENARIO_KEYS.map((key) => created.scenarios[key].status)).toEqual([
      'CURRENT',
      'PENDING',
      'PENDING',
      'PENDING',
      'PENDING',
    ]);
    expect(readDefeatedMarauders(created)).toEqual([]);
    expect(readMarauderScenario2(created)).toBeNull();
    expect(readSavedMorlocks(created)).toBeNull();
    expect(readHopeDamage(created, 3)).toBe(0);
    expect(readHopeDamage(created, 4)).toBe(0);
    expect(readPlayerSideSchemes(created)).toHaveLength(6);
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 008 creation', () => {
  it('creates a run with the hidden mole truth, initial evidence and secrets', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '008',
      scenarioKeys: [...CAMPAIGN_008_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
      random: () => 0,
    });

    expect(created.runId).toBe('008-SMPP-LEADERSHIP-001');
    expect(readMoleTruth(created)).toEqual({
      means: 'EVD-001',
      motive: 'EVD-004',
      opportunity: 'EVD-007',
    });
    expect(created.moleRevealed).toBe(false);
    expect(readRevealedEvidence(created, 1)).toBeNull();
    expect(readRemainingSecrets(created, 1)).toEqual({
      medicalDirector: 2,
      surveillanceDirector: 2,
      operationsDirector: 2,
    });
    expect(created.scenarios.scenario5.guessedMole).toBeNull();
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });
});

describe('campaign 010 creation', () => {
  it('creates a run with the chosen villain mode and a NONE scenario grid', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '010',
      scenarioKeys: [...CAMPAIGN_010_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
      campaignOptions: { villainMode: 'RANDOM' },
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.runId).toBe('010-SMPP-LEADERSHIP-001');
    expect(created.villainMode).toBe('RANDOM');
    expect(created.kingpin).toEqual({ isDefeated: false });
    expect(created.removedCards).toEqual([]);
    expect(created.trustEstablished).toBe(false);
    expect(created.maryDefeated).toBe(false);
    expect(created.scenarios.scenario205).toMatchObject({
      scenarioId: 205,
      isCompleted: false,
      assignedVillain: null,
      attemptState: 'NONE',
    });
    expect(created.scenarios.scenario209).toMatchObject({
      scenarioId: 209,
      isCompleted: false,
      assignedVillain: null,
      attemptState: 'NONE',
    });
    await expect(repository.get(created.runId)).resolves.toEqual(created);
  });

  it('defaults the villain mode to ORDER', async () => {
    const repository = createRepository();
    const input = makeValidCreateInput({
      campaignId: '010',
      scenarioKeys: [...CAMPAIGN_010_SCENARIO_KEYS],
      players: [makeValidNormalPlayer()],
    });

    const created = await createRun(repository, input, {
      today: TODAY,
      counters: createCounters(),
    });

    expect(created.villainMode).toBe('ORDER');
  });
});
