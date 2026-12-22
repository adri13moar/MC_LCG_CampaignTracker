import { afterEach, describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData, ScenarioEntry } from '../../run-lifecycle/domain/campaign-run';
import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { BASIC_UPGRADES, TECH_UPGRADES } from '../data/catalogs';
import { getScenarioRewards } from '../data/scenario-rewards';
import { appendScenarioRewards, appendScenarioRewardsSummary } from './scenario-rewards';

const SCENARIO_KEYS = ['scenario1', 'scenario2', 'scenario3', 'scenario4', 'scenario5'] as const;

afterEach(() => {
  document.body.replaceChildren();
});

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

interface RewardsHarness {
  container: HTMLElement;
  applied: CampaignRun[];
  notifications: string[];
}

function renderRewards(run: CampaignRun, scenarioKey: string): RewardsHarness {
  const container = document.createElement('div');
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  appendScenarioRewards(container, run, scenarioKey, {
    apply(next: CampaignRun): void {
      applied.push(next);
    },
    notify(message: string): void {
      notifications.push(message);
    },
  });
  return { container, applied, notifications };
}

function createInteractiveRewardsHarness(run: CampaignRun, scenarioKey: string): RewardsHarness {
  const container = document.createElement('div');
  let current = run;
  const applied: CampaignRun[] = [];
  const notifications: string[] = [];
  const handlers = {
    apply(next: CampaignRun): void {
      applied.push(next);
      current = next;
      render();
    },
    notify(message: string): void {
      notifications.push(message);
    },
  };
  function render(): void {
    container.replaceChildren();
    appendScenarioRewards(container, current, scenarioKey, handlers);
  }
  render();
  return {
    container,
    applied,
    notifications,
  };
}

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

function selectFor(
  container: HTMLElement,
  rewardId: string,
  role: string,
  playerNumber: number,
): HTMLSelectElement | null {
  return container.querySelector<HTMLSelectElement>(
    `[data-reward="${rewardId}"] [data-role="${role}"][data-player="${playerNumber}"]`,
  );
}

