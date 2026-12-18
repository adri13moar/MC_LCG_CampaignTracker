import { describe, expect, it } from 'vitest';

import { isValidAdditiveRunFields } from '../features/campaign-001/domain/run-fields';
import { isValidCampaign002Fields } from '../features/campaign-002/domain/validation';
import { isValidCampaign003Fields } from '../features/campaign-003/domain/validation';
import { isValidCampaign005Fields } from '../features/campaign-005/domain/validation';
import { isValidCampaign006Fields } from '../features/campaign-006/domain/validation';
import { isValidCampaign008Fields } from '../features/campaign-008/domain/validation';
import { isValidCampaign010Fields } from '../features/campaign-010/domain/validation';
import { computePlayerUnits } from '../features/campaign-002/domain/units';
import { scenarioInvariantHolds } from '../features/campaign-001/domain/reversion';
import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import {
  DEFAULT_SEED_RUN_ID,
  SEED_RUN_IDS,
  buildSeedRun,
  ensureSeedRun,
  isSeedRunId,
  seedRunIds,
} from './seed-run';

const TODAY = '2026-11-23';

describe('campaign 001 demo seed runs', () => {
  it('keeps two valid campaign 001 runs at the start of the campaign', () => {
    expect(seedRunIds()).toEqual([
      SEED_RUN_IDS.ONE_PLAYER,
      SEED_RUN_IDS.FOUR_PLAYERS,
      SEED_RUN_IDS.CAMPAIGN_004_ONE_PLAYER,
      SEED_RUN_IDS.CAMPAIGN_004_FOUR_PLAYERS,
      SEED_RUN_IDS.CAMPAIGN_004_REPUTATION,
      SEED_RUN_IDS.CAMPAIGN_002_EARLY,
      SEED_RUN_IDS.CAMPAIGN_002_EXPERT,
      SEED_RUN_IDS.CAMPAIGN_002_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_003_EARLY,
      SEED_RUN_IDS.CAMPAIGN_003_MID,
      SEED_RUN_IDS.CAMPAIGN_003_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_005_EARLY,
      SEED_RUN_IDS.CAMPAIGN_005_MID,
      SEED_RUN_IDS.CAMPAIGN_005_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_006_EARLY,
      SEED_RUN_IDS.CAMPAIGN_006_MID,
      SEED_RUN_IDS.CAMPAIGN_006_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_008_EARLY,
      SEED_RUN_IDS.CAMPAIGN_008_MID,
      SEED_RUN_IDS.CAMPAIGN_008_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_010_EARLY,
      SEED_RUN_IDS.CAMPAIGN_010_MID,
      SEED_RUN_IDS.CAMPAIGN_010_TERMINAL,
      SEED_RUN_IDS.CAMPAIGN_007_EARLY,
      SEED_RUN_IDS.CAMPAIGN_007_MID,
      SEED_RUN_IDS.CAMPAIGN_007_TERMINAL,
    ]);

    for (const runId of [SEED_RUN_IDS.ONE_PLAYER, SEED_RUN_IDS.FOUR_PLAYERS]) {
      const run = buildSeedRun(runId, TODAY);
      expect(run.runId).toBe(runId);
      expect(run.campaignId).toBe('001');
      expect(run.status).toBe('IN_PROGRESS');
      expect(run.startDate).toBe(TODAY);
      expect(run.endDate).toBeNull();
      expect(Object.keys(run.scenarios)).toEqual([
        'scenario1',
        'scenario2',
        'scenario3',
        'scenario4',
        'scenario5',
      ]);
      expect(run.scenarios.scenario1.status).toBe('CURRENT');
      for (const key of ['scenario2', 'scenario3', 'scenario4', 'scenario5']) {
        expect(run.scenarios[key].status).toBe('PENDING');
      }
      expect(run.drafts).toBeUndefined();
      expect(
        run.players.every(
          (player) =>
            player.obligations === undefined &&
            player.techUpgrade === undefined &&
            player.basicUpgrade === undefined &&
            player.rescuedAlly === undefined,
        ),
      ).toBe(true);
      expect(isValidAdditiveRunFields(run, run.playerCount)).toBe(true);
      expect(scenarioInvariantHolds(run)).toBe(true);
    }
  });

  it('builds the one-player Expert demo with Spiderman in Protection', () => {
    const run = buildSeedRun(SEED_RUN_IDS.ONE_PLAYER, TODAY);
    expect(run.playerCount).toBe(1);
    expect(run.campaignDifficulty).toBe('EXPERT');
    expect(run.scenarioDifficulty).toBe('EXPERT');
    expect(run.players).toEqual([
      {
        playerNumber: 1,
        playerName: 'Ana',
        heroeId: 'SMPP',
        heroeName: 'Spiderman (Peter Parker)',
        aspects: ['PROTECTION'],
        currentHp: 10,
      },
    ]);
  });

  it('builds the four-player Normal demo with the requested heroes and aspects', () => {
    const run = buildSeedRun(SEED_RUN_IDS.FOUR_PLAYERS, TODAY);
    expect(run.playerCount).toBe(4);
    expect(run.campaignDifficulty).toBe('NORMAL');
    expect(run.scenarioDifficulty).toBe('NORMAL');
    expect(run.players.map((player) => player.playerNumber)).toEqual([1, 2, 3, 4]);
    expect(
      run.players.map((player) => ({
        heroeId: player.heroeId,
        heroeName: player.heroeName,
        aspects: player.aspects,
        currentHp: player.currentHp,
      })),
    ).toEqual([
      { heroeId: 'IRMN', heroeName: 'Iron Man', aspects: ['PROTECTION'], currentHp: null },
      { heroeId: 'SHHU', heroeName: 'Hulka', aspects: ['AGGRESSION'], currentHp: null },
      {
        heroeId: 'BPTC',
        heroeName: "Pantera Negra (T'chala)",
        aspects: ['JUSTICE'],
        currentHp: null,
      },
      { heroeId: 'CAMA', heroeName: 'Capitana Marvel', aspects: ['LEADERSHIP'], currentHp: null },
    ]);
  });

  it('builds the partial campaign 004 reputation demo with derived-track assets', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_004_REPUTATION, TODAY);
    expect(run.campaignId).toBe('004');
    expect(run.playerCount).toBe(2);
    expect(run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario2.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario3.status).toBe('CURRENT');
    expect(run.scenarios.scenario1.communityServiceCard).toBe('1');
    expect(run.scenarios.scenario2.communityServiceCard).toBe('2');
    expect(run.scenarios.scenario3.wakingNightmareCount).toBe(2);
    expect(run.osbornTechAdded).toEqual(['1']);
    expect(run.players[0].shieldTech).toEqual({ cardId: '1', isUpgraded: true });
    expect(run.players[0].advantageAspectCard).toBeDefined();
    expect(run.players[0].planningAheadCard).toBeDefined();
    expect(run.players[1].shieldTech).toBeUndefined();
  });

  it('builds the campaign 002 early run with units, a purchase and an artifact', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_002_EARLY, TODAY);

    expect(run.campaignId).toBe('002');
    expect(isValidCampaign002Fields(run)).toBe(true);
    expect(run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario1.earnedUnits).toBe(2);
    expect(run.scenarios.scenario2.status).toBe('CURRENT');
    expect(run.players[0].purchasedMarketCards).toEqual([{ cardId: '1' }]);
    expect(run.galacticArtifacts).toEqual(['6']);
    expect(run.cardsInCollection).toEqual(['Carta de ejemplo']);
  });

  it('builds the campaign 002 Expert run with elimination, purchases and the Power Gem', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_002_EXPERT, TODAY);

    expect(run.campaignId).toBe('002');
    expect(run.campaignDifficulty).toBe('EXPERT');
    expect(run.scenarios.scenario4.status).toBe('CURRENT');
    expect(run.scenarios.scenario4.evasionCounters).toBe(2);
    expect(run.scenarios.scenario1.eliminatedPlayers).toEqual([1]);
    expect(run.hasPowerGemControl).toBe('Iron Man');
    expect(computePlayerUnits(run).every((units) => units.availableUnits >= 0)).toBe(true);
  });

  it('builds the terminal campaign 002 run as LOST', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_002_TERMINAL, TODAY);

    expect(run.campaignId).toBe('002');
    expect(run.status).toBe('LOST');
    expect(run.endDate).toBe(TODAY);
    expect(run.scenarios.scenario5.status).toBe('FAILED');
    expect(run.galacticArtifacts).toEqual(['6', '9']);
  });

  it('builds the campaign 003 early run with the first narrative flags', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_003_EARLY, TODAY);

    expect(run.campaignId).toBe('003');
    expect(isValidCampaign003Fields(run)).toBe(true);
    expect(run.scenarios.scenario1.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario1.hasCosmoBeenAdded).toBe(true);
    expect(run.scenarios.scenario2.status).toBe('CURRENT');
    expect(run.scenarios.scenario2.hasShawarmaBeenAdded).toBe(true);
  });

  it('builds the campaign 003 mid-campaign run with flags across scenarios', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_003_MID, TODAY);

    expect(run.campaignId).toBe('003');
    expect(run.campaignDifficulty).toBe('EXPERT');
    expect(run.scenarios.scenario3.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario3.hasZapBeenAdded).toBe(true);
    expect(run.scenarios.scenario4.status).toBe('CURRENT');
    expect(run.scenarios.scenario4.hasNornStoneBeenAdded).toBe(true);
  });

  it('builds the terminal campaign 003 run as COMPLETED with editable flags on disk', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_003_TERMINAL, TODAY);

    expect(run.campaignId).toBe('003');
    expect(run.status).toBe('COMPLETED');
    expect(run.endDate).toBe(TODAY);
    expect(run.scenarios.scenario5.status).toBe('SUCCESSFUL');
    expect(run.scenarios.scenario4.hasOdinBeenAdded).toBe(true);
  });

  it('builds the campaign 005 early run with roles and Future Past', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_005_EARLY, TODAY);

    expect(run.campaignId).toBe('005');
    expect(isValidCampaign005Fields(run)).toBe(true);
    expect(run.players.map((player) => player.role)).toEqual(['BRAWLER', 'DEFENDER']);
    expect(run.scenarioDefeats?.scaredPoliceDefeated).toBe(true);
    expect(run.futurePastEncounterDeck?.[1]).toEqual(['NIMROD']);
    expect(run.capturedAllies?.scenario2CapturedAllies).toEqual(['RICTOR']);
  });

  it('builds the campaign 005 mid-campaign run with upgrades and Jubilee', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_005_MID, TODAY);

    expect(run.campaignId).toBe('005');
    expect(run.campaignDifficulty).toBe('EXPERT');
    expect(run.scenarios.scenario4.status).toBe('CURRENT');
    expect(run.players[0].roleUpgradesUsed?.[3]).toEqual([183]);
    expect(run.futurePastEncounterDeck).toEqual({
      1: ['NIMROD'],
      2: ['BASTION'],
      3: ['NIMROD_GATE'],
    });
    expect(run.jubileeState?.scenario2InPlay).toBe(true);
  });

  it('builds the terminal campaign 005 run as COMPLETED with all cards', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_005_TERMINAL, TODAY);

    expect(run.status).toBe('COMPLETED');
    expect(run.endDate).toBe(TODAY);
    expect(run.scenarios.scenario5.status).toBe('SUCCESSFUL');
    expect(Object.keys(run.futurePastEncounterDeck ?? {})).toHaveLength(4);
    expect(run.jubileeState?.scenario3Removed).toBe(true);
  });

  it('builds the campaign 006 early run with the Scenario 1 Marauders', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_006_EARLY, TODAY);

    expect(run.campaignId).toBe('006');
    expect(isValidCampaign006Fields(run)).toBe(true);
    expect(run.defeatedMarauders).toEqual(['ARCLIGHT', 'BLOCKBUSTER', 'CHIMERA']);
    expect(run.savedMorlocks).toBe(3);
    expect(run.playerSideSchemes?.[0]?.isAchieved).toBe(true);
  });

  it('builds the campaign 006 mid-campaign run with locked schemes and Hope damage', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_006_MID, TODAY);

    expect(run.campaignId).toBe('006');
    expect(run.scenarios.scenario4.status).toBe('CURRENT');
    expect(run.marauderScenario2).toBe('VERTIGO');
    expect(run.hopeSummersDamageScenario3).toBe(2);
    expect(run.playerSideSchemes?.find((row) => row.schemeKey === 'ESTABLISH_SAFE_HAVEN')?.isLocked).toBe(true);
  });

  it('builds the terminal campaign 006 run as COMPLETED', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_006_TERMINAL, TODAY);

    expect(run.status).toBe('COMPLETED');
    expect(run.endDate).toBe(TODAY);
    expect(run.scenarios.scenario5.status).toBe('SUCCESSFUL');
    expect(run.playerSideSchemes?.filter((row) => row.isAchieved)).toHaveLength(6);
  });

  it('builds the campaign 008 early run with a hidden truth and empty evidence', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_008_EARLY, TODAY);
    expect(run.campaignId).toBe('008');
    expect(isValidCampaign008Fields(run)).toBe(true);
    expect(run.moleTruth).toEqual({ means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' });
    expect(run.moleRevealed).toBe(false);
    expect(run.revealedEvidenceScenarios1To4).toEqual({ 1: null, 2: null, 3: null, 4: null });
  });

  it('builds the campaign 008 mid-campaign run with revealed evidence', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_008_MID, TODAY);
    expect(run.campaignId).toBe('008');
    expect(run.scenarios.scenario4.status).toBe('CURRENT');
    expect(run.revealedEvidenceScenarios1To4?.[1]).toBe('EVD-002');
    expect(run.remainingSecrets?.[2]?.medicalDirector).toBe(1);
  });

  it('builds the terminal campaign 008 run with the mole revealed', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_008_TERMINAL, TODAY);
    expect(run.status).toBe('COMPLETED');
    expect(run.moleRevealed).toBe(true);
    expect(run.scenarios.scenario5.status).toBe('SUCCESSFUL');
  });

  it('builds the campaign 010 early run with villains and a locked Kingpin', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_010_EARLY, TODAY);
    expect(run.campaignId).toBe('010');
    expect(isValidCampaign010Fields(run)).toBe(true);
    expect(run.villainMode).toBe('ORDER');
    expect(run.scenarios.scenario205).toMatchObject({
      assignedVillain: 'HAMMERHEAD',
      attemptState: 'ATTEMPT_1',
      isCompleted: false,
    });
    expect(run.kingpin).toEqual({ isDefeated: false });
  });

  it('builds the campaign 010 mid-campaign run with removals and a failed scenario', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_010_MID, TODAY);
    expect(run.campaignId).toBe('010');
    expect(isValidCampaign010Fields(run)).toBe(true);
    expect(run.scenarios.scenario207?.attemptState).toBe('FAILED');
    expect(run.removedCards).toEqual([{ type: 'ALLY', name: 'Rictor' }]);
    expect(run.trustEstablished).toBe(true);
  });

  it('builds the terminal campaign 010 run with Kingpin defeated', () => {
    const run = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_010_TERMINAL, TODAY);
    expect(run.status).toBe('COMPLETED');
    expect(run.endDate).toBe(TODAY);
    expect(run.kingpin).toEqual({ isDefeated: true });
    expect(run.maryDefeated).toBe(true);
    expect(isValidCampaign010Fields(run)).toBe(true);
  });

  it('rejects an unknown seed ID', () => {
    expect(isSeedRunId('unknown')).toBe(false);
    expect(() => buildSeedRun('unknown' as never, TODAY)).toThrow('Unknown seed run ID.');
  });

  it('builds the campaign 007 demo runs with their mission table', () => {
    const early = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_007_EARLY, TODAY);
    expect(early.campaignId).toBe('007');
    expect(early.sideMissions).toHaveLength(5);
    expect(early.sideMissions?.find((mission) => mission.missionKey === 'SEATTLE_CORE')?.assignedScenario).toBe(1);
    expect(early.sideMissions?.find((mission) => mission.missionKey === 'PROTECT_PROFESSOR')?.assignedScenario).toBe(5);
    expect(early.campaignResult).toBeNull();

    const mid = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_007_MID, TODAY);
    expect(mid.scenarios.scenario3.status).toBe('CURRENT');
    expect(mid.overseers?.MISTER_SINISTER).toBe(true);

    const terminal = buildSeedRun(SEED_RUN_IDS.CAMPAIGN_007_TERMINAL, TODAY);
    expect(terminal.status).toBe('COMPLETED');
    expect(terminal.campaignResult).toBe('WIN');
    expect(terminal.sideMissions?.find((mission) => mission.missionKey === 'PROTECT_PROFESSOR')?.isDefeated).toBe(true);
  });

  it('seeds only when the run ID is absent', async () => {
    const repository = new InMemoryRunRepository();
    const seeded = await ensureSeedRun(repository, DEFAULT_SEED_RUN_ID, TODAY);
    expect(seeded.runId).toBe(DEFAULT_SEED_RUN_ID);
    expect((await repository.get(DEFAULT_SEED_RUN_ID))?.startDate).toBe(TODAY);

    const stored = await repository.get(DEFAULT_SEED_RUN_ID);
    if (stored === undefined) throw new Error('Seed was not stored.');
    stored.notes = 'Edited locally';
    await repository.put(stored);

    const reloaded = await ensureSeedRun(repository, DEFAULT_SEED_RUN_ID, '2027-01-01');
    expect(reloaded.notes).toBe('Edited locally');
    expect(reloaded.startDate).toBe(TODAY);
  });
});
