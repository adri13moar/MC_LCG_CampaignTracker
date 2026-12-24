/**
 * Campaign-001 per-player election controls (TECH / basic ALTERATION upgrade
 * selects) moved out of the reward UI. Uniqueness, skip and `No seleccionar`
 * behavior is preserved; the control delegates to the given handlers.
 */
import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { BASIC_UPGRADES, TECH_UPGRADES } from '../data/catalogs';
import {
  rewardUpgradeEligiblePlayers,
  selectRewardUpgrade,
  type DraftKind,
} from '../domain/upgrades';

export type ScenarioRewardChoice = 'TECH_UPGRADE' | 'BASIC_UPGRADE';

export interface ScenarioRewardHandlers {
  apply(next: CampaignRun): void;
  notify(message: string): void;
}

const NO_SELECTION = 'No seleccionar';

function upgradeValue(player: PlayerData, kind: DraftKind): string | undefined {
  return kind === 'TECH' ? player.techUpgrade : player.basicUpgrade?.type;
}

export function appendChoiceControl(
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