function changeSelect(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('campaign 001 scenario reward renderer', () => {
  it('renders one reward entry per catalogue entry in order with its Spanish text', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, 'Spider-Man', { currentHp: 10 })],
      scenarios: scenarios({ scenario1: { status: 'CURRENT' } }),
    });
    const expected = getScenarioRewards(run, 'scenario1');
    expect(expected).toHaveLength(1);

    const harness = renderRewards(run, 'scenario1');
    const rendered = Array.from(
      harness.container.querySelectorAll<HTMLElement>('[data-role="scenario-reward"]'),
    );

    expect(rendered).toHaveLength(expected.length);
    expect(rendered.map((element) => element.dataset.reward)).toEqual(
      expected.map((entry) => entry.id),
    );
    rendered.forEach((element, index) => {
      expect(element.textContent).toContain(expected[index].text);
    });
    expect(harness.applied).toHaveLength(0);
    expect(harness.notifications).toHaveLength(0);
  });

  it('omits Expert-only entries for a Normal run', () => {
    const run = makeValidRun({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      scenarios: scenarios({ scenario1: { status: 'CURRENT' } }),
    });

    const harness = renderRewards(run, 'scenario1');
    const ids = Array.from(
      harness.container.querySelectorAll<HTMLElement>('[data-role="scenario-reward"]'),
    ).map((element) => element.dataset.reward);

    expect(ids).toEqual(['scenario1-tech-upgrade']);
    expect(harness.container.querySelector('[data-reward="scenario1-expert"]')).toBeNull();
    expect(
      harness.container.querySelector('[data-reward="scenario1-experimental-weapons"]'),
    ).toBeNull();
  });

  it('renders no rewards for Scenario 3 or Scenario 4 on either difficulty', () => {
    const players = [
      player(1, 'Spider-Man', { currentHp: 10, rescuedAlly: ['ELEKTRA'] }),
      player(2, 'Thor', { currentHp: 10, rescuedAlly: ['SHANG_CHI'] }),
    ];
    const scenarioOverrides = scenarios({
      scenario3: { status: 'CURRENT', rescuedAlliesCount: 2 },
      scenario4: {
        status: 'CURRENT',
        hydraPrisonDefeated: false,
        alliesRemovedFromCampaign: ['Spider-Man - Elektra'],
        playersEndedInHeroMode: [1],
        playersEngagedWithEnemy: [2],
      },
    });
    const runs = [
      makeValidRun({
        playerCount: 2,
        players: players.map((entry) => ({ ...entry, currentHp: null })),
        scenarios: scenarioOverrides,
      }),
      makeValidRun({
        campaignDifficulty: 'EXPERT',
        scenarioDifficulty: 'EXPERT',
        playerCount: 2,
        players,
        scenarios: scenarioOverrides,
      }),
    ];

    for (const run of runs) {
      for (const scenarioKey of ['scenario3', 'scenario4']) {
        const harness = renderRewards(run, scenarioKey);
        expect(harness.container.childNodes).toHaveLength(0);
        expect(harness.container.querySelector('[data-role="scenario-reward"]')).toBeNull();
      }
    }
  });

  it('renders nothing for an unknown scenario and never calls apply or notify', () => {
    const run = makeValidRun({ scenarios: scenarios() });
    const harness = renderRewards(run, 'scenario-unknown');

    expect(harness.container.childNodes).toHaveLength(0);
    expect(harness.container.querySelector('[data-role="scenario-reward"]')).toBeNull();
    expect(harness.applied).toHaveLength(0);
    expect(harness.notifications).toHaveLength(0);
  });

  it('renders dynamic values as literal text without injecting markup', () => {
    const hostileName = '<b>Intruso</b>';
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, hostileName, { currentHp: 10 })],
      scenarios: scenarios({
        scenario4: { status: 'SUCCESSFUL', playersEngagedWithEnemy: [1] },
        scenario5: { status: 'CURRENT' },
      }),
    });

    const harness = renderRewards(run, 'scenario5');

    expect(harness.container.textContent).toContain(hostileName);
    expect(harness.container.querySelector('b')).toBeNull();
    expect(harness.applied).toHaveLength(0);
    expect(harness.notifications).toHaveLength(0);
  });

  it('renders one TECHNOLOGY upgrade select per eligible player in Scenario 1 with No seleccionar and every option', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'Spider-Man'), player(2, 'Hulk')],
      scenarios: scenarios({ scenario1: { status: 'CURRENT' } }),
    });
    const harness = renderRewards(run, 'scenario1');
    const expectedValues = ['', ...TECH_UPGRADES.map((option) => option.key)];
    const expectedLabels = ['No seleccionar', ...TECH_UPGRADES.map((option) => option.spanishName)];

    for (const playerNumber of [1, 2]) {
      const select = required<HTMLSelectElement>(
        harness.container,
        `[data-reward="scenario1-tech-upgrade"] [data-role="tech-upgrade-select"][data-player="${playerNumber}"]`,
      );
      expect(select.disabled).toBe(false);
      expect(select.value).toBe('');
      expect(Array.from(select.options).map((option) => option.value)).toEqual(expectedValues);
      expect(Array.from(select.options).map((option) => option.textContent)).toEqual(expectedLabels);
    }
    expect(harness.applied).toHaveLength(0);
    expect(harness.notifications).toHaveLength(0);
  });

  it('renders one BASIC upgrade select per eligible player in Scenario 2 with No seleccionar and every option', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'Spider-Man'), player(2, 'Hulk')],
      scenarios: scenarios({ scenario2: { status: 'CURRENT' } }),
    });
    const harness = renderRewards(run, 'scenario2');
    const expectedValues = ['', ...BASIC_UPGRADES.map((option) => option.key)];
    const expectedLabels = ['No seleccionar', ...BASIC_UPGRADES.map((option) => option.spanishName)];

    for (const playerNumber of [1, 2]) {
      const select = required<HTMLSelectElement>(
        harness.container,
        `[data-reward="scenario2-basic-upgrade"] [data-role="basic-upgrade-select"][data-player="${playerNumber}"]`,
      );
      expect(select.disabled).toBe(false);
      expect(select.value).toBe('');
      expect(Array.from(select.options).map((option) => option.value)).toEqual(expectedValues);
      expect(Array.from(select.options).map((option) => option.textContent)).toEqual(expectedLabels);
    }
  });

  it('does not offer a TECHNOLOGY option already held by another player', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'Spider-Man', { techUpgrade: 'LASER_CANNON' }), player(2, 'Hulk')],
      scenarios: scenarios({ scenario1: { status: 'CURRENT' } }),
    });
    const harness = renderRewards(run, 'scenario1');
    const first = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario1-tech-upgrade"] [data-role="tech-upgrade-select"][data-player="1"]',
    );
    expect(first.value).toBe('LASER_CANNON');
    expect(Array.from(first.options).map((option) => option.value)).toContain('LASER_CANNON');

    const second = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario1-tech-upgrade"] [data-role="tech-upgrade-select"][data-player="2"]',
    );
    const secondValues = Array.from(second.options).map((option) => option.value);
    expect(secondValues).not.toContain('LASER_CANNON');
    expect(secondValues).toContain('TACTICAL_SCANNER');
  });

  it('does not offer a BASIC option already held by another player', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', { basicUpgrade: { type: 'ATTACK', tier: 'BASIC' } }),
        player(2, 'Hulk'),
      ],
      scenarios: scenarios({ scenario2: { status: 'CURRENT' } }),
    });
    const harness = renderRewards(run, 'scenario2');
    const first = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario2-basic-upgrade"] [data-role="basic-upgrade-select"][data-player="1"]',
    );
    expect(first.value).toBe('ATTACK');

    const second = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario2-basic-upgrade"] [data-role="basic-upgrade-select"][data-player="2"]',
    );
    expect(Array.from(second.options).map((option) => option.value)).not.toContain('ATTACK');
  });

  it('applies a TECHNOLOGY selection to the run through apply and never notifies', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'Spider-Man'), player(2, 'Hulk')],
      scenarios: scenarios({ scenario1: { status: 'CURRENT' } }),
    });
    const harness = createInteractiveRewardsHarness(run, 'scenario1');
    const select = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario1-tech-upgrade"] [data-role="tech-upgrade-select"][data-player="1"]',
    );
    changeSelect(select, 'LASER_CANNON');

    expect(harness.applied).toHaveLength(1);
    expect(harness.applied[0].players[0].techUpgrade).toBe('LASER_CANNON');
    expect(harness.notifications).toHaveLength(0);

    const second = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario1-tech-upgrade"] [data-role="tech-upgrade-select"][data-player="2"]',
    );
    expect(Array.from(second.options).map((option) => option.value)).not.toContain('LASER_CANNON');
  });

  it('applies a BASIC selection to the run through apply and never notifies', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [player(1, 'Spider-Man'), player(2, 'Hulk')],
      scenarios: scenarios({ scenario2: { status: 'CURRENT' } }),
    });
    const harness = createInteractiveRewardsHarness(run, 'scenario2');
    const select = required<HTMLSelectElement>(
      harness.container,
      '[data-reward="scenario2-basic-upgrade"] [data-role="basic-upgrade-select"][data-player="1"]',
    );
    changeSelect(select, 'ATTACK');

    expect(harness.applied).toHaveLength(1);
    expect(harness.applied[0].players[0].basicUpgrade).toEqual({ type: 'ATTACK', tier: 'BASIC' });
    expect(harness.notifications).toHaveLength(0);
  });

  it('excludes an Expert zero-HP player from every reward select and renders no defeated-player entry', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [player(1, 'Spider-Man', { currentHp: 6 }), player(2, 'Hulk', { currentHp: 0 })],
      scenarios: scenarios({ scenario1: { status: 'CURRENT' }, scenario2: { status: 'CURRENT' } }),
    });

    for (const scenario of [
      { key: 'scenario1', rewardId: 'scenario1-tech-upgrade', role: 'tech-upgrade-select' },
      { key: 'scenario2', rewardId: 'scenario2-basic-upgrade', role: 'basic-upgrade-select' },
    ]) {
      const harness = renderRewards(run, scenario.key);
      expect(selectFor(harness.container, scenario.rewardId, scenario.role, 1)).not.toBeNull();
      expect(selectFor(harness.container, scenario.rewardId, scenario.role, 2)).toBeNull();
      expect(harness.container.querySelector('[data-reward="expert-defeated-players"]')).toBeNull();
    }
  });
});

