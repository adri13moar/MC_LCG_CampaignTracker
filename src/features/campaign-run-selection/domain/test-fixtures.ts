import type { CampaignRun, HeroAspect, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';

export const SELECTION_CAMPAIGN_ID = '001';
export const OTHER_CAMPAIGN_ID = '002';

export const EARLY_START_DATE = '2026-11-05';
export const MID_START_DATE = '2026-11-12';
export const LATE_START_DATE = '2026-11-20';
export const MISSING_PLAYER_START_DATE = '2026-11-01';

export const SORTABLE_RUN_IDS = {
  earlyLeadership: '001-SMPP-LEADERSHIP-001',
  lateJustice: '001-CAAM-JUSTICE-001',
  midProtection: '001-IRMA-PROTECTION-001',
  earlyLeadershipTie: '001-SMPP-LEADERSHIP-002',
  latePool: '001-THOR-POOL-001',
  lateAggression: '001-HULK-AGGRESSION-001',
  midJusticeTie: '001-CAAM-JUSTICE-002',
  missingPlayers: '001-EMPTY-001',
} as const;

export const OTHER_CAMPAIGN_RUN_ID = '002-BLPA-JUSTICE-001';

type RunOverrides = Partial<CampaignRun>;

interface FirstPlayerSpec {
  runId: string;
  playerCount: number;
  startDate: string;
  heroeId: string;
  heroeName: string;
  aspects: HeroAspect[];
}

const FILLER_PLAYERS: readonly Omit<PlayerData, 'playerNumber'>[] = [
  {
    playerName: 'Bea',
    heroeId: 'WOLV',
    heroeName: 'Wolverine',
    aspects: ['AGGRESSION'],
    currentHp: null,
  },
  {
    playerName: 'Cid',
    heroeId: 'VENO',
    heroeName: 'Venom',
    aspects: ['JUSTICE'],
    currentHp: null,
  },
  {
    playerName: 'Dee',
    heroeId: 'SCAR',
    heroeName: 'Scarlet Witch',
    aspects: ['PROTECTION'],
    currentHp: null,
  },
];

function makePlayer(
  playerNumber: number,
  heroeId: string,
  heroeName: string,
  aspects: HeroAspect[],
  playerName = 'Ana',
): PlayerData {
  return {
    playerNumber,
    playerName,
    heroeId,
    heroeName,
    aspects,
    currentHp: null,
  };
}

export function makeRunWithFirstPlayer(
  spec: FirstPlayerSpec,
  overrides: RunOverrides = {},
): CampaignRun {
  const players: PlayerData[] = [
    makePlayer(1, spec.heroeId, spec.heroeName, spec.aspects),
  ];

  for (let index = 1; index < spec.playerCount; index += 1) {
    const filler = FILLER_PLAYERS[index - 1];
    if (filler !== undefined) {
      players.push({ ...filler, playerNumber: index + 1 });
    }
  }

  return makeValidRun({
    runId: spec.runId,
    campaignId: SELECTION_CAMPAIGN_ID,
    status: 'IN_PROGRESS',
    startDate: spec.startDate,
    endDate: null,
    playerCount: spec.playerCount,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players,
    ...overrides,
  });
}

export function makeTwoPlayerRun(overrides: RunOverrides = {}): CampaignRun {
  return makeRunWithFirstPlayer(
    {
      runId: SORTABLE_RUN_IDS.earlyLeadership,
      playerCount: 2,
      startDate: EARLY_START_DATE,
      heroeId: 'SMPP',
      heroeName: 'Spider-Man',
      aspects: ['LEADERSHIP'],
    },
    overrides,
  );
}

export function makeNoPlayerRun(overrides: RunOverrides = {}): CampaignRun {
  return makeValidRun({
    runId: SORTABLE_RUN_IDS.missingPlayers,
    campaignId: SELECTION_CAMPAIGN_ID,
    status: 'IN_PROGRESS',
    startDate: MISSING_PLAYER_START_DATE,
    endDate: null,
    playerCount: 0,
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    players: [],
    ...overrides,
  });
}

export function makeSortableRuns(): CampaignRun[] {
  return [
    makeTwoPlayerRun(),
    makeRunWithFirstPlayer({
      runId: SORTABLE_RUN_IDS.lateJustice,
      playerCount: 4,
      startDate: LATE_START_DATE,
      heroeId: 'CAAM',
      heroeName: 'Captain America',
      aspects: ['JUSTICE'],
    }),
    makeRunWithFirstPlayer({
      runId: SORTABLE_RUN_IDS.midProtection,
      playerCount: 1,
      startDate: MID_START_DATE,
      heroeId: 'IRMA',
      heroeName: 'Iron Man',
      aspects: ['PROTECTION'],
    }),
    makeTwoPlayerRun({ runId: SORTABLE_RUN_IDS.earlyLeadershipTie }),
    makeRunWithFirstPlayer({
      runId: SORTABLE_RUN_IDS.latePool,
      playerCount: 3,
      startDate: '2026-11-18',
      heroeId: 'THOR',
      heroeName: 'Thor',
      aspects: ['POOL'],
    }),
    makeRunWithFirstPlayer({
      runId: SORTABLE_RUN_IDS.lateAggression,
      playerCount: 4,
      startDate: LATE_START_DATE,
      heroeId: 'HULK',
      heroeName: 'Hulk',
      aspects: ['AGGRESSION'],
    }),
    makeRunWithFirstPlayer({
      runId: SORTABLE_RUN_IDS.midJusticeTie,
      playerCount: 1,
      startDate: MID_START_DATE,
      heroeId: 'CAAM',
      heroeName: 'Captain America',
      aspects: ['JUSTICE'],
    }),
    makeNoPlayerRun(),
  ];
}

export function makeOtherCampaignRun(): CampaignRun {
  return makeRunWithFirstPlayer(
    {
      runId: OTHER_CAMPAIGN_RUN_ID,
      playerCount: 1,
      startDate: LATE_START_DATE,
      heroeId: 'BLPA',
      heroeName: 'Black Panther',
      aspects: ['JUSTICE'],
    },
    { campaignId: OTHER_CAMPAIGN_ID },
  );
}

export function makeMixedCampaignRuns(): CampaignRun[] {
  const runs = makeSortableRuns();
  runs.splice(1, 0, makeOtherCampaignRun());
  return runs;
}

export function makeRunsForCampaign(campaignId: string): CampaignRun[] {
  return makeMixedCampaignRuns().filter((run) => run.campaignId === campaignId);
}
