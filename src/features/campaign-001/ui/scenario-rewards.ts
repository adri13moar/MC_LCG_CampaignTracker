/**
 * Campaign-001 reward step rendering. Lists the Spanish victory instructions
 * that apply to the run and renders optional per-player upgrade choices. No
 * persistence or notification happens here.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import {
  BASIC_UPGRADES,
  TECH_UPGRADES,
  getBasicUpgradeLabel,
  getCatalogOption,
} from '../data/catalogs';
import {
  getScenarioRewards,
  type ScenarioReward,
  type ScenarioRewardChoice,
} from '../data/scenario-rewards';
import {
  rewardUpgradeEligiblePlayers,
  selectRewardUpgrade,
  type DraftKind,
} from '../domain/upgrades';

export interface ScenarioRewardHandlers {
  apply(next: CampaignRun): void;
  notify(message: string): void;
}

const NO_SELECTION = 'No seleccionar';

function upgradeValue(player: PlayerData, kind: DraftKind): string | undefined {
  return kind === 'TECH' ? player.techUpgrade : player.basicUpgrade?.type;
}

function appendChoiceControl(
  container: HTMLElement,
  run: CampaignRun,
  choice: ScenarioRewardChoice,
  handlers: ScenarioRewardHandlers,
): void {
  const kind: DraftKind = choice === 'TECH_UPGRADE' ? 'TECH' : 'BASIC';
  const role = kind === 'TECH' ? 'tech-upgrade-select' : 'basic-upgrade-select';
  const options = kind === 'TECH' ? TECH_UPGRADES : BASIC_UPGRADES;
  const labelPrefix = kind === 'TECH' ? 'Mejora de Tecnología' : 'Mejora básica';
  const eligible = new Set(rewardUpgradeEligiblePlayers(run));

  for (const player of run.players) {
    if (!eligible.has(player.playerNumber)) continue;

    const takenByOthers = new Set(
      run.players
        .filter((candidate) => candidate.playerNumber !== player.playerNumber)
        .map((candidate) => upgradeValue(candidate, kind))
        .filter((value): value is string => value !== undefined),
    );

    const label = document.createElement('label');
    label.append(document.createTextNode(player.heroeName));

    const select = document.createElement('select');
    select.dataset.role = role;
    select.dataset.player = String(player.playerNumber);
    select.setAttribute('aria-label', `${labelPrefix} — ${player.heroeName}`);

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = NO_SELECTION;
    select.append(placeholder);

    for (const option of options) {
      if (takenByOthers.has(option.key)) continue;
      const choiceOption = document.createElement('option');
      choiceOption.value = option.key;
      choiceOption.textContent = option.spanishName;
      select.append(choiceOption);
    }

    select.value = upgradeValue(player, kind) ?? '';
    select.addEventListener('change', () => {
      const value = select.value === '' ? undefined : select.value;
      handlers.apply(selectRewardUpgrade(run, kind, player.playerNumber, value));
    });

    label.append(select);
    container.append(label);
  }
}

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