function renderRewardsSummary(run: CampaignRun, scenarioKey: string): HTMLElement {
  const container = document.createElement('div');
  appendScenarioRewardsSummary(container, run, scenarioKey);
  return container;
}

function summaryEntries(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('[data-role="scenario-reward-summary"]'),
  );
}

function summaryEntry(container: HTMLElement, rewardId: string): HTMLElement {
  return required(container, `[data-role="scenario-reward-summary"][data-reward="${rewardId}"]`);
}

describe('campaign 001 scenario reward summary', () => {
  it('renders one read-only summary entry per applicable catalogue entry in order', () => {
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', { currentHp: 10 }),
        player(2, 'Hulk', { currentHp: 8 }),
      ],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    const expected = getScenarioRewards(run, 'scenario1');
    expect(expected.map((entry) => entry.id)).toEqual(['scenario1-tech-upgrade']);

    const container = renderRewardsSummary(run, 'scenario1');
    const rendered = summaryEntries(container);

    expect(rendered).toHaveLength(expected.length);
    expect(rendered.map((element) => element.dataset.reward)).toEqual(
      expected.map((entry) => entry.id),
    );
    rendered.forEach((element, index) => {
      expect(element.textContent).toContain(expected[index].text);
    });
    expect(container.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('lists the recorded Spanish tech upgrade per player and Sin selección for a skipped player', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', { techUpgrade: 'LASER_CANNON' }),
        player(2, 'Hulk'),
      ],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });

    const container = renderRewardsSummary(run, 'scenario1');
    const entry = summaryEntry(container, 'scenario1-tech-upgrade');

    expect(entry.textContent).toContain('J1 — Cañón láser');
    expect(entry.textContent).toContain('J2 — Sin selección');
    expect(container.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('lists the recorded Spanish basic upgrade per player and Sin selección for a skipped player', () => {
    const run = makeValidRun({
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', {
          basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
        }),
        player(2, 'Hulk'),
      ],
      scenarios: scenarios({ scenario2: { status: 'SUCCESSFUL' } }),
    });

    const container = renderRewardsSummary(run, 'scenario2');
    const entry = summaryEntry(container, 'scenario2-basic-upgrade');

    expect(entry.textContent).toContain('J1 — Mejora básica de Ataque');
    expect(entry.textContent).toContain('J2 — Sin selección');
    expect(container.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('renders only the Scenario 1 upgrade summary entry on Normal and Expert', () => {
    const normal = makeValidRun({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    const normalContainer = renderRewardsSummary(normal, 'scenario1');
    expect(summaryEntries(normalContainer).map((element) => element.dataset.reward)).toEqual([
      'scenario1-tech-upgrade',
    ]);
    expect(normalContainer.querySelector('[data-reward="scenario1-expert"]')).toBeNull();
    expect(normalContainer.querySelector('[data-reward="scenario1-experimental-weapons"]')).toBeNull();
    expect(normalContainer.querySelector('[data-reward="expert-defeated-players"]')).toBeNull();

    const expert = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, 'Spider-Man', { currentHp: 10 })],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    const expertContainer = renderRewardsSummary(expert, 'scenario1');
    expect(summaryEntries(expertContainer).map((element) => element.dataset.reward)).toEqual([
      'scenario1-tech-upgrade',
    ]);
    expect(expertContainer.querySelector('[data-reward="scenario1-expert"]')).toBeNull();
    expect(expertContainer.querySelector('[data-reward="expert-defeated-players"]')).toBeNull();
  });

  it('renders the Scenario 5 Expert encounter-card entry only on an Expert run', () => {
    const scenarioSet = () => scenarios({ scenario5: { status: 'SUCCESSFUL' } });
    const normal = makeValidRun({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      scenarios: scenarioSet(),
    });
    expect(
      summaryEntries(renderRewardsSummary(normal, 'scenario5')).map(
        (element) => element.dataset.reward,
      ),
    ).toEqual(['scenario5-campaign-victory']);

    const expert = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, 'Spider-Man', { currentHp: 10 })],
      scenarios: scenarioSet(),
    });
    expect(
      summaryEntries(renderRewardsSummary(expert, 'scenario5')).map(
        (element) => element.dataset.reward,
      ),
    ).toEqual(['scenario5-campaign-victory', 'scenario5-engaged-encounter-card']);
  });

  it('renders no Scenario 4 reward summary entries in either Hydra Prison outcome', () => {
    const alliesRemoved = ['Spider-Man - Elektra', 'Thor - Shang-Chi'];
    const base = {
      campaignDifficulty: 'NORMAL' as const,
      scenarioDifficulty: 'NORMAL' as const,
      playerCount: 2,
      players: [player(1, 'Spider-Man'), player(2, 'Thor')],
    };

    const notDefeated = makeValidRun({
      ...base,
      scenarios: scenarios({
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: false,
          alliesRemovedFromCampaign: alliesRemoved,
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [2],
        },
      }),
    });
    expect(summaryEntries(renderRewardsSummary(notDefeated, 'scenario4'))).toEqual([]);

    const defeated = makeValidRun({
      ...base,
      scenarios: scenarios({
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: true,
          alliesRemovedFromCampaign: [],
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [2],
        },
      }),
    });
    expect(summaryEntries(renderRewardsSummary(defeated, 'scenario4'))).toEqual([]);
  });

  it('omits a zero-HP Expert player and the defeated-player entry from the summary', () => {
    const expertDefeated = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', { currentHp: 0 }),
        player(2, 'Hulk', { currentHp: 8 }),
      ],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    const expertContainer = renderRewardsSummary(expertDefeated, 'scenario1');
    expect(summaryEntries(expertContainer).map((element) => element.dataset.reward)).toEqual([
      'scenario1-tech-upgrade',
    ]);
    const techSummary = summaryEntry(expertContainer, 'scenario1-tech-upgrade');
    expect(techSummary.textContent).not.toContain('J1 —');
    expect(techSummary.textContent).toContain('J2 — Sin selección');
    expect(expertContainer.querySelector('[data-reward="expert-defeated-players"]')).toBeNull();

    const expertHealthy = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players: [
        player(1, 'Spider-Man', { currentHp: 5 }),
        player(2, 'Hulk', { currentHp: 8 }),
      ],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    expect(
      renderRewardsSummary(expertHealthy, 'scenario1').querySelector(
        '[data-reward="expert-defeated-players"]',
      ),
    ).toBeNull();

    const normalDefeated = makeValidRun({
      campaignDifficulty: 'NORMAL',
      scenarioDifficulty: 'NORMAL',
      players: [player(1, 'Spider-Man', { currentHp: 0 })],
      scenarios: scenarios({ scenario1: { status: 'SUCCESSFUL' } }),
    });
    expect(
      renderRewardsSummary(normalDefeated, 'scenario1').querySelector(
        '[data-reward="expert-defeated-players"]',
      ),
    ).toBeNull();
  });

  it('renders summary entries matching the catalogue for every scenario with no editable controls', () => {
    const players = [
      player(1, 'Spider-Man', {
        currentHp: 10,
        techUpgrade: 'LASER_CANNON',
        basicUpgrade: { type: 'ATTACK', tier: 'BASIC' },
        rescuedAlly: ['ELEKTRA'],
      }),
      player(2, 'Hulk', { currentHp: 8 }),
    ];
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      playerCount: 2,
      players,
      scenarios: scenarios({
        scenario1: { status: 'SUCCESSFUL' },
        scenario2: { status: 'SUCCESSFUL' },
        scenario3: { status: 'SUCCESSFUL', rescuedAlliesCount: 1 },
        scenario4: {
          status: 'SUCCESSFUL',
          hydraPrisonDefeated: true,
          alliesRemovedFromCampaign: [],
          playersEndedInHeroMode: [1],
          playersEngagedWithEnemy: [1],
        },
        scenario5: { status: 'SUCCESSFUL' },
      }),
    });

    for (const scenarioKey of SCENARIO_KEYS) {
      const expected = getScenarioRewards(run, scenarioKey);
      if (scenarioKey === 'scenario3' || scenarioKey === 'scenario4') {
        expect(expected).toEqual([]);
      } else {
        expect(expected.length).toBeGreaterThan(0);
      }
      const container = renderRewardsSummary(run, scenarioKey);
      const rendered = summaryEntries(container);
      expect(rendered.map((element) => element.dataset.reward)).toEqual(
        expected.map((entry) => entry.id),
      );
      rendered.forEach((element, index) => {
        expect(element.textContent).toContain(expected[index].text);
      });
      expect(container.querySelector('input, select, textarea, button')).toBeNull();
    }
  });

  it('renders nothing for an unknown scenario or a scenario with no entries', () => {
    const run = makeValidRun({ scenarios: scenarios() });
    for (const scenarioKey of ['scenario-unknown', '', 'scenario3', 'scenario4']) {
      const container = renderRewardsSummary(run, scenarioKey);
      expect(container.childNodes).toHaveLength(0);
      expect(container.querySelector('[data-role="scenario-reward-summary"]')).toBeNull();
    }
  });

  it('renders summary dynamic values as literal text without injecting markup', () => {
    const hostileName = '<b>Intruso</b>';
    const run = makeValidRun({
      campaignDifficulty: 'EXPERT',
      scenarioDifficulty: 'EXPERT',
      players: [player(1, hostileName, { currentHp: 10 })],
      scenarios: scenarios({
        scenario4: { status: 'SUCCESSFUL', playersEngagedWithEnemy: [1] },
        scenario5: { status: 'SUCCESSFUL' },
      }),
    });

    const container = renderRewardsSummary(run, 'scenario5');
    expect(container.textContent).toContain(hostileName);
    expect(container.querySelector('b')).toBeNull();
  });
});
