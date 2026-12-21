import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import type { ExpertHealPolicy } from '../../campaign-run-detail/domain/expert-heal';
import { CAMPAIGN_006_SCENARIO_KEYS } from '../domain/catalogs';
import type { Campaign006HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign006, healCampaign006 } from '../domain/expert-heal';

type HealScenarioKey = 'scenario2' | 'scenario3' | 'scenario4' | 'scenario5';

const ACCELERATION_EXPLANATION =
  'Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.';
const FACEDOWN_EXPLANATION =
  'Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.';

const EXPLANATIONS: Readonly<Record<HealScenarioKey, string>> = {
  scenario2: ACCELERATION_EXPLANATION,
  scenario3: FACEDOWN_EXPLANATION,
  scenario4: ACCELERATION_EXPLANATION,
  scenario5: FACEDOWN_EXPLANATION,
};

const RESULT_PREFIXES: Readonly<Record<HealScenarioKey, string>> = {
  scenario2: 'Ficha de aceleración colocada',
  scenario3: 'Carta de encuentro boca abajo',
  scenario4: 'Ficha de aceleración colocada',
  scenario5: 'Carta de encuentro boca abajo',
};

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign006HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  ALREADY_HEALED: 'Este jugador ya ha usado la curación en este escenario.',
};

function isHealScenarioKey(key: string): key is HealScenarioKey {
  return key !== 'scenario1' && CAMPAIGN_006_SCENARIO_KEYS.includes(key);
}

function activeHealScenarioKey(run: CampaignRun): HealScenarioKey | undefined {
  return CAMPAIGN_006_SCENARIO_KEYS.find(
    (key): key is HealScenarioKey =>
      isHealScenarioKey(key) && run.scenarios[key]?.status === 'CURRENT',
  );
}

export const campaign006ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign006(run, playerNumber, deps.heroLookup);
  },
  explanation(run) {
    const key = activeHealScenarioKey(run) ?? 'scenario2';
    return EXPLANATIONS[key];
  },
  heal(run, playerNumber, deps) {
    const outcome = healCampaign006(run, playerNumber, deps.heroLookup);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    const key = activeHealScenarioKey(outcome.run) ?? activeHealScenarioKey(run) ?? 'scenario2';
    return {
      ok: true,
      run: outcome.run,
      resultText: `${RESULT_PREFIXES[key]}: puntos de vida restaurados a ${outcome.printedHp}.`,
    };
  },
};
