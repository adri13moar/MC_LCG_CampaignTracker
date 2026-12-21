import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import { OBLIGATIONS, getCatalogOption } from '../data/catalogs';
import { addRandomObligation, canHeal, type HealFailureReason } from '../domain/obligations';

const EXPLANATION =
  'Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.';

const HEAL_FAILURE_MESSAGES: Readonly<Record<HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'Las obligaciones solo existen en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'Todavía no puedes añadir obligaciones.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  LIMIT_REACHED: 'No se pueden añadir más opciones.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
};

export const campaign001ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHeal(run, playerNumber, deps.heroLookup);
  },
  explanation: () => EXPLANATION,
  heal(run, playerNumber, deps) {
    const outcome = addRandomObligation(run, playerNumber, deps.heroLookup, deps.random);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    const label =
      getCatalogOption(OBLIGATIONS, outcome.obligation)?.spanishName ?? outcome.obligation;
    return { ok: true, run: outcome.run, resultText: `Obligación añadida: ${label}` };
  },
};
