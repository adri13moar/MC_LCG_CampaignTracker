import type { CampaignRun, CreateRunInput, HeroAspect, PlayerData, ScenarioEntry } from './campaign-run';

export const TODAY = '2026-11-20';
export const NEW_RUN_ID = '001-SMPP-LEADERSHIP-001';
export const DUPLICATE_RUN_ID = '001-SMPP-LEADERSHIP-002';
export const EXPORTED_AT = '2026-11-20T12:00:00.000Z';

export const KNOWN_CAMPAIGN_IDS = ['001', '002'] as const;

type PlayerInput = Omit<PlayerData, 'playerNumber'>;

export function makeValidNormalPlayer(overrides: Partial<PlayerInput> = {}): PlayerInput {
  return {
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...overrides,
  };
}

export function makeValidExpertPlayer(overrides: Partial<PlayerInput> = {}): PlayerInput {
  return {
    playerName: 'Ana',
    heroeId: 'SMPP',
    heroeName: 'Spider-Man',
    aspects: ['LEADERSHIP'],
    currentHp: 10,
    ...overrides,
  };
}

export function makeValidCreateInput(overrides: Partial<CreateRunInput> = {}): CreateRunInput {
  return {
    campaignId: '001',
    startDate: TODAY,
    playerCount: 1,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [makeValidNormalPlayer()],
    scenarioKeys: ['scenario1', 'scenario2'],
    ...overrides,
  };
}

type RunOverrides = Partial<Omit<CampaignRun, 'scenarios'>> & {
  scenarios?: Record<string, ScenarioEntry>;
};

export function makeValidRun(overrides: RunOverrides = {}): CampaignRun {
  return {
    runId: NEW_RUN_ID,
    campaignId: '001',
    status: 'IN_PROGRESS',
    startDate: TODAY,
    endDate: null,
    playerCount: 1,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [
      {
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'SMPP',
        heroeName: 'Spider-Man',
        aspects: ['LEADERSHIP'],
        currentHp: null,
      },
    ],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
    },
    ...overrides,
  };
}

export function makeCompletedRun(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    status: 'COMPLETED',
    endDate: '2026-11-19',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'SUCCESSFUL' },
    },
    ...overrides,
  });
}

export function makeAbandonedRun(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    status: 'ABANDONED',
    endDate: '2026-11-19',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'PENDING' },
    },
    ...overrides,
  });
}

export function makeLostRun(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    status: 'LOST',
    endDate: '2026-11-19',
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'FAILED' },
    },
    ...overrides,
  });
}

export function invalidAspect(): HeroAspect {
  return 'UNKNOWN' as HeroAspect;
}

export function cloneDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
