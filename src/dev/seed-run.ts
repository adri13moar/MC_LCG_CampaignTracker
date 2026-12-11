/**
 * Development-only campaign-001 and campaign-004 runs for functional review.
 * All demos start at the beginning of the campaign so the complete run flow can
 * be exercised. Builders are pure; `ensureSeedRun` is the only function that touches a
 * repository and never overwrites an existing run ID.
 */
import type { RunRepository } from '../features/run-lifecycle/data/run-repository';
import type {
  CampaignRun,
  HeroAspect,
  PlayerData,
  ScenarioEntry,
} from '../features/run-lifecycle/domain/campaign-run';
import { readSideMissions } from '../features/campaign-007/domain/run-fields';

export const SEED_RUN_IDS = {
  ONE_PLAYER: '001-DEV-ONE-PLAYER',
  FOUR_PLAYERS: '001-DEV-FOUR-PLAYERS',
  CAMPAIGN_004_ONE_PLAYER: '004-DEV-ONE-PLAYER',
  CAMPAIGN_004_FOUR_PLAYERS: '004-DEV-FOUR-PLAYERS',
  CAMPAIGN_004_REPUTATION: '004-DEV-REPUTATION',
  CAMPAIGN_002_EARLY: '002-DEV-EARLY',
  CAMPAIGN_002_EXPERT: '002-DEV-EXPERT',
  CAMPAIGN_002_TERMINAL: '002-DEV-TERMINAL',
  CAMPAIGN_003_EARLY: '003-DEV-EARLY',
  CAMPAIGN_003_MID: '003-DEV-MID',
  CAMPAIGN_003_TERMINAL: '003-DEV-TERMINAL',
  CAMPAIGN_005_EARLY: '005-DEV-EARLY',
  CAMPAIGN_005_MID: '005-DEV-MID',
  CAMPAIGN_005_TERMINAL: '005-DEV-TERMINAL',
  CAMPAIGN_006_EARLY: '006-DEV-EARLY',
  CAMPAIGN_006_MID: '006-DEV-MID',
  CAMPAIGN_006_TERMINAL: '006-DEV-TERMINAL',
  CAMPAIGN_008_EARLY: '008-DEV-EARLY',
  CAMPAIGN_008_MID: '008-DEV-MID',
  CAMPAIGN_008_TERMINAL: '008-DEV-TERMINAL',
  CAMPAIGN_010_EARLY: '010-DEV-EARLY',
  CAMPAIGN_010_MID: '010-DEV-MID',
  CAMPAIGN_010_TERMINAL: '010-DEV-TERMINAL',
  CAMPAIGN_007_EARLY: '007-DEV-EARLY',
  CAMPAIGN_007_MID: '007-DEV-MID',
  CAMPAIGN_007_TERMINAL: '007-DEV-TERMINAL',
} as const;

export type SeedRunId = (typeof SEED_RUN_IDS)[keyof typeof SEED_RUN_IDS];

const ALL_SEED_RUN_IDS: readonly SeedRunId[] = Object.values(SEED_RUN_IDS);
export const DEFAULT_SEED_RUN_ID: SeedRunId = SEED_RUN_IDS.ONE_PLAYER;

export function seedRunIds(): readonly SeedRunId[] {
  return ALL_SEED_RUN_IDS;
}

export function isSeedRunId(value: string): value is SeedRunId {
  return ALL_SEED_RUN_IDS.some((candidate) => candidate === value);
}

function makePlayer(
  playerNumber: number,
  playerName: string,
  heroeId: string,
  heroeName: string,
  aspect: HeroAspect,
  currentHp: number | null,
): PlayerData {
  return { playerNumber, playerName, heroeId, heroeName, aspect, currentHp };
}

