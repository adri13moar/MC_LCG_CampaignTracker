import { describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../data/run-repository';
import type { CampaignRun } from './campaign-run';
import {
  abandonRun,
  cancelCreate,
  changeStatus,
  createRun,
  deleteRun,
  duplicateRun,
  enterRun,
} from './lifecycle';
import {
  DUPLICATE_RUN_ID,
  NEW_RUN_ID,
  TODAY,
  cloneDeep,
  makeAbandonedRun,
  makeCompletedRun,
  makeLostRun,
  makeValidCreateInput,
  makeValidRun,
} from './test-fixtures';

describe('lifecycle domain', () => {
  it('createRun persists only validated data and returns it', async () => {
    const repository = new InMemoryRunRepository();
    const run = await createRun(repository, makeValidCreateInput(), { today: TODAY, newRunId: NEW_RUN_ID });

    expect(run.runId).toBe(NEW_RUN_ID);
    expect(run.status).toBe('IN_PROGRESS');
    expect(run.endDate).toBeNull();
    await expect(repository.get(NEW_RUN_ID)).resolves.toEqual(run);
    await expect(repository.getAll()).resolves.toHaveLength(1);
  });

  it('createRun throws with joined validation errors and does not persist invalid input', async () => {
    const repository = new InMemoryRunRepository();
    const invalid = makeValidCreateInput({ campaignId: '', startDate: 'bad-date', scenarioKeys: [] });

    await expect(createRun(repository, invalid, { today: TODAY, newRunId: NEW_RUN_ID })).rejects.toThrow();
    await expect(repository.getAll()).resolves.toEqual([]);
  });

  it('cancelCreate returns null and never touches a repository', async () => {
    const repository = new InMemoryRunRepository();
    const before = cloneDeep(await repository.getAll());

    const result = cancelCreate();

    expect(result).toBeNull();
    await expect(repository.getAll()).resolves.toEqual(before);
  });

  it('enterRun returns the same run unchanged and readOnly for non-IN_PROGRESS runs', () => {
    const inProgress = makeValidRun();
    const completed = makeCompletedRun();
    const abandoned = makeAbandonedRun();
    const lost = makeLostRun();

    expect(enterRun(inProgress)).toEqual({ run: inProgress, readOnly: false });
    expect(enterRun(completed)).toEqual({ run: completed, readOnly: true });
    expect(enterRun(abandoned)).toEqual({ run: abandoned, readOnly: true });
    expect(enterRun(lost)).toEqual({ run: lost, readOnly: true });
  });

  it('duplicateRun preserves additive campaign 001 data without sharing references', async () => {
    const source = {
      ...makeValidRun(),
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          currentHp: 10,
          obligations: ['ZOLA_ALGORITHM'],
          techUpgrade: 'LASER_CANNON',
          basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
          rescuedAlly: ['SHANG_CHI'],
        },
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
      },
    } as CampaignRun;
    const repository = new InMemoryRunRepository([source]);

    const duplicated = await duplicateRun(repository, source, { today: TODAY, newRunId: DUPLICATE_RUN_ID });

    expect(duplicated.players[0]).toEqual(source.players[0]);
    expect(duplicated.drafts).toEqual(source.drafts);
    expect(duplicated.scenarios.scenario1).toEqual(source.scenarios.scenario1);
    expect(duplicated.players[0]).not.toBe(source.players[0]);
    expect(duplicated.players[0]).not.toEqual({});
  });

  it('duplicateRun deep-copies source data, preserves status/endDate, and sets new id and start date', async () => {
    const source = makeCompletedRun({
      runId: '001-SMPP-LEADERSHIP-001',
      endDate: '2026-11-10',
      players: [
        {
          playerNumber: 1,
          playerName: 'Ana',
          heroeId: 'SMPP',
          heroeName: 'Spider-Man',
          aspect: 'LEADERSHIP',
          currentHp: 7,
        },
      ],
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', endingHp: { 1: 8 }, custom: { note: 'kept' } },
        scenario2: { status: 'SUCCESSFUL', endingHp: { 1: 7 } },
      },
    });
    const repository = new InMemoryRunRepository([source]);

    const duplicated = await duplicateRun(repository, source, { today: TODAY, newRunId: DUPLICATE_RUN_ID });
    const persistedAtCreation = cloneDeep(duplicated);

    expect(duplicated.runId).toBe(DUPLICATE_RUN_ID);
    expect(duplicated.startDate).toBe(TODAY);
    expect(duplicated.status).toBe(source.status);
    expect(duplicated.endDate).toBe(source.endDate);
    expect(duplicated.campaignId).toBe(source.campaignId);
    expect(duplicated.players).toEqual(source.players);
    expect(duplicated.scenarios).toEqual(source.scenarios);

    duplicated.scenarios.scenario1.custom = { note: 'changed' };
    duplicated.players[0].playerName = 'Luis';
    expect(source.scenarios.scenario1.custom).toEqual({ note: 'kept' });
    expect(source.players[0].playerName).toBe('Ana');

    await expect(repository.get(source.runId)).resolves.toEqual(source);
    await expect(repository.get(duplicated.runId)).resolves.toEqual(persistedAtCreation);
  });

  it('abandonRun sets ABANDONED, endDate today, and resets non-successful scenarios to PENDING without endingHp', async () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL', endingHp: { 1: 9 } },
        scenario2: { status: 'CURRENT', endingHp: { 1: 7 }, custom: 'value' },
        scenario3: { status: 'FAILED', endingHp: { 1: 3 } },
      },
    });
    const repository = new InMemoryRunRepository([run]);

    const abandoned = await abandonRun(repository, run, TODAY);

    expect(abandoned.status).toBe('ABANDONED');
    expect(abandoned.endDate).toBe(TODAY);
    expect(abandoned.scenarios.scenario1).toEqual({ status: 'SUCCESSFUL', endingHp: { 1: 9 } });
    expect(abandoned.scenarios.scenario2.status).toBe('PENDING');
    expect(abandoned.scenarios.scenario2.endingHp).toBeUndefined();
    expect(abandoned.scenarios.scenario3.status).toBe('PENDING');
    expect(abandoned.scenarios.scenario3.endingHp).toBeUndefined();
    await expect(repository.get(run.runId)).resolves.toEqual(abandoned);
  });

  it('changeStatus rejects transitions to the same status', async () => {
    const repository = new InMemoryRunRepository([makeValidRun()]);
    await expect(changeStatus(repository, makeValidRun(), 'IN_PROGRESS', TODAY)).rejects.toThrow();
  });

  it('changeStatus rejects direct transitions from IN_PROGRESS to COMPLETED or LOST', async () => {
    const repository = new InMemoryRunRepository([makeValidRun()]);

    await expect(changeStatus(repository, makeValidRun(), 'COMPLETED', TODAY)).rejects.toThrow();
    await expect(changeStatus(repository, makeValidRun(), 'LOST', TODAY)).rejects.toThrow();
  });

  it('changeStatus to ABANDONED delegates to abandonment rules', async () => {
    const run = makeValidRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'CURRENT', endingHp: { 1: 5 } },
      },
    });
    const repository = new InMemoryRunRepository([run]);

    const abandoned = await changeStatus(repository, run, 'ABANDONED', TODAY);

    expect(abandoned.status).toBe('ABANDONED');
    expect(abandoned.endDate).toBe(TODAY);
    expect(abandoned.scenarios.scenario2.status).toBe('PENDING');
    expect(abandoned.scenarios.scenario2.endingHp).toBeUndefined();
  });

  it('reopens COMPLETED run to IN_PROGRESS by clearing endDate and setting last scenario CURRENT', async () => {
    const run = makeCompletedRun();
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', TODAY);

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(reopened.scenarios.scenario2.status).toBe('CURRENT');
  });

  it('reopens LOST run to IN_PROGRESS by clearing endDate and setting last scenario CURRENT', async () => {
    const run = makeLostRun();
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', TODAY);

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.scenarios.scenario2.status).toBe('CURRENT');
  });

  it('reopens ABANDONED run to IN_PROGRESS by clearing endDate and setting first non-successful scenario CURRENT', async () => {
    const run = makeAbandonedRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
      },
    });
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', TODAY);

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.scenarios.scenario2.status).toBe('CURRENT');
    expect(reopened.scenarios.scenario3.status).toBe('PENDING');
  });

  it('reopens fully successful ABANDONED run without changing scenario statuses', async () => {
    const run = makeAbandonedRun({
      scenarios: {
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
      },
    });
    const repository = new InMemoryRunRepository([run]);

    const reopened = await changeStatus(repository, run, 'IN_PROGRESS', TODAY);

    expect(reopened.status).toBe('IN_PROGRESS');
    expect(reopened.endDate).toBeNull();
    expect(reopened.scenarios).toEqual({
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
    });
  });

  it('deleteRun removes the run by id', async () => {
    const run = makeValidRun();
    const repository = new InMemoryRunRepository([run]);
    const putSpy = vi.spyOn(repository, 'put');

    await deleteRun(repository, run.runId);

    await expect(repository.get(run.runId)).resolves.toBeUndefined();
    await expect(repository.getAll()).resolves.toEqual([]);
    expect(putSpy).not.toHaveBeenCalled();
  });
});
