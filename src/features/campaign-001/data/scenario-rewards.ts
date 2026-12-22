/**
 * Campaign-001 scenario reward catalogue (D-192). Entries hold only decision or
 * manual-step instructions; bookkeeping already recorded in step 1 and automatic
 * rule outcomes are not restated here. Wording comes from the "Scenario Rewards"
 * table of `specs/campaigns/001-the-rise-of-red-skull/spec.md` in European Spanish.
 */
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { readScenarioData } from '../domain/scenario-data';

export type ScenarioRewardChoice = 'TECH_UPGRADE' | 'BASIC_UPGRADE';

export interface ScenarioReward {
  id: string;
  text: string;
  choice?: ScenarioRewardChoice;
}

interface ScenarioRewardDefinition {
  id: string;
  applies?(run: CampaignRun): boolean;
  text(run: CampaignRun): string;
  choice?: ScenarioRewardChoice;
}

function isExpert(run: CampaignRun): boolean {
  return run.campaignDifficulty === 'EXPERT';
}

function heroNames(run: CampaignRun, playerNumbers: readonly number[]): string[] {
  return run.players
    .filter((player) => playerNumbers.includes(player.playerNumber))
    .sort((left, right) => left.playerNumber - right.playerNumber)
    .map((player) => player.heroeName);
}

function joinNames(names: readonly string[], fallback: string): string {
  return names.length > 0 ? names.join(', ') : fallback;
}

const SCENARIO_REWARDS: Readonly<Record<string, readonly ScenarioRewardDefinition[]>> = {
  scenario1: [
    {
      id: 'scenario1-tech-upgrade',
      choice: 'TECH_UPGRADE',
      text: () =>
        'Cada jugador elige una mejora de Tecnología del conjunto «Campaña de Hydra» y la añade a su mazo.',
    },
  ],
  scenario2: [
    {
      id: 'scenario2-basic-upgrade',
      choice: 'BASIC_UPGRADE',
      text: () =>
        'Cada jugador puede elegir una mejora básica de ALTERACIÓN, unirla a la carta de su superhéroe y añadirla a su mazo.',
    },
  ],
  scenario5: [
    {
      id: 'scenario5-campaign-victory',
      text: () =>
        'Hydra es derrotada y los jugadores ganan la campaña; la conclusión se lee fuera de la aplicación.',
    },
    {
      id: 'scenario5-engaged-encounter-card',
      applies: isExpert,
      text: (run) => {
        const engaged = readScenarioData(run.scenarios.scenario4).playersEngagedWithEnemy;
        const names = joinNames(heroNames(run, engaged), 'ninguno');
        return `En Experto, cada jugador registrado como enfrentado a un enemigo en el escenario 4 recibe una carta de encuentro en la preparación: ${names}.`;
      },
    },
  ],
};

function evaluate(definition: ScenarioRewardDefinition, run: CampaignRun): ScenarioReward | undefined {
  if (definition.applies && !definition.applies(run)) return undefined;
  const reward: ScenarioReward = { id: definition.id, text: definition.text(run) };
  if (definition.choice) reward.choice = definition.choice;
  return reward;
}

export function getScenarioRewards(run: CampaignRun, scenarioKey: string): ScenarioReward[] {
  const definitions = SCENARIO_REWARDS[scenarioKey];
  if (definitions === undefined) return [];

  const rewards: ScenarioReward[] = [];
  for (const definition of definitions) {
    const reward = evaluate(definition, run);
    if (reward) rewards.push(reward);
  }
  return rewards;
}
