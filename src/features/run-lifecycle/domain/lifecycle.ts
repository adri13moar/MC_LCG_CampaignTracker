import type { CampaignRun, CampaignStatus, CreateRunInput, HeroAspect } from './campaign-run';
import { collectCreateRunErrors, validateCreateRun } from './campaign-run';
import { formatRunId, type RunIdAspect } from './run-id';
import { MULTIASPECT_TAG } from './hero-aspect-policy';
import { initializeCampaignRun } from '../../campaign-registry/domain/campaign-initializers';
import type { RunIdCounterStore } from '../data/run-id-counter';
import type { RunRepository } from '../data/run-repository';

export interface RunContext {
  today: string;
  counters: RunIdCounterStore;
  random?: () => number;
}

const TERMINAL_STATUSES: readonly CampaignStatus[] = ['COMPLETED', 'ABANDONED', 'LOST'];

function isTerminalStatus(status: CampaignStatus): boolean {
  return TERMINAL_STATUSES.some((candidate) => candidate === status);
}

function lastScenarioKey(scenarios: CampaignRun['scenarios']): string | undefined {
  const keys = Object.keys(scenarios);
  return keys[keys.length - 1];
}

function firstNonSuccessfulKey(scenarios: CampaignRun['scenarios']): string | undefined {
  return Object.keys(scenarios).find((key) => scenarios[key].status !== 'SUCCESSFUL');
}

function resolveRunIdAspect(aspects: readonly HeroAspect[]): RunIdAspect {
  return aspects.length === 1 ? aspects[0] : MULTIASPECT_TAG.id;
}

async function observeStoredRunIds(
  repository: RunRepository,
  counters: RunIdCounterStore,
  extraRunIds: readonly string[] = [],
): Promise<void> {
  const stored = await repository.getAll();
  await counters.observe([...stored.map((run) => run.runId), ...extraRunIds]);
}

export async function createRun(
  repository: RunRepository,
  input: CreateRunInput,
  context: RunContext,
): Promise<CampaignRun> {
  const initialErrors = collectCreateRunErrors(input, { today: context.today });
  if (initialErrors.length > 0) {
    throw new Error(initialErrors.join(' '));
  }

  const [firstPlayer] = input.players;
  if (firstPlayer === undefined) {
    throw new Error('La partida necesita al menos un jugador.');
  }

  await observeStoredRunIds(repository, context.counters);

  const aspect = resolveRunIdAspect(firstPlayer.aspects);
  const sequence = await context.counters.reserve(
    input.campaignId,
    firstPlayer.heroeId,
    aspect,
  );
  const runId = formatRunId({
    campaignId: input.campaignId,
    heroeId: firstPlayer.heroeId,
    aspect,
    sequence,
  });

  const existing = await repository.get(runId);
  if (existing !== undefined) {
    throw new Error(`Ya existe una partida con el identificador ${runId}.`);
  }

  const validation = validateCreateRun(input, { today: context.today, runId });
  if (!validation.ok) {
    throw new Error(validation.errors.join(' '));
  }

  const initialized = initializeCampaignRun(input.campaignId, validation.value, {
    random: context.random,
    campaignOptions: input.campaignOptions,
  });
  await repository.put(initialized);
  return initialized;
}

export function cancelCreate(): null {
  return null;
}

export function enterRun(run: CampaignRun): { run: CampaignRun; readOnly: boolean } {
  return { run, readOnly: run.status !== 'IN_PROGRESS' };
}

export async function duplicateRun(
  repository: RunRepository,
  run: CampaignRun,
  context: RunContext,
): Promise<CampaignRun> {
  const [firstPlayer] = run.players;
  if (firstPlayer === undefined) {
    throw new Error('No se puede duplicar una partida sin jugadores.');
  }

  await observeStoredRunIds(repository, context.counters, [run.runId]);

  const aspect = resolveRunIdAspect(firstPlayer.aspects);
  const sequence = await context.counters.reserve(
    run.campaignId,
    firstPlayer.heroeId,
    aspect,
  );
  const runId = formatRunId({
    campaignId: run.campaignId,
    heroeId: firstPlayer.heroeId,
    aspect,
    sequence,
  });

  const existing = await repository.get(runId);
  if (existing !== undefined) {
    throw new Error(`Ya existe una partida con el identificador ${runId}.`);
  }

  const duplicated = structuredClone(run);
  duplicated.runId = runId;
  duplicated.startDate = context.today;

  await repository.put(duplicated);
  return duplicated;
}

export async function abandonRun(
  repository: RunRepository,
  run: CampaignRun,
  today: string,
): Promise<CampaignRun> {
  const abandoned = structuredClone(run);
  abandoned.status = 'ABANDONED';
  abandoned.endDate = today;

  for (const key of Object.keys(abandoned.scenarios)) {
    if (abandoned.scenarios[key].status !== 'SUCCESSFUL') {
      abandoned.scenarios[key] = { status: 'PENDING' };
    }
  }

  await repository.put(abandoned);
  return abandoned;
}

export async function changeStatus(
  repository: RunRepository,
  run: CampaignRun,
  next: CampaignStatus,
  today: string,
): Promise<CampaignRun> {
  if (run.status === 'IN_PROGRESS' && next === 'ABANDONED') {
    return abandonRun(repository, run, today);
  }

  if (!isTerminalStatus(run.status) || next !== 'IN_PROGRESS') {
    throw new Error(`No se permite cambiar el estado de ${run.status} a ${next}.`);
  }

  const reopened = structuredClone(run);
  reopened.status = 'IN_PROGRESS';
  reopened.endDate = null;

  if (run.status === 'ABANDONED') {
    const key = firstNonSuccessfulKey(reopened.scenarios);
    if (key !== undefined) {
      reopened.scenarios[key] = { ...reopened.scenarios[key], status: 'CURRENT' };
    }
  } else {
    const key = lastScenarioKey(reopened.scenarios);
    if (key !== undefined) {
      reopened.scenarios[key] = { ...reopened.scenarios[key], status: 'CURRENT' };
    }
  }

  await repository.put(reopened);
  return reopened;
}

export async function deleteRun(repository: RunRepository, runId: string): Promise<void> {
  await repository.delete(runId);
}
