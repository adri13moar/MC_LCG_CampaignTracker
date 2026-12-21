import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign002HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign002, healCampaign002 } from '../domain/expert-heal';

const EXPLANATION =
  'Se restará 1 unidad de las unidades disponibles del jugador para curar al héroe hasta sus puntos de vida impresos.';

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign002HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  INSUFFICIENT_UNITS: 'No hay unidades disponibles suficientes.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
};

export const campaign002ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign002(run, playerNumber, deps.heroLookup);
  },
  explanation: () => EXPLANATION,
  heal(run, playerNumber, deps) {
    const outcome = healCampaign002(run, playerNumber, deps.heroLookup);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `Unidad gastada: puntos de vida restaurados a ${outcome.printedHp}.`,
    };
  },
};