function makeFreshScenarios(): Record<string, ScenarioEntry> {
  return {
    scenario1: { status: 'CURRENT' },
    scenario2: { status: 'PENDING' },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
}

function makeBaseRun(
  runId: SeedRunId,
  today: string,
  playerCount: number,
  campaignDifficulty: CampaignRun['campaignDifficulty'],
  scenarioDifficulty: CampaignRun['scenarioDifficulty'],
  players: PlayerData[],
  campaignId = '001',
): CampaignRun {
  return {
    runId,
    campaignId,
    status: 'IN_PROGRESS',
    startDate: today,
    endDate: null,
    playerCount,
    campaignDifficulty,
    scenarioDifficulty,
    players,
    scenarios: makeFreshScenarios(),
    notes: 'Partida de desarrollo para revisar la interfaz.',
  };
}

function buildOnePlayerRun(runId: SeedRunId, today: string): CampaignRun {
  return makeBaseRun(runId, today, 1, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
  ]);
}

function buildFourPlayerRun(runId: SeedRunId, today: string): CampaignRun {
  return makeBaseRun(runId, today, 4, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'IRMN', 'Iron Man', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'SHHU', 'Hulka', 'AGGRESSION', null),
    makePlayer(3, 'Marta', 'BPTC', "Pantera Negra (T'chala)", 'JUSTICE', null),
    makePlayer(4, 'Javier', 'CAMA', 'Capitana Marvel', 'LEADERSHIP', null),
  ]);
}

function buildCampaign004OnePlayerRun(runId: SeedRunId, today: string): CampaignRun {
  return makeBaseRun(runId, today, 1, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
  ], '004');
}

function buildCampaign004FourPlayerRun(runId: SeedRunId, today: string): CampaignRun {
  return makeBaseRun(runId, today, 4, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'IRMN', 'Iron Man', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'SHHU', 'Hulka', 'AGGRESSION', null),
    makePlayer(3, 'Marta', 'BPTC', "Pantera Negra (T'chala)", 'JUSTICE', null),
    makePlayer(4, 'Javier', 'CAMA', 'Capitana Marvel', 'LEADERSHIP', null),
  ], '004');
}

function buildCampaign004ReputationRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '004');
  const calculator = (victoryPoints: number) => ({
    victoryPoints,
    noMinionsInPlay: false,
    noSideSchemesInPlay: false,
    noMainSchemeThreat: false,
    under18AccelerationTokens: false,
    noHeroDefeated: false,
  });
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', reputationCalculator: calculator(9), communityServiceCard: '1' },
    scenario2: { status: 'SUCCESSFUL', reputationCalculator: calculator(8), communityServiceCard: '2' },
    scenario3: {
      status: 'CURRENT',
      reputationCalculator: calculator(3),
      communityServiceCard: '3',
      wakingNightmareCount: 2,
    },
    scenario4: { status: 'PENDING', lastOnesStanding: [] },
    scenario5: { status: 'PENDING' },
  };
  run.osbornTechAdded = ['1'];
  run.players[0].shieldTech = { cardId: '1', isUpgraded: true };
  run.players[0].advantageAspectCard = 'Cambio de destino';
  run.players[0].planningAheadCard = 'Preparación táctica';
  run.notes = 'Partida de desarrollo con reputación, hitos y cartas de campaña.';
  return run;
}


function buildCampaign002EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '002');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', earnedUnits: 2, headhunterDefeated: true, eliminatedPlayers: [] },
    scenario2: { status: 'CURRENT', earnedUnits: 1, headhunterDefeated: false, eliminatedPlayers: [] },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
  run.cardsInCollection = ['Carta de ejemplo'];
  run.galacticArtifacts = ['6'];
  run.players[0].purchasedMarketCards = [{ cardId: '1' }];
  run.notes = 'Partida de desarrollo con unidades, Mercado y artefactos.';
  return run;
}

