import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { getScenarioRewards } from './scenario-rewards';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

function scenarios(overrides: Record<string, Partial<ScenarioEntry>> = {}): Record<string, ScenarioEntry> {
  const result: Record<string, ScenarioEntry> = {};
  for (const key of SCENARIO_KEYS) {
    result[key] = { status: 'PENDING', ...overrides[key] };
  }
  return result;
}

function player(playerNumber: number, heroeName: string, extra: Partial<PlayerData> = {}): PlayerData {
  return {
    playerNumber,
    playerName: `Player ${playerNumber}`,
    heroeId: 'SMPP',
    heroeName,
    aspects: ['LEADERSHIP'],
    currentHp: null,
    ...extra,
  };
}

function makeNormalRun(overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    campaignDifficulty: 'NORMAL',
    scenarioDifficulty: 'NORMAL',
    scenarios: scenarios(),
    ...overrides,
  });
}

function makeExpertRun(overrides: Partial<CampaignRun> = {}): CampaignRun {
  return makeValidRun({
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    players: [player(1, 'Spider-Man', { currentHp: 10 })],
    scenarios: scenarios(),
    ...overrides,
  });
}

function entryById(run: CampaignRun, scenarioKey: string, id: string) {
  return getScenarioRewards(run, scenarioKey).find((entry) => entry.id === id);
}

