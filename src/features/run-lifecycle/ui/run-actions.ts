import type { CampaignRun } from '../domain/campaign-run';
import { abandonRun, deleteRun, duplicateRun } from '../domain/lifecycle';
import type { RunIdCounterStore } from '../data/run-id-counter';
import type { RunRepository } from '../data/run-repository';

export interface RunActionDeps {
  repository: RunRepository;
  today: string;
  counters: RunIdCounterStore;
  confirm: (message: string) => boolean;
  notify: (message: string) => void;
}

const DUPLICATE_CONFIRMATION =
  '¿Seguro que quieres duplicar la partida? Se creará una copia con un identificador nuevo y la fecha de hoy como inicio.';

const ABANDON_CONFIRMATION =
  '¿Seguro que quieres abandonar la partida? Los escenarios no superados pasarán a "Pendiente" y la fecha de finalización se fijará a hoy.';

const DELETE_CONFIRMATION =
  '¿Seguro que quieres eliminar la partida? Esta acción no se puede deshacer y solo podrás recuperarla desde una copia de seguridad.';

export async function duplicateRunAction(
  deps: RunActionDeps,
  run: CampaignRun,
): Promise<CampaignRun | null> {
  if (!deps.confirm(DUPLICATE_CONFIRMATION)) {
    return null;
  }

  try {
    return await duplicateRun(deps.repository, run, {
      today: deps.today,
      counters: deps.counters,
    });
  } catch {
    deps.notify('No se pudo duplicar la partida. Inténtalo de nuevo.');
    return null;
  }
}

export async function abandonRunAction(
  deps: RunActionDeps,
  run: CampaignRun,
): Promise<CampaignRun | null> {
  if (!deps.confirm(ABANDON_CONFIRMATION)) {
    return null;
  }

  try {
    return await abandonRun(deps.repository, run, deps.today);
  } catch {
    deps.notify('No se pudo abandonar la partida. Inténtalo de nuevo.');
    return null;
  }
}

export async function deleteRunAction(deps: RunActionDeps, run: CampaignRun): Promise<boolean> {
  if (!deps.confirm(DELETE_CONFIRMATION)) {
    return false;
  }

  try {
    await deleteRun(deps.repository, run.runId);
    return true;
  } catch {
    deps.notify('No se pudo eliminar la partida. Inténtalo de nuevo.');
    return false;
  }
}
