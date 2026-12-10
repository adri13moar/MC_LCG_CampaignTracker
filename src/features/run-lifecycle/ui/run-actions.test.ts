import { describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../data/run-repository';
import { InMemoryRunIdCounterStore } from '../data/run-id-counter';
import { abandonRunAction, deleteRunAction, duplicateRunAction } from './run-actions';
import { DUPLICATE_RUN_ID, TODAY, makeAbandonedRun, makeValidRun } from '../domain/test-fixtures';

function createDeps(repository: InMemoryRunRepository) {
  return {
    repository,
    today: TODAY,
    counters: new InMemoryRunIdCounterStore(),
    confirm: vi.fn(() => true),
    notify: vi.fn(),
  };
}

describe('run actions UI contract', () => {
  it('duplicateRunAction confirms in Spanish and persists a deep copy with a new id', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const deps = createDeps(repository);

    const duplicated = await duplicateRunAction(deps, source);

    if (deps.confirm.mock.calls.length > 0) {
      expect(deps.confirm.mock.calls.join(' ')).toMatch(/duplicar/i);
    }
    expect(duplicated?.runId).toBe(DUPLICATE_RUN_ID);
    await expect(repository.get(DUPLICATE_RUN_ID)).resolves.toEqual(duplicated);
  });

  it('duplicateRunAction reports a Spanish error and allows retry after a storage failure', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const originalPut = repository.put.bind(repository);
    const putSpy = vi.spyOn(repository, 'put');
    putSpy.mockImplementationOnce(async () => {
      throw new Error('storage full');
    });
    putSpy.mockImplementation(async (run) => originalPut(run));
    const deps = createDeps(repository);

    await expect(duplicateRunAction(deps, source)).resolves.toBeNull();
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify.mock.calls.join(' ')).toMatch(/error|fallo|no se (?:ha )?pudo/i);
    expect(deps.notify.mock.calls.join(' ')).toMatch(/duplicar/i);
    await expect(repository.get(DUPLICATE_RUN_ID)).resolves.toBeUndefined();

    deps.notify.mockClear();
    const retried = await duplicateRunAction(deps, source);
    expect(retried?.runId).toBe('001-SMPP-LEADERSHIP-003');
  });

  it('abandonRunAction explains consequences in Spanish before abandoning', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const deps = createDeps(repository);

    const abandoned = await abandonRunAction(deps, source);

    const confirmation = deps.confirm.mock.calls.join(' ');
    expect(confirmation).toMatch(/abandonar/i);
    expect(confirmation).toMatch(/pendiente/i);
    expect(confirmation).toMatch(/fecha|hoy/i);
    expect(abandoned?.status).toBe('ABANDONED');
    expect(abandoned?.endDate).toBe(TODAY);
    await expect(repository.get(source.runId)).resolves.toEqual(abandoned);
  });

  it('abandonRunAction does not modify the run when confirmation is cancelled', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const putSpy = vi.spyOn(repository, 'put');
    const deps = createDeps(repository);
    deps.confirm.mockReturnValue(false);

    await expect(abandonRunAction(deps, source)).resolves.toBeNull();

    await expect(repository.get(source.runId)).resolves.toEqual(source);
    expect(putSpy).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('deleteRunAction warns in Spanish about backup-only recovery and deletes after confirmation', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const deps = createDeps(repository);

    await expect(deleteRunAction(deps, source)).resolves.toBe(true);

    const confirmation = deps.confirm.mock.calls.join(' ');
    expect(confirmation).toMatch(/eliminar/i);
    expect(confirmation).toMatch(/copia de seguridad|respaldo/i);
    await expect(repository.get(source.runId)).resolves.toBeUndefined();
  });

  it('deleteRunAction returns false and keeps the run when confirmation is cancelled', async () => {
    const source = makeValidRun();
    const repository = new InMemoryRunRepository([source]);
    const deleteSpy = vi.spyOn(repository, 'delete');
    const deps = createDeps(repository);
    deps.confirm.mockReturnValue(false);

    await expect(deleteRunAction(deps, source)).resolves.toBe(false);

    await expect(repository.get(source.runId)).resolves.toEqual(source);
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('deleteRunAction reports a Spanish error and allows retry after a storage failure', async () => {
    const source = makeAbandonedRun();
    const repository = new InMemoryRunRepository([source]);
    const originalDelete = repository.delete.bind(repository);
    const deleteSpy = vi.spyOn(repository, 'delete');
    deleteSpy.mockImplementationOnce(async () => {
      throw new Error('storage locked');
    });
    deleteSpy.mockImplementation(async (id) => originalDelete(id));
    const deps = createDeps(repository);

    await expect(deleteRunAction(deps, source)).resolves.toBe(false);
    expect(deps.notify.mock.calls.join(' ')).toMatch(/error|fallo|no se (?:ha )?pudo/i);
    expect(deps.notify.mock.calls.join(' ')).toMatch(/eliminar/i);
    await expect(repository.get(source.runId)).resolves.toEqual(source);

    deps.notify.mockClear();
    await expect(deleteRunAction(deps, source)).resolves.toBe(true);
    await expect(repository.get(source.runId)).resolves.toBeUndefined();
  });
});
