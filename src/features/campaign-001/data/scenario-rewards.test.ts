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
  it('returns the Scenario 1 base entries on Normal and omits the Expert entry', () => {
    const entries = getScenarioRewards(makeNormalRun(), 'scenario1');

    expect(entries.map((entry) => entry.id)).toEqual([
      'scenario1-tech-upgrade',
      'scenario1-experimental-weapons',
    ]);
    expect(entries[0].choice).toBe('TECH_UPGRADE');
    expect(entries[0].text).toMatch(/tecnolog/i);
    expect(entries[1].choice).toBeUndefined();
    expect(entries[1].text).toMatch(/experiment/i);
  });

  it('adds the Scenario 1 Expert entry for remaining Health and added cards', () => {
    const entries = getScenarioRewards(makeExpertRun(), 'scenario1');

    expect(entries.map((entry) => entry.id)).toEqual([
      'scenario1-tech-upgrade',
      'scenario1-experimental-weapons',
      'scenario1-expert',
    ]);
    expect(entries[2].text).toMatch(/salud|vida/i);
    expect(entries[2].text).toMatch(/carta/i);
  });

  it('returns the Scenario 2 base entries on Normal and adds the Expert entry on Expert', () => {
    const normal = getScenarioRewards(makeNormalRun(), 'scenario2');
    expect(normal.map((entry) => entry.id)).toEqual([
      'scenario2-delay-counters',
      'scenario2-basic-upgrade',
    ]);
    expect(normal[0].text).toMatch(/retraso|aceleraci/i);
    expect(normal[1].choice).toBe('BASIC_UPGRADE');
    expect(normal[1].text).toMatch(/b[aá]sica/i);

    const expert = getScenarioRewards(makeExpertRun(), 'scenario2');
    expect(expert.map((entry) => entry.id)).toEqual([
      'scenario2-delay-counters',
      'scenario2-basic-upgrade',
      'scenario2-expert',
    ]);
    expect(expert[2].text).toMatch(/salud|vida/i);
    expect(expert[2].text).toMatch(/carta/i);
  });

  it('names the rescued allies assigned per player for Scenario 3 and gates its Expert entry', () => {
    const players = [
      player(1, 'Spider-Man', { rescuedAlly: ['ELEKTRA'] }),
      player(2, 'Thor', { rescuedAlly: ['SHANG_CHI'] }),
    ];
    const runScenarios = scenarios({ scenario3: { status: 'CURRENT', rescuedAlliesCount: 2 } });

    const normal = getScenarioRewards(
      makeNormalRun({ playerCount: 2, players, scenarios: runScenarios }),
      'scenario3',
    );
    expect(normal.map((entry) => entry.id)).toEqual(['scenario3-rescued-allies']);
    expect(normal[0].text).toContain('Elektra');
    expect(normal[0].text).toContain('Shang-Chi');

    const expert = getScenarioRewards(
      makeExpertRun({
        playerCount: 2,
        players: players.map((entry) => ({ ...entry, currentHp: 10 })),
        scenarios: runScenarios,
      }),
      'scenario3',
    );
    expect(expert.map((entry) => entry.id)).toEqual(['scenario3-rescued-allies', 'scenario3-expert']);
    expect(expert[0].text).toContain('Elektra');
    expect(expert[0].text).toContain('Shang-Chi');
    expect(expert[1].text).toMatch(/salud|vida/i);
    expect(expert[1].text).toMatch(/carta/i);
  });

  it('lists the removed allies for Scenario 4 when the Hydra Prison is not defeated', () => {
    const players = [player(1, 'Spider-Man'), player(2, 'Thor')];
    const runScenarios = scenarios({
      scenario4: {
        status: 'CURRENT',
        hydraPrisonDefeated: false,
        alliesRemovedFromCampaign: ['Spider-Man - Elektra', 'Thor - Shang-Chi'],
        playersEndedInHeroMode: [1],
        playersEngagedWithEnemy: [2],
      },
    });

    const normal = getScenarioRewards(
      makeNormalRun({ playerCount: 2, players, scenarios: runScenarios }),
      'scenario4',
    );
    expect(normal.map((entry) => entry.id)).toEqual([
      'scenario4-engaged-players',
      'scenario4-allies-removed',
    ]);
    expect(normal[0].text).toMatch(/enemigo|esbirro/i);
    expect(normal[1].text).toContain('Elektra');
    expect(normal[1].text).toContain('Shang-Chi');
    expect(normal[1].text).toMatch(/resto de la campaña/i);
    expect(normal.some((entry) => entry.id === 'scenario4-superior-upgrade')).toBe(false);

    const expert = getScenarioRewards(
      makeExpertRun({
        playerCount: 2,
        players: players.map((entry) => ({ ...entry, currentHp: 10 })),
        scenarios: runScenarios,
      }),
      'scenario4',
    );
    expect(expert.map((entry) => entry.id)).toEqual([
      'scenario4-engaged-players',
      'scenario4-allies-removed',
      'scenario4-expert',
    ]);
    expect(expert[2].text).toMatch(/salud|vida/i);
    expect(expert[2].text).toMatch(/carta/i);
  });

  it('names only hero-mode players in the Scenario 4 superior-upgrade entry when the Hydra Prison is defeated', () => {
    const players = [player(1, 'Spider-Man'), player(2, 'Capitán América'), player(3, 'Thor')];
    const runScenarios = scenarios({
      scenario4: {
        status: 'CURRENT',
        hydraPrisonDefeated: true,
        alliesRemovedFromCampaign: [],
        playersEndedInHeroMode: [1, 3],
        playersEngagedWithEnemy: [],
      },
    });

    const normal = getScenarioRewards(
      makeNormalRun({ playerCount: 3, players, scenarios: runScenarios }),
      'scenario4',
    );
    expect(normal.map((entry) => entry.id)).toEqual([
      'scenario4-engaged-players',
      'scenario4-superior-upgrade',
    ]);
    expect(normal[1].text).toContain('Spider-Man');
    expect(normal[1].text).toContain('Thor');
    expect(normal[1].text).not.toContain('Capitán América');
    expect(normal[1].text).toMatch(/superior/i);
    expect(normal.some((entry) => entry.id === 'scenario4-allies-removed')).toBe(false);

    const expert = getScenarioRewards(
      makeExpertRun({
        playerCount: 3,
        players: players.map((entry) => ({ ...entry, currentHp: 10 })),
        scenarios: runScenarios,
      }),
      'scenario4',
    );
    expect(expert.map((entry) => entry.id)).toEqual([
      'scenario4-engaged-players',
      'scenario4-superior-upgrade',
      'scenario4-expert',
    ]);
    expect(expert[1].text).toContain('Spider-Man');
    expect(expert[1].text).toContain('Thor');
    expect(expert[1].text).not.toContain('Capitán América');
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

  it('adds engaged-player, encounter-card and campaign-loss entries for Scenario 5 on Expert', () => {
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
      'scenario5-expert-loss',
    ]);

    const engaged = entries[1];
    expect(engaged.text).toContain('Spider-Man');
    expect(engaged.text).not.toContain('Thor');
    expect(engaged.text).toMatch(/carta de encuentro/i);

    const loss = entries[2];
    expect(loss.text).toMatch(/pierde|pierden|derrota/i);
  });

  it('adds a defeated-player entry naming a zero-HP player only on Expert runs', () => {
    const zeroHpExpert = makeExpertRun({
      players: [player(1, 'Spider-Man', { currentHp: 0 })],
    });
    const defeated = entryById(zeroHpExpert, 'scenario1', 'expert-defeated-players');
    expect(defeated).toBeDefined();
    expect(defeated?.text).toContain('Spider-Man');

    const positiveHpExpert = makeExpertRun({
      players: [player(1, 'Spider-Man', { currentHp: 5 })],
    });
    expect(entryById(positiveHpExpert, 'scenario1', 'expert-defeated-players')).toBeUndefined();

    const zeroHpNormal = makeNormalRun({
      players: [player(1, 'Spider-Man', { currentHp: 0 })],
    });
    expect(entryById(zeroHpNormal, 'scenario1', 'expert-defeated-players')).toBeUndefined();
  });

  it('returns no entries for an unknown scenario key', () => {
    expect(getScenarioRewards(makeNormalRun(), 'scenario-unknown')).toEqual([]);
    expect(getScenarioRewards(makeExpertRun(), '')).toEqual([]);
  });

  it('returns unique entry ids and non-empty text for every scenario on both difficulties', () => {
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