function buildCampaign002ExpertRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '002');
  run.scenarios = {
    scenario1: {
      status: 'SUCCESSFUL',
      earnedUnits: 3,
      headhunterDefeated: true,
      eliminatedPlayers: [1],
    },
    scenario2: { status: 'SUCCESSFUL', earnedUnits: 2, headhunterDefeated: true },
    scenario3: { status: 'SUCCESSFUL', earnedUnits: 1, eliminatedPlayers: [] },
    scenario4: { status: 'CURRENT', earnedUnits: 0, evasionCounters: 2, eliminatedPlayers: [] },
    scenario5: { status: 'PENDING' },
  };
  run.players[0].purchasedMarketCards = [{ cardId: '5' }];
  run.players[1].purchasedMarketCards = [{ cardId: '10' }];
  run.galacticArtifacts = ['6', '7'];
  run.hasPowerGemControl = 'Iron Man';
  run.notes = 'Partida de desarrollo Experto con eliminación, unidades y Gema del Poder.';
  return run;
}

function buildCampaign002TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '002');
  run.status = 'LOST';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', earnedUnits: 2 },
    scenario2: { status: 'SUCCESSFUL', earnedUnits: 2 },
    scenario3: { status: 'SUCCESSFUL', earnedUnits: 1 },
    scenario4: { status: 'SUCCESSFUL', earnedUnits: 1, evasionCounters: 1 },
    scenario5: { status: 'FAILED' },
  };
  run.galacticArtifacts = ['6', '9'];
  run.cardsInCollection = ['Carta final'];
  run.hasPowerGemControl = 'Spiderman (Peter Parker)';
  run.notes = 'Partida de desarrollo derrotada en el escenario final.';
  return run;
}


function buildCampaign003EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '003');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
    scenario2: { status: 'CURRENT', hasShawarmaBeenAdded: true },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
  run.notes = 'Partida de desarrollo con los primeros registros de campaña.';
  return run;
}

function buildCampaign003MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '003');
  run.scenarios = {
    scenario1: {
      status: 'SUCCESSFUL',
      hasCosmoBeenAdded: true,
      hasSecurityBreachBeenAdded: true,
    },
    scenario2: {
      status: 'SUCCESSFUL',
      hasShawarmaBeenAdded: true,
      hasBlackSwanBeenAdded: false,
      isAvengersTowerDamaged: true,
    },
    scenario3: { status: 'SUCCESSFUL', hasZapBeenAdded: true, isInfinityGauntlet1BCompleted: false },
    scenario4: { status: 'CURRENT', hasNornStoneBeenAdded: true, hasOdinBeenAdded: false },
    scenario5: { status: 'PENDING' },
  };
  run.notes = 'Partida de desarrollo con registros de campaña en varios escenarios.';
  return run;
}

function buildCampaign003TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '003');
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', hasCosmoBeenAdded: true },
    scenario2: { status: 'SUCCESSFUL', hasShawarmaBeenAdded: true, isAvengersTowerDamaged: true },
    scenario3: { status: 'SUCCESSFUL', hasZapBeenAdded: true },
    scenario4: { status: 'SUCCESSFUL', hasNornStoneBeenAdded: true, hasOdinBeenAdded: true },
    scenario5: { status: 'SUCCESSFUL' },
  };
  run.notes = 'Partida de desarrollo completada; los registros siguen editables.';
  return run;
}


function buildCampaign005EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '005');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'CURRENT' },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
  run.players[0].role = 'BRAWLER';
  run.players[0].roleAspects = ['Aggression', 'Protection'];
  run.players[0].roleUpgradesUsed = { 1: [176] };
  run.players[1].role = 'DEFENDER';
  run.players[1].roleAspects = ['Justice', 'Protection'];
  run.scenarioDefeats = { scaredPoliceDefeated: true };
  run.futurePastEncounterDeck = { 1: 'NIMROD' };
  run.capturedAllies = { scenario2CapturedAllies: ['RICTOR'] };
  run.notes = 'Partida de desarrollo con roles y las primeras cartas de Futuro Pasado.';
  return run;
}

