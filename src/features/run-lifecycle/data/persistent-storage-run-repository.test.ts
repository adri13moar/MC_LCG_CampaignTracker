import { describe, expect, it, vi } from 'vitest';

import { makeValidRun } from '../domain/test-fixtures';
import { InMemoryRunRepository } from './run-repository';
import { persistentStorageRunRepository } from './persistent-storage-run-repository';

describe('persistentStorageRunRepository', () => {
  it('triggers once after a successful put without awaiting the callback', async () => {
    const inner = new InMemoryRunRepository();
    let resolveTrigger: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      resolveTrigger = resolve;
    });
    const trigger = vi.fn(() => pending);
    const repository = persistentStorageRunRepository(inner, trigger);
    const run = makeValidRun();

    await repository.put(run);

    expect(trigger).toHaveBeenCalledTimes(1);
    expect(await inner.get(run.runId)).toEqual(run);
    resolveTrigger?.();
    await pending;
    expect(trigger).toHaveBeenCalledTimes(1);
  });

  it('does not reject put when the trigger callback rejects', async () => {
    const trigger = vi.fn(async () => {
      throw new Error('trigger failed');
    });
    const repository = persistentStorageRunRepository(new InMemoryRunRepository(), trigger);

    await expect(repository.put(makeValidRun())).resolves.toBeUndefined();
    expect(trigger).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });

  it('does not reject put when the trigger callback throws synchronously', async () => {
    const trigger = vi.fn(() => {
      throw new Error('trigger failed synchronously');
    });
    const repository = persistentStorageRunRepository(new InMemoryRunRepository(), trigger);

    await expect(repository.put(makeValidRun())).resolves.toBeUndefined();
    expect(trigger).toHaveBeenCalledTimes(1);
  });

  it('does not trigger when the inner put fails', async () => {
    const inner = new InMemoryRunRepository();
    vi.spyOn(inner, 'put').mockRejectedValueOnce(new Error('write failed'));
    const trigger = vi.fn(async () => undefined);
    const repository = persistentStorageRunRepository(inner, trigger);

    await expect(repository.put(makeValidRun())).rejects.toThrow('write failed');
    expect(trigger).not.toHaveBeenCalled();
  });

  it('passes get, getAll and delete through and never triggers on delete', async () => {
    const run = makeValidRun();
    const inner = new InMemoryRunRepository([run]);
    const get = vi.spyOn(inner, 'get');
    const getAll = vi.spyOn(inner, 'getAll');
    const remove = vi.spyOn(inner, 'delete');
    const trigger = vi.fn(async () => undefined);
    const repository = persistentStorageRunRepository(inner, trigger);

    expect(await repository.get(run.runId)).toEqual(run);
    expect(await repository.getAll()).toEqual([run]);
    await repository.delete(run.runId);

    expect(get).toHaveBeenCalledWith(run.runId);
    expect(getAll).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(run.runId);
    expect(await repository.get(run.runId)).toBeUndefined();
    expect(await repository.getAll()).toEqual([]);
    expect(trigger).not.toHaveBeenCalled();
  });
});