describe('campaign 001 scenario reward catalogue', () => {
  it('returns only the Scenario 1 technology upgrade choice on Normal and Expert', () => {
    const normalEntries = getScenarioRewards(makeNormalRun(), 'scenario1');

    expect(normalEntries.map((entry) => entry.id)).toEqual(['scenario1-tech-upgrade']);
    expect(normalEntries[0].choice).toBe('TECH_UPGRADE');
    expect(normalEntries[0].text).toMatch(/tecnolog/i);

    const expertEntries = getScenarioRewards(makeExpertRun(), 'scenario1');
    expect(expertEntries.map((entry) => entry.id)).toEqual(['scenario1-tech-upgrade']);
    expect(expertEntries[0].choice).toBe('TECH_UPGRADE');
    expect(expertEntries[0].text).toMatch(/tecnolog/i);
  });

  it('returns only the Scenario 2 basic upgrade choice on Normal and Expert', () => {
    const normalEntries = getScenarioRewards(makeNormalRun(), 'scenario2');
    expect(normalEntries.map((entry) => entry.id)).toEqual(['scenario2-basic-upgrade']);
    expect(normalEntries[0].choice).toBe('BASIC_UPGRADE');
    expect(normalEntries[0].text).toMatch(/b[aá]sica/i);

    const expertEntries = getScenarioRewards(makeExpertRun(), 'scenario2');
    expect(expertEntries.map((entry) => entry.id)).toEqual(['scenario2-basic-upgrade']);
    expect(expertEntries[0].choice).toBe('BASIC_UPGRADE');
    expect(expertEntries[0].text).toMatch(/b[aá]sica/i);
  });

  it('returns no entries for Scenario 3 on Normal or Expert', () => {
    const players = [
      player(1, 'Spider-Man', { rescuedAlly: ['ELEKTRA'] }),
      player(2, 'Thor', { rescuedAlly: ['SHANG_CHI'] }),
    ];
    const runScenarios = scenarios({ scenario3: { status: 'CURRENT', rescuedAlliesCount: 2 } });

    const normal = getScenarioRewards(
      makeNormalRun({ playerCount: 2, players, scenarios: runScenarios }),
      'scenario3',
    );
    expect(normal).toEqual([]);

    const expert = getScenarioRewards(
      makeExpertRun({
        playerCount: 2,
        players: players.map((entry) => ({ ...entry, currentHp: 10 })),
        scenarios: runScenarios,
      }),
      'scenario3',
    );
    expect(expert).toEqual([]);
  });

  it('returns no entries for Scenario 4 on Normal or Expert in either Hydra Prison outcome', () => {
    const players = [player(1, 'Spider-Man'), player(2, 'Thor')];
    const branches = [
      {
        hydraPrisonDefeated: false,
        alliesRemovedFromCampaign: ['Spider-Man - Elektra', 'Thor - Shang-Chi'],
      },
      { hydraPrisonDefeated: true, alliesRemovedFromCampaign: [] },
    ];

    for (const branch of branches) {
      const runScenarios = scenarios({
        scenario4: {
          status: 'CURRENT',
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [2],
          ...branch,
        },
      });

      const normal = getScenarioRewards(
        makeNormalRun({ playerCount: 2, players, scenarios: runScenarios }),
        'scenario4',
      );
      expect(normal).toEqual([]);

      const expert = getScenarioRewards(
        makeExpertRun({
          playerCount: 2,
          players: players.map((entry) => ({ ...entry, currentHp: 10 })),
          scenarios: runScenarios,
        }),
        'scenario4',
      );
      expect(expert).toEqual([]);
    }
  });

  it('returns only the campaign-victory entry for Scenario 5 on Normal', () => {
    const run = makeNormalRun({
      scenarios: scenarios({
        scenario4: { status: 'SUCCESSFUL', playersEngagedWithEnemy: [1] },
        scenario5: { status: 'CURRENT' },
      }),
    });

    const entries = getScenarioRewards(run, 'scenario5');
    expect(entries.map((entry) => entry.id)).toEqual(['scenario5-campaign-victory']);
    expect(entries[0].text).toMatch(/campaña/i);
  });

  it('adds only the engaged-player encounter-card entry for Scenario 5 on Expert', () => {
    const players = [player(1, 'Spider-Man', { currentHp: 10 }), player(2, 'Thor', { currentHp: 10 })];
    const run = makeExpertRun({
      playerCount: 2,
      players,
      scenarios: scenarios({
        scenario4: { status: 'SUCCESSFUL', playersEngagedWithEnemy: [1] },
        scenario5: { status: 'CURRENT' },
      }),
    });

    const entries = getScenarioRewards(run, 'scenario5');
    expect(entries.map((entry) => entry.id)).toEqual([
      'scenario5-campaign-victory',
      'scenario5-engaged-encounter-card',
    ]);
    expect(entries.some((entry) => entry.id === 'scenario5-expert-loss')).toBe(false);

    const engaged = entries[1];
    expect(engaged.text).toContain('Spider-Man');
    expect(engaged.text).not.toContain('Thor');
    expect(engaged.text).toMatch(/carta de encuentro/i);
  });

  it('renders no defeated-player reward entry on Expert runs with a zero-HP player', () => {
    const zeroHpExpert = makeExpertRun({
      players: [player(1, 'Spider-Man', { currentHp: 0 })],
    });
    for (const scenarioKey of ['scenario1', 'scenario2', 'scenario5']) {
      expect(entryById(zeroHpExpert, scenarioKey, 'expert-defeated-players')).toBeUndefined();
    }

    const positiveHpExpert = makeExpertRun({
      players: [player(1, 'Spider-Man', { currentHp: 5 })],
    });
    expect(entryById(positiveHpExpert, 'scenario1', 'expert-defeated-players')).toBeUndefined();

    const zeroHpNormal = makeNormalRun({
      players: [player(1, 'Spider-Man', { currentHp: 0 })],
    });
    expect(entryById(zeroHpNormal, 'scenario1', 'expert-defeated-players')).toBeUndefined();
  });

  it('does not restate bookkeeping already recorded in step 1 or automatic rule outcomes', () => {
    const players = [
      player(1, 'Spider-Man', { currentHp: 0, rescuedAlly: ['ELEKTRA'] }),
      player(2, 'Thor', { currentHp: 10, rescuedAlly: ['SHANG_CHI'] }),
    ];
    const runScenarios = scenarios({
      scenario4: {
        status: 'CURRENT',
        hydraPrisonDefeated: false,
        alliesRemovedFromCampaign: ['Spider-Man - Elektra'],
        playersEndedInHeroMode: [1],
        playersEngagedWithEnemy: [1, 2],
      },
    });
    const runs = [
      makeNormalRun({
        playerCount: 2,
        players: players.map((entry) => ({ ...entry, currentHp: null })),
        scenarios: runScenarios,
      }),
      makeExpertRun({ playerCount: 2, players, scenarios: runScenarios }),
    ];

    for (const run of runs) {
      for (const scenarioKey of SCENARIO_KEYS) {
        for (const entry of getScenarioRewards(run, scenarioKey)) {
          expect(entry.text).not.toMatch(/anota/i);
          expect(entry.text).not.toMatch(/salud restante/i);
          expect(entry.text).not.toMatch(/contador(?:es)? de retraso/i);
          expect(entry.text).not.toMatch(/accesorio/i);
          expect(entry.text).not.toMatch(/aliad[oa]s? retirad[oa]s?/i);
          expect(entry.text).not.toMatch(/pierden la campaña/i);
          expect(entry.text).not.toMatch(/superior/i);
          if (entry.id !== 'scenario5-engaged-encounter-card') {
            expect(entry.text).not.toMatch(/enfrentad/i);
          }
        }
      }
    }
  });

  it('returns no entries for an unknown scenario key', () => {
    expect(getScenarioRewards(makeNormalRun(), 'scenario-unknown')).toEqual([]);
    expect(getScenarioRewards(makeExpertRun(), '')).toEqual([]);
  });

  it('returns unique entry ids and non-empty text for scenarios with reward entries on both difficulties', () => {
    const expertPlayers = [
      player(1, 'Spider-Man', { currentHp: 10, rescuedAlly: ['ELEKTRA'] }),
      player(2, 'Thor', { currentHp: 10 }),
    ];
    const runScenarios = scenarios({
      scenario4: {
        status: 'CURRENT',
        hydraPrisonDefeated: false,
        alliesRemovedFromCampaign: ['Spider-Man - Elektra'],
        playersEndedInHeroMode: [1],
        playersEngagedWithEnemy: [1],
      },
    });
    const normalPlayers = expertPlayers.map((entry) => ({ ...entry, currentHp: null }));

    const runs = [
      makeNormalRun({ playerCount: 2, players: normalPlayers, scenarios: runScenarios }),
      makeExpertRun({ playerCount: 2, players: expertPlayers, scenarios: runScenarios }),
    ];

    for (const run of runs) {
      for (const scenarioKey of SCENARIO_KEYS) {
        const entries = getScenarioRewards(run, scenarioKey);
        if (scenarioKey === 'scenario3' || scenarioKey === 'scenario4') {
          expect(entries).toEqual([]);
          continue;
        }
        expect(entries.length).toBeGreaterThan(0);

        const ids = entries.map((entry) => entry.id);
        expect(new Set(ids).size).toBe(ids.length);

        for (const entry of entries) {
          expect(entry.id.trim()).not.toBe('');
          expect(entry.text.trim()).not.toBe('');
        }
      }
    }
  });
});