function buildCampaign005MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '005');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'SUCCESSFUL' },
    scenario4: { status: 'CURRENT' },
    scenario5: { status: 'PENDING' },
  };
  run.players[0].role = 'COMMANDER';
  run.players[0].roleAspects = ['Aggression', 'Leadership'];
  run.players[0].roleUpgradesUsed = { 1: [181], 2: [182], 3: [183] };
  run.players[1].role = 'PEACEKEEPER';
  run.players[1].roleAspects = ['Justice', 'Leadership'];
  run.scenarioDefeats = {
    scaredPoliceDefeated: true,
    enemyOfMyEnemyDefeated: true,
    locatePrisonersDefeated: true,
  };
  run.futurePastEncounterDeck = { 1: 'NIMROD', 2: 'BASTION', 3: 'NIMROD_GATE' };
  run.futurePastVictoryDisplay = { nimrodInVictoryDisplay: true };
  run.jubileeState = { scenario2InPlay: true, scenario3InPlay: true, scenario3Removed: false };
  run.capturedAllies = {
    scenario2CapturedAllies: ['CANNONBALL', 'RICTOR'],
    scenario3RemovedAllies: 'Bala de cañón',
  };
  run.notes = 'Partida de desarrollo con mejoras, Futuro Pasado y Júbilo.';
  return run;
}

function buildCampaign005TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = buildCampaign005MidRun(runId, today);
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'SUCCESSFUL' },
    scenario4: { status: 'SUCCESSFUL' },
    scenario5: { status: 'SUCCESSFUL' },
  };
  run.futurePastEncounterDeck = {
    1: 'NIMROD',
    2: 'BASTION',
    3: 'NIMROD_GATE',
    4: 'BASTIONS_MACHINATIONS',
    5: 'NANOSENTINEL_TECH',
  };
  run.futurePastVictoryDisplay = {
    nimrodInVictoryDisplay: true,
    bastionInVictoryDisplay: true,
    nanosentinelTechInVictoryDisplay: true,
  };
  run.jubileeState = { scenario2InPlay: true, scenario3Removed: true };
  run.notes = 'Partida de desarrollo completada.';
  return run;
}


function buildCampaign006EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '006');
  run.scenarios = {
    scenario1: { status: 'CURRENT' },
    scenario2: { status: 'PENDING' },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
  run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
  run.savedMorlocks = 3;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'GEAR_UP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'MISSION_PREP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PRACTICE_MANEUVERS', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PREPARE_DEFENSES', chosenScenario: null, isAchieved: false, isLocked: false },
  ];
  run.notes = 'Partida de desarrollo con los merodeadores del escenario 1.';
  return run;
}

function buildCampaign006MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '006');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'SUCCESSFUL' },
    scenario4: { status: 'CURRENT' },
    scenario5: { status: 'PENDING' },
  };
  run.defeatedMarauders = ['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA'];
  run.marauderScenario2 = 'VERTIGO';
  run.savedMorlocks = 4;
  run.hopeSummersDamageScenario3 = 2;
  run.hopeSummersDamageScenario4 = 0;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: 3, isAchieved: false, isLocked: true },
    { schemeKey: 'GEAR_UP', chosenScenario: 4, isAchieved: false, isLocked: false },
    { schemeKey: 'MISSION_PREP', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PRACTICE_MANEUVERS', chosenScenario: null, isAchieved: false, isLocked: false },
    { schemeKey: 'PREPARE_DEFENSES', chosenScenario: null, isAchieved: false, isLocked: false },
  ];
  run.notes = 'Partida de desarrollo con planes secundarios y Hope Summers.';
  return run;
}

