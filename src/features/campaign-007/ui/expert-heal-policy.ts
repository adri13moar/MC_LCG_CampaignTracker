import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign007HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign007, healCampaign007 } from '../domain/expert-heal';

const EXPLANATION =
  'Coloca 3 de amenaza en el esquema de misión para curar al héroe hasta sus puntos de vida impresos.';

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign007HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
};

export const campaign007ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign007(run, playerNumber, deps.heroLookup);
  },
  explanation: () => EXPLANATION,
  heal(run, playerNumber, deps) {
    const outcome = healCampaign007(run, playerNumber, deps.heroLookup);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `3 de amenaza en el esquema de misión: puntos de vida restaurados a ${outcome.printedHp}.`,
    };
  },
};
