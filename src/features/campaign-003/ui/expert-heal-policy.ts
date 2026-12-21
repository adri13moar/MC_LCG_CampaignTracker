import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign003HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign003, healCampaign003 } from '../domain/expert-heal';
import { CAMPAIGN_003_SCENARIO_KEYS } from '../domain/scenarios';

const SCENARIO2_EXPLANATION =
  'Coloca 1 ficha de aceleración en uno de los esquemas principales para curar al héroe hasta sus puntos de vida impresos.';
const MAIN_SCHEME_EXPLANATION =
  'Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.';

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign003HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
};

function activeScenarioKey(run: CampaignRun): string | undefined {
  return CAMPAIGN_003_SCENARIO_KEYS.find(
    (key) => key !== 'scenario1' && run.scenarios[key]?.status === 'CURRENT',
  );
}

export const campaign003ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign003(run, playerNumber, deps.heroLookup);
  },
  explanation(run) {
    return activeScenarioKey(run) === 'scenario2'
      ? SCENARIO2_EXPLANATION
      : MAIN_SCHEME_EXPLANATION;
  },
  heal(run, playerNumber, deps) {
    const outcome = healCampaign003(run, playerNumber, deps.heroLookup);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `Ficha de aceleración colocada: puntos de vida restaurados a ${outcome.printedHp}.`,
    };
  },
};