function buildCampaign006TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = buildCampaign006MidRun(runId, today);
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'SUCCESSFUL' },
    scenario4: { status: 'SUCCESSFUL' },
    scenario5: { status: 'SUCCESSFUL' },
  };
  run.hopeSummersDamageScenario4 = 1;
  run.playerSideSchemes = [
    { schemeKey: 'GATHER_THE_TEAM', chosenScenario: 1, isAchieved: true, isLocked: false },
    { schemeKey: 'ESTABLISH_SAFE_HAVEN', chosenScenario: 2, isAchieved: true, isLocked: false },
    { schemeKey: 'GEAR_UP', chosenScenario: 3, isAchieved: true, isLocked: false },
    { schemeKey: 'MISSION_PREP', chosenScenario: 4, isAchieved: true, isLocked: false },
    { schemeKey: 'PRACTICE_MANEUVERS', chosenScenario: 4, isAchieved: true, isLocked: false },
    { schemeKey: 'PREPARE_DEFENSES', chosenScenario: 4, isAchieved: true, isLocked: false },
  ];
  run.notes = 'Partida de desarrollo completada.';
  return run;
}


function buildCampaign008EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '008');
  run.scenarios = {
    scenario1: { status: 'CURRENT' },
    scenario2: { status: 'PENDING' },
    scenario3: { status: 'PENDING' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING', guessedMole: null, neededExtraAttempts: false, assignedEvidence: [] },
  };
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: null, 2: null, 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    3: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  run.notes = 'Partida de desarrollo con la primera evidencia por revelar.';
  return run;
}

function buildCampaign008MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '008');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
    scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 2 },
    scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: false, psionicUpgrade: false, strengthUpgrade: false } },
    scenario4: { status: 'CURRENT', survivingThunderbolts: ['ATLAS'] },
    scenario5: { status: 'PENDING', guessedMole: null, neededExtraAttempts: false, assignedEvidence: [] },
  };
  run.moleTruth = { means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' };
  run.moleRevealed = false;
  run.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-005', 3: null, 4: null };
  run.remainingSecrets = {
    1: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
    2: { medicalDirector: 1, surveillanceDirector: 2, operationsDirector: 0 },
    3: { medicalDirector: 0, surveillanceDirector: 1, operationsDirector: 1 },
    4: { medicalDirector: 2, surveillanceDirector: 2, operationsDirector: 2 },
  };
  run.notes = 'Partida de desarrollo con evidencias y secretos restantes.';
  return run;
}

function buildCampaign008TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = buildCampaign008MidRun(runId, today);
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL', totalThreat: 3 },
    scenario2: { status: 'SUCCESSFUL', rescuedCaptives: 3 },
    scenario3: { status: 'SUCCESSFUL', adaptoidUpgrades: { flightUpgrade: true, sarahGarzaUpgrade: true, psionicUpgrade: false, strengthUpgrade: false } },
    scenario4: { status: 'SUCCESSFUL', survivingThunderbolts: ['ATLAS', 'MOONSTONE'] },
    scenario5: { status: 'SUCCESSFUL', guessedMole: true, neededExtraAttempts: false, assignedEvidence: ['EVD-009', 'EVD-006'] },
  };
  run.revealedEvidenceScenarios1To4 = { 1: 'EVD-002', 2: 'EVD-003', 3: 'EVD-005', 4: 'EVD-008' };
  run.moleRevealed = true;
  run.notes = 'Partida de desarrollo completada con el topo revelado.';
  return run;
}

function buildCampaign010EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '010');
  run.scenarios = {
    scenario205: { status: 'PENDING', scenarioId: 205, isCompleted: false, assignedVillain: 'HAMMERHEAD', attemptState: 'ATTEMPT_1' },
    scenario206: { status: 'PENDING', scenarioId: 206, isCompleted: false, assignedVillain: 'BULLSEYE', attemptState: 'NONE' },
    scenario207: { status: 'PENDING', scenarioId: 207, isCompleted: false, assignedVillain: null, attemptState: 'NONE' },
    scenario208: { status: 'PENDING', scenarioId: 208, isCompleted: false, assignedVillain: null, attemptState: 'NONE' },
    scenario209: { status: 'PENDING', scenarioId: 209, isCompleted: false, assignedVillain: null, attemptState: 'NONE' },
  };
  run.villainMode = 'ORDER';
  run.kingpin = { isDefeated: false };
  run.removedCards = [];
  run.trustEstablished = false;
  run.maryDefeated = false;
  run.notes = 'Partida de desarrollo con villanos asignados y el primer intento.';
  return run;
}

