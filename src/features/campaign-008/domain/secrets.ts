import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { readRemainingSecrets } from './run-fields';
import type { BoardMemberSecrets } from './run-fields';

export type SecretDirector = keyof BoardMemberSecrets;

export const SECRET_DIRECTORS: readonly SecretDirector[] = [
  'medicalDirector',
  'surveillanceDirector',
  'operationsDirector',
];

export function secretMaximum(run: CampaignRun): number {
  return run.campaignDifficulty === 'EXPERT' ? 2 : 3;
}

export function setSecret(
  run: CampaignRun,
  scenarioNumber: number,
  director: SecretDirector,
  value: number,
): CampaignRun {
  if (run.status !== 'IN_PROGRESS') return run;
  const status = run.scenarios[`scenario${scenarioNumber}`]?.status;
  if (status !== 'CURRENT' && status !== 'SUCCESSFUL') return run;

  const clamped = Math.min(secretMaximum(run), Math.max(0, Math.trunc(value)));
  const next = structuredClone(run);
  const row = readRemainingSecrets(next, scenarioNumber);
  next.remainingSecrets = {
    ...(next.remainingSecrets ?? {}),
    [scenarioNumber]: { ...row, [director]: clamped },
  };
  return next;
}

/** Full-revert secrets copy: scenario N copies N-1; scenario 1 copies the initial 2. */
export function copySecretsFromPrevious(run: CampaignRun, scenarioNumber: number): void {
  const previous =
    scenarioNumber <= 1
      ? { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 }
      : readRemainingSecrets(run, scenarioNumber - 1);
  run.remainingSecrets = { ...(run.remainingSecrets ?? {}), [scenarioNumber]: { ...previous } };
}
