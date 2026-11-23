/**
 * Development-only campaign-001 runs for functional review. Builders are pure;
 * `ensureSeedRun` is the only function that touches a repository and never
 * overwrites an existing run ID.
 */
import type { RunRepository } from '../features/run-lifecycle/data/run-repository';
import type {
  CampaignRun,
  PlayerData,
  ScenarioEntry,
} from '../features/run-lifecycle/domain/campaign-run';
import type { UpgradeDraftState } from '../features/campaign-001/domain/run-fields';

export const SEED_RUN_IDS = {
  DRAFT: '001-DEV-DRAFT',
  ALLIES: '001-DEV-ALLIES',
  REVERSION: '001-DEV-REVERSION',
  TERMINAL: '001-DEV-TERMINAL',
} as const;

export type SeedRunId = (typeof SEED_RUN_IDS)[keyof typeof SEED_RUN_IDS];

const ALL_SEED_RUN_IDS: readonly SeedRunId[] = Object.values(SEED_RUN_IDS);
export const DEFAULT_SEED_RUN_ID: SeedRunId = SEED_RUN_IDS.DRAFT;

export function seedRunIds(): readonly SeedRunId[] {
  return ALL_SEED_RUN_IDS;
}

export function isSeedRunId(value: string): value is SeedRunId {
  return ALL_SEED_RUN_IDS.some((candidate) => candidate === value);
}

function makePlayers(): PlayerData[] {
  return [
    {
      playerNumber: 1,
      playerName: 'Ana',
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspect: 'LEADERSHIP',
      currentHp: 6,
    },
    {
      playerNumber: 2,
      playerName: 'Luis',
      heroeId: 'IRMN',
      heroeName: 'Iron Man',
      aspect: 'AGGRESSION',
      currentHp: 9,
    },
  ];
}

function makeBaseRun(runId: SeedRunId, today: string, scenarios: Record<string, ScenarioEntry>): CampaignRun {
  return {
    runId,
    campaignId: '001',
    status: 'IN_PROGRESS',
    startDate: today,
    endDate: null,
    playerCount: 2,
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: makePlayers(),
    scenarios,
    notes: 'Partida de desarrollo para revisar la interfaz.',
  };
}

function makeDraft(kind: 'TECH' | 'BASIC'): UpgradeDraftState {
  return {
    kind,
    turnOrder: [1, 2],
    resolutions: {
      1: { status: 'UNRESOLVED' },
      2: { status: 'UNRESOLVED' },
    },
    finalized: false,
  };
}

function makeFinalizedBasicDraft(): UpgradeDraftState {
  return {
    kind: 'BASIC',
    turnOrder: [1, 2],
    resolutions: {
      1: { status: 'SELECTED', value: 'ATTACK' },
      2: { status: 'SELECTED', value: 'THWART' },
    },
    finalized: true,
  };
}

function buildDraftRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, {
    scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'], endingHp: { 1: 6, 2: 9 } },
    scenario2: { status: 'CURRENT', delayCountersOnMainScheme: 2 },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  });
  run.players[0].obligations = ['ZOLA_ALGORITHM'];
  run.players[1].obligations = [];
  run.drafts = { techUpgrade: makeDraft('TECH') };
  return run;
}

function buildAlliesRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, {
    scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'] },
    scenario2: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 3 },
    scenario3: { status: 'CURRENT', rescuedAlliesCount: 2 },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  });
  run.players[0].techUpgrade = 'LASER_CANNON';
  run.players[1].techUpgrade = 'TACTICAL_SCANNER';
  run.players[0].basicUpgrade = { type: 'ATTACK', tier: 'BASIC' };
  run.players[1].basicUpgrade = { type: 'THWART', tier: 'BASIC' };
  run.players[0].rescuedAlly = ['ELEKTRA'];
  run.players[1].rescuedAlly = [];
  run.players[1].obligations = ['MARTIAL_LAW'];
  return run;
}

function buildReversionRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, {
    scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['ENERGY_SHIELD'] },
    scenario2: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 4 },
    scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 1 },
    scenario4: {
      status: 'SUCCESSFUL',
      hydraPrisonDefeated: false,
      playersEndedInHeroMode: [1, 2],
      playersEngagedWithEnemy: [1],
      alliesRemovedFromCampaign: ['ELEKTRA'],
    },
    scenario5: { status: 'CURRENT' },
  });
  run.players[0].techUpgrade = 'LASER_CANNON';
  run.players[1].techUpgrade = 'TACTICAL_SCANNER';
  run.players[0].basicUpgrade = { type: 'ATTACK', tier: 'BASIC' };
  run.players[1].basicUpgrade = { type: 'THWART', tier: 'BASIC' };
  run.players[0].rescuedAlly = ['ELEKTRA'];
  run.players[0].obligations = ['ZOLA_ALGORITHM', 'MEDICAL_EMERGENCY'];
  run.players[1].obligations = ['MARTIAL_LAW'];
  run.drafts = { basicUpgrade: makeFinalizedBasicDraft() };
  return run;
}

function buildTerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, {
    scenario1: { status: 'SUCCESSFUL', experimentalWeaponsAdded: ['LASER_RIFLE'] },
    scenario2: { status: 'SUCCESSFUL', delayCountersOnMainScheme: 5 },
    scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 1 },
    scenario4: {
      status: 'SUCCESSFUL',
      hydraPrisonDefeated: true,
      playersEndedInHeroMode: [1, 2],
      playersEngagedWithEnemy: [1],
    },
    scenario5: { status: 'SUCCESSFUL' },
  });
  run.status = 'COMPLETED';
  run.endDate = today;
  run.players[0].techUpgrade = 'LASER_CANNON';
  run.players[1].techUpgrade = 'TACTICAL_SCANNER';
  run.players[0].basicUpgrade = { type: 'ATTACK', tier: 'IMPROVED' };
  run.players[1].basicUpgrade = { type: 'THWART', tier: 'BASIC' };
  run.players[0].rescuedAlly = ['ELEKTRA'];
  run.players[0].obligations = ['ZOLA_ALGORITHM'];
  return run;
}

export function buildSeedRun(runId: SeedRunId, today: string): CampaignRun {
  switch (runId) {
    case SEED_RUN_IDS.DRAFT:
      return buildDraftRun(runId, today);
    case SEED_RUN_IDS.ALLIES:
      return buildAlliesRun(runId, today);
    case SEED_RUN_IDS.REVERSION:
      return buildReversionRun(runId, today);
    case SEED_RUN_IDS.TERMINAL:
      return buildTerminalRun(runId, today);
    default:
      throw new Error('Unknown seed run ID.');
  }
}

export async function ensureSeedRun(
  repository: RunRepository,
  runId: string,
  today: string,
): Promise<CampaignRun> {
  const existing = await repository.get(runId);
  if (existing !== undefined) return existing;
  if (!isSeedRunId(runId)) throw new Error('Unknown seed run ID.');

  const seeded = buildSeedRun(runId, today);
  await repository.put(seeded);
  return seeded;
}