function buildCampaign010MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '010');
  run.scenarios = {
    scenario205: { status: 'SUCCESSFUL', scenarioId: 205, isCompleted: true, assignedVillain: 'HAMMERHEAD', attemptState: 'ATTEMPT_1' },
    scenario206: { status: 'SUCCESSFUL', scenarioId: 206, isCompleted: true, assignedVillain: 'BULLSEYE', attemptState: 'ATTEMPT_2' },
    scenario207: { status: 'PENDING', scenarioId: 207, isCompleted: false, assignedVillain: 'ELECTRO', attemptState: 'FAILED' },
    scenario208: { status: 'SUCCESSFUL', scenarioId: 208, isCompleted: true, assignedVillain: 'PURPLE_MAN', attemptState: 'ATTEMPT_1' },
    scenario209: { status: 'PENDING', scenarioId: 209, isCompleted: false, assignedVillain: 'TYPHOID_MARY', attemptState: 'NONE' },
  };
  run.villainMode = 'RANDOM';
  run.kingpin = { isDefeated: false };
  run.removedCards = [{ type: 'ALLY', name: 'Rictor' }];
  run.trustEstablished = true;
  run.maryDefeated = false;
  run.notes = 'Partida de desarrollo con un escenario fracasado y cartas eliminadas.';
  return run;
}

function buildCampaign010TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', null),
  ], '010');
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario205: { status: 'SUCCESSFUL', scenarioId: 205, isCompleted: true, assignedVillain: 'HAMMERHEAD', attemptState: 'ATTEMPT_1' },
    scenario206: { status: 'SUCCESSFUL', scenarioId: 206, isCompleted: true, assignedVillain: 'BULLSEYE', attemptState: 'ATTEMPT_2' },
    scenario207: { status: 'SUCCESSFUL', scenarioId: 207, isCompleted: true, assignedVillain: 'ELECTRO', attemptState: 'ATTEMPT_2' },
    scenario208: { status: 'SUCCESSFUL', scenarioId: 208, isCompleted: true, assignedVillain: 'PURPLE_MAN', attemptState: 'ATTEMPT_1' },
    scenario209: { status: 'SUCCESSFUL', scenarioId: 209, isCompleted: true, assignedVillain: 'TYPHOID_MARY', attemptState: 'ATTEMPT_1' },
  };
  run.villainMode = 'ORDER';
  run.kingpin = { isDefeated: true };
  run.removedCards = [
    { type: 'ALLY', name: 'Rictor' },
    { type: 'SUPPORT', name: 'Campamento base' },
  ];
  run.trustEstablished = true;
  run.maryDefeated = true;
  run.notes = 'Partida de desarrollo completada con Kingpin derrotado.';
  return run;
}

function campaign007Missions(
  assignments: Partial<Record<'SEATTLE_CORE' | 'EVACUATE' | 'SEA_WALL' | 'MISSING_MUTANTS', number | null>>,
  results: { defeated?: boolean; notDefeated?: boolean; professorDefeated?: boolean; professorNotDefeated?: boolean } = {},
): NonNullable<CampaignRun['sideMissions']> {
  const base = readSideMissions({});
  return base.map((mission) => {
    if (mission.missionKey === 'PROTECT_PROFESSOR') {
      return {
        ...mission,
        assignedScenario: 5,
        isDefeated: results.professorDefeated === true,
        isNotDefeated: results.professorNotDefeated === true,
      };
    }
    return {
      ...mission,
      assignedScenario: assignments[mission.missionKey] ?? null,
      isDefeated: results.defeated === true,
      isNotDefeated: results.notDefeated === true,
    };
  });
}

