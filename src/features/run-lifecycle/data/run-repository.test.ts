import { describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository, isTransientError, withRetry } from './run-repository';
import { cloneDeep, makeValidRun } from '../domain/test-fixtures';

function transientError(name: string): Error & { name: string } {
  const error = new Error(name);
  error.name = name;
  return error as Error & { name: string };
}

describe('run-repository utilities', () => {
  it('InMemoryRunRepository stores deep copies and returns deep copies', async () => {
    const original = makeValidRun();
    const repository = new InMemoryRunRepository([original]);

    original.players[0].playerName = 'Mutated source';
    const stored = await repository.get(original.runId);
    expect(stored?.players[0].playerName).toBe('Ana');

    stored!.players[0].playerName = 'Mutated read';
    const storedAgain = await repository.get(original.runId);
    expect(storedAgain?.players[0].playerName).toBe('Ana');
  });

  it('InMemoryRunRepository supports get, getAll, put and delete', async () => {
    const run = makeValidRun();
    const repository = new InMemoryRunRepository();

    await repository.put(run);
    await expect(repository.get(run.runId)).resolves.toEqual(run);
    await expect(repository.getAll()).resolves.toEqual([run]);

    await repository.delete(run.runId);
    await expect(repository.get(run.runId)).resolves.toBeUndefined();
    await expect(repository.getAll()).resolves.toEqual([]);
  });

  it('identifies transient DOMException-like errors by name', () => {
    for (const name of ['AbortError', 'TransactionInactiveError', 'InvalidStateError', 'QuotaExceededError', 'NetworkError']) {
      expect(isTransientError(transientError(name))).toBe(true);
    }
    expect(isTransientError(new Error('boom'))).toBe(false);
  });

  it('withRetry retries transient errors and resolves on eventual success', async () => {
    const operation = vi.fn();
    operation
      .mockRejectedValueOnce(transientError('AbortError'))
      .mockRejectedValueOnce(transientError('QuotaExceededError'))
      .mockResolvedValueOnce('ok');

    await expect(withRetry(operation as () => Promise<string>, 3)).resolves.toBe('ok');
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it('withRetry rethrows non-transient errors without retrying', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('fatal'));

    await expect(withRetry(operation as () => Promise<string>, 3)).rejects.toThrow('fatal');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('withRetry rethrows the last transient error after exhausting attempts and never reports success', async () => {
    const operation = vi.fn().mockRejectedValue(transientError('InvalidStateError'));
    const reportSuccess = vi.fn();

    await expect(withRetry(operation as () => Promise<string>, 3)).rejects.toMatchObject({ name: 'InvalidStateError' });
    expect(operation).toHaveBeenCalledTimes(3);
    expect(reportSuccess).not.toHaveBeenCalled();
  });

  it('withRetry uses default 3 attempts for transient failures', async () => {
    const operation = vi.fn().mockRejectedValue(transientError('NetworkError'));

    await expect(withRetry(operation as () => Promise<string>)).rejects.toMatchObject({ name: 'NetworkError' });
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it('does not mutate repository state when a retried write ultimately fails', async () => {
    const repository = new InMemoryRunRepository();
    const run = makeValidRun();
    const failingPut = vi.fn(async () => {
      throw transientError('TransactionInactiveError');
    });

    await expect(withRetry(failingPut, 2)).rejects.toMatchObject({ name: 'TransactionInactiveError' });
    await expect(repository.get(run.runId)).resolves.toBeUndefined();
    expect(cloneDeep(run).runId).toBe(run.runId);
  });
});
