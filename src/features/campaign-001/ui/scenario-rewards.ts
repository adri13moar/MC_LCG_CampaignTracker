/**
 * Campaign-001 reward step rendering. Lists the Spanish victory instructions
 * that apply to the run and renders optional per-player upgrade choices. No
 * persistence or notification happens here.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  TECH_UPGRADES,
  getBasicUpgradeLabel,
  getCatalogOption,
} from '../data/catalogs';
import {
  getScenarioRewards,
  type ScenarioReward,
} from '../data/scenario-rewards';
import {
  appendChoiceControl,
  type ScenarioRewardChoice,
  type ScenarioRewardHandlers,
} from './upgrade-election-controls';
import { rewardUpgradeEligiblePlayers, type DraftKind } from '../domain/upgrades';

export function appendScenarioRewards(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
  handlers: ScenarioRewardHandlers,
): void {
  for (const entry of getScenarioRewards(run, scenarioKey)) {
    const element = document.createElement('div');
    element.dataset.role = 'scenario-reward';
    element.dataset.reward = entry.id;

    const text = document.createElement('p');
    text.textContent = entry.text;
    element.append(text);

    if (entry.choice !== undefined) {
      appendChoiceControl(element, run, entry.choice, handlers);
    }

    container.append(element);
  }
}

const MISSING_SELECTION = 'Sin selección';

function summaryUpgradeName(player: PlayerData, kind: DraftKind): string | undefined {
  if (kind === 'TECH') {
    const value = player.techUpgrade;
    if (value === undefined) return undefined;
    return getCatalogOption(TECH_UPGRADES, value)?.spanishName ?? value;
  }
  const upgrade = player.basicUpgrade;
  if (upgrade === undefined) return undefined;
  return getBasicUpgradeLabel(upgrade.type, upgrade.tier) || undefined;
}

function appendSummaryChoice(
  container: HTMLElement,
  run: CampaignRun,
  choice: ScenarioRewardChoice,
): void {
  const kind: DraftKind = choice === 'TECH_UPGRADE' ? 'TECH' : 'BASIC';
  const eligible = new Set(rewardUpgradeEligiblePlayers(run));
  for (const player of run.players) {
    if (!eligible.has(player.playerNumber)) continue;
    const line = document.createElement('span');
    line.textContent = `J${player.playerNumber} — ${
      summaryUpgradeName(player, kind) ?? MISSING_SELECTION
    }`;
    container.append(line);
  }
}

function appendSummaryEntry(
  container: HTMLElement,
  run: CampaignRun,
  entry: ScenarioReward,
): void {
  const element = document.createElement('div');
  element.dataset.role = 'scenario-reward-summary';
  element.dataset.reward = entry.id;

  const text = document.createElement('p');
  text.textContent = entry.text;
  element.append(text);

  if (entry.choice !== undefined) {
    appendSummaryChoice(element, run, entry.choice);
  }

  container.append(element);
}

export function appendScenarioRewardsSummary(
  container: HTMLElement,
  run: CampaignRun,
  scenarioKey: string,
): void {
  for (const entry of getScenarioRewards(run, scenarioKey)) {
    appendSummaryEntry(container, run, entry);
  }
}