function buildCampaign007EarlyRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 1, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
  ], '007');
  run.sideMissions = campaign007Missions({ SEATTLE_CORE: 1 });
  run.overseers = {};
  run.campaignResult = null;
  run.notes = 'Partida de desarrollo con la primera misión secundaria asignada.';
  return run;
}

function buildCampaign007MidRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 2, 'EXPERT', 'EXPERT', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', 10),
    makePlayer(2, 'Luis', 'IRMN', 'Iron Man', 'JUSTICE', 10),
  ], '007');
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'CURRENT' },
    scenario4: { status: 'PENDING' },
    scenario5: { status: 'PENDING' },
  };
  run.sideMissions = campaign007Missions(
    { SEATTLE_CORE: 1, EVACUATE: 2, SEA_WALL: 3 },
    { defeated: true },
  );
  run.overseers = { MISTER_SINISTER: true, SHADOW_KING: true };
  run.campaignResult = null;
  run.notes = 'Partida de desarrollo con dos misiones secundarias resueltas.';
  return run;
}

function buildCampaign007TerminalRun(runId: SeedRunId, today: string): CampaignRun {
  const run = makeBaseRun(runId, today, 1, 'NORMAL', 'NORMAL', [
    makePlayer(1, 'Ana', 'SMPP', 'Spiderman (Peter Parker)', 'PROTECTION', null),
  ], '007');
  run.status = 'COMPLETED';
  run.endDate = today;
  run.scenarios = {
    scenario1: { status: 'SUCCESSFUL' },
    scenario2: { status: 'SUCCESSFUL' },
    scenario3: { status: 'SUCCESSFUL' },
    scenario4: { status: 'SUCCESSFUL' },
    scenario5: { status: 'SUCCESSFUL' },
  };
  run.sideMissions = campaign007Missions(
    { SEATTLE_CORE: 1, EVACUATE: 2, SEA_WALL: 3, MISSING_MUTANTS: 4 },
    { defeated: true, professorDefeated: true },
  );
  run.overseers = {
    MISTER_SINISTER: true,
    SHADOW_KING: true,
    ABYSS: true,
    SUGAR_MAN: true,
    MIKHAIL_RASPUTIN: true,
  };
  run.campaignResult = 'WIN';
  run.notes = 'Partida de desarrollo completada con el profesor a salvo.';
  return run;
}

export function buildSeedRun(runId: SeedRunId, today: string): CampaignRun {
  switch (runId) {
    case SEED_RUN_IDS.ONE_PLAYER:
      return buildOnePlayerRun(runId, today);
    case SEED_RUN_IDS.FOUR_PLAYERS:
      return buildFourPlayerRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_004_ONE_PLAYER:
      return buildCampaign004OnePlayerRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_004_FOUR_PLAYERS:
      return buildCampaign004FourPlayerRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_004_REPUTATION:
      return buildCampaign004ReputationRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_002_EARLY:
      return buildCampaign002EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_002_EXPERT:
      return buildCampaign002ExpertRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_002_TERMINAL:
      return buildCampaign002TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_003_EARLY:
      return buildCampaign003EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_003_MID:
      return buildCampaign003MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_003_TERMINAL:
      return buildCampaign003TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_005_EARLY:
      return buildCampaign005EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_005_MID:
      return buildCampaign005MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_005_TERMINAL:
      return buildCampaign005TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_006_EARLY:
      return buildCampaign006EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_006_MID:
      return buildCampaign006MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_006_TERMINAL:
      return buildCampaign006TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_008_EARLY:
      return buildCampaign008EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_008_MID:
      return buildCampaign008MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_008_TERMINAL:
      return buildCampaign008TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_010_EARLY:
      return buildCampaign010EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_010_MID:
      return buildCampaign010MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_010_TERMINAL:
      return buildCampaign010TerminalRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_007_EARLY:
      return buildCampaign007EarlyRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_007_MID:
      return buildCampaign007MidRun(runId, today);
    case SEED_RUN_IDS.CAMPAIGN_007_TERMINAL:
      return buildCampaign007TerminalRun(runId, today);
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
