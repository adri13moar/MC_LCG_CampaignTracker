import type { ImportOutcome } from '../domain/backup';
import { exportBackup, importBackup } from '../domain/backup';
import type { DecodeFailure } from '../data/backup-codec';
import type { RunIdCounterStore } from '../data/run-id-counter';
import type { RunRepository } from '../data/run-repository';

export interface BackupActionDeps {
  repository: RunRepository;
  knownCampaignIds: readonly string[];
  counters: RunIdCounterStore;
  notify: (message: string) => void;
}

const IMPORT_ERRORS: Record<DecodeFailure, string> = {
  INVALID_JSON: 'El archivo de copia de seguridad no contiene JSON válido.',
  INVALID_FORMAT: 'El archivo no es una copia de seguridad de Marvel Champions.',
  UNSUPPORTED_VERSION: 'La versión del archivo de copia de seguridad no es compatible.',
  INVALID_STRUCTURE: 'La estructura del archivo de copia de seguridad no es válida.',
};

export async function exportBackupAction(deps: BackupActionDeps): Promise<string> {
  const runs = await deps.repository.getAll();
  const backup = exportBackup(runs);
  deps.notify(`Se ha exportado una copia de seguridad con ${runs.length} partida(s).`);
  return backup;
}

export async function importBackupAction(
  deps: BackupActionDeps,
  backupText: string,
): Promise<ImportOutcome> {
  const localRuns = await deps.repository.getAll();
  const { runs, outcome } = importBackup(localRuns, backupText, deps.knownCampaignIds);

  if (outcome.error) {
    deps.notify(IMPORT_ERRORS[outcome.error]);
    return outcome;
  }

  const localRunIds = new Set(localRuns.map((run) => run.runId));
  for (const run of runs) {
    if (!localRunIds.has(run.runId)) {
      await deps.repository.put(run);
    }
  }

  const merged = await deps.repository.getAll();
  await deps.counters.observe(merged.map((run) => run.runId));

  const { imported, ignored, discarded } = outcome.result;
  deps.notify(`Importación completada: ${imported} importadas, ${ignored} ignoradas y ${discarded} descartadas.`);
  return outcome;
}
