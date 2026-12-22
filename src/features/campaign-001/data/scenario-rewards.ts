/**
 * Campaign-001 scenario reward catalogue. Entries map one-to-one to the
 * "Scenario Rewards" table of `specs/campaigns/001-the-rise-of-red-skull/spec.md`
 * and render the victory instructions in European Spanish. No rule outside that
 * table is introduced here.
 */
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { RESCUED_ALLIES, getCatalogOption } from './catalogs';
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

function defeatedPlayers(run: CampaignRun): string[] {
  return run.players
    .filter((player) => player.currentHp === 0)
    .sort((left, right) => left.playerNumber - right.playerNumber)
    .map((player) => player.heroeName);
}

function rescuedAllyAssignments(run: CampaignRun): string[] {
  return run.players
    .slice()
    .sort((left, right) => left.playerNumber - right.playerNumber)
    .flatMap((player) => {
      const keys = player.rescuedAlly ?? [];
      if (keys.length === 0) return [];
      const names = keys.map((key) => getCatalogOption(RESCUED_ALLIES, key)?.spanishName ?? key);
      return [`${player.heroeName}: ${names.join(', ')}`];
    });
}

function removedAllyLabels(run: CampaignRun): string[] {
  return readScenarioData(run.scenarios.scenario4).alliesRemovedFromCampaign.map(
    (entry) => getCatalogOption(RESCUED_ALLIES, entry)?.spanishName ?? entry,
  );
}

const EXPERT_HEALTH_TEXT =
  'En Experto, anota la salud restante de cada superhéroe (hasta su salud básica) y las cartas añadidas a su mazo.';

const EXPERT_REWARD: ScenarioRewardDefinition = {
  id: 'expert',
  applies: isExpert,
  text: () => EXPERT_HEALTH_TEXT,
};

const EXPERT_DEFEATED_PLAYERS: ScenarioRewardDefinition = {
  id: 'expert-defeated-players',
  applies: (run) => isExpert(run) && defeatedPlayers(run).length > 0,
  text: (run) =>
    `En Experto, los jugadores derrotados (salud restante 0) no aplican las instrucciones de victoria: ${joinNames(defeatedPlayers(run), 'ninguno')}.`,
};

function expertEntry(id: string): ScenarioRewardDefinition {
  return { ...EXPERT_REWARD, id };
}

const SCENARIO_REWARDS: Readonly<Record<string, readonly ScenarioRewardDefinition[]>> = {
  scenario1: [
    {
      id: 'scenario1-tech-upgrade',
      choice: 'TECH_UPGRADE',
      text: () =>
        'Cada jugador elige una mejora de Tecnología del conjunto «Campaña de Hydra» y la añade a su mazo.',
    },
    {
      id: 'scenario1-experimental-weapons',
      text: () =>
        'Anota el nombre de cada accesorio de Armas experimentales que haya entrado en juego.',
    },
    expertEntry('scenario1-expert'),
  ],
  scenario2: [
    {
      id: 'scenario2-delay-counters',
      text: () => 'Anota el número de contadores de retraso que quedan en el plan principal.',
    },
    {
      id: 'scenario2-basic-upgrade',
      choice: 'BASIC_UPGRADE',
      text: () =>
        'Cada jugador puede elegir una mejora básica de ALTERACIÓN, unirla a la carta de su superhéroe y añadirla a su mazo.',
    },
    expertEntry('scenario2-expert'),
  ],
  scenario3: [
    {
      id: 'scenario3-rescued-allies',
      text: (run) => {
        const assignments = rescuedAllyAssignments(run);
        const suffix = assignments.length > 0 ? ` ${assignments.join('; ')}.` : '';
        return `Cada jugador que rescató al menos un aliado del conjunto de encuentro del Supervisor lo añade a su mazo y anota su nombre.${suffix}`;
      },
    },
    expertEntry('scenario3-expert'),
  ],
  scenario4: [
    {
      id: 'scenario4-engaged-players',
      text: (run) => {
        const engaged = readScenarioData(run.scenarios.scenario4).playersEngagedWithEnemy;
        const names = joinNames(heroNames(run, engaged), 'ninguno');
        return `Cada jugador enfrentado a un enemigo debe anotarlo: ${names}.`;
      },
    },
    {
      id: 'scenario4-allies-removed',
      applies: (run) => !readScenarioData(run.scenarios.scenario4).hydraPrisonDefeated,
      text: (run) => {
        const names = joinNames(removedAllyLabels(run), 'ninguno');
        return `Anota los aliados retirados: ${names}. No pueden incluirse en ningún mazo durante el resto de la campaña.`;
      },
    },
    {
      id: 'scenario4-superior-upgrade',
      applies: (run) => readScenarioData(run.scenarios.scenario4).hydraPrisonDefeated,
      text: (run) => {
        const heroMode = readScenarioData(run.scenarios.scenario4).playersEndedInHeroMode;
        const names = joinNames(heroNames(run, heroMode), 'ninguno');
        return `Solo los jugadores que adoptaron su identidad de Héroe pueden sustituir su mejora básica de ALTERACIÓN por su versión superior: ${names}.`;
      },
    },
    expertEntry('scenario4-expert'),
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
    {
      id: 'scenario5-expert-loss',
      applies: isExpert,
      text: () =>
        'En Experto, si los jugadores pierden el escenario 5, pierden la campaña.',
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
  if (isExpert(run)) {
    const excluded = evaluate(EXPERT_DEFEATED_PLAYERS, run);
    if (excluded) rewards.push(excluded);
  }
  return rewards;
}
