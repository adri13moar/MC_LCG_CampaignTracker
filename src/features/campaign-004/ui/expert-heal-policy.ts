import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign004HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign004, healCampaign004 } from '../domain/expert-heal';
import { CAMPAIGN_004_SCENARIO_KEYS } from '../domain/scenarios';

type ActiveHealScenarioKey = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5';

const SCENARIO_HEAL_CARDS: Readonly<Record<ActiveHealScenarioKey, number>> = {
  scenario2: 1,
  scenario3: 2,
  scenario4: 2,
  scenario5: 3,
};

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign004HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
};

function activeScenarioKey(run: CampaignRun): ActiveHealScenarioKey | undefined {
  return CAMPAIGN_004_SCENARIO_KEYS.find(
    (key): key is ActiveHealScenarioKey =>
      key !== 'scenario1' && run.scenarios[key]?.status === 'CURRENT',
  );
}

function healCards(run: CampaignRun): number {
  const key = activeScenarioKey(run);
  return key === undefined ? 1 : SCENARIO_HEAL_CARDS[key];
}

function cardsLabel(count: number): string {
  return `${count} carta${count === 1 ? '' : 's'} de encuentro boca abajo`;
}

export const campaign004ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign004(run, playerNumber, deps.heroLookup);
  },
  explanation(run) {
    return `Recibe ${cardsLabel(healCards(run))} para curar al héroe hasta sus puntos de vida impresos.`;
  },
  heal(run, playerNumber, deps) {
    const outcome = healCampaign004(run, playerNumber, deps.heroLookup);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `${cardsLabel(healCards(outcome.run))}: puntos de vida restaurados a ${outcome.printedHp}.`,
    };
  },
};
