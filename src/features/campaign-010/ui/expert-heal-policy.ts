import type {
  ExpertHealField,
  ExpertHealPolicy,
} from '../../campaign-run-detail/domain/expert-heal';
import type { Campaign010HealFailureReason } from '../domain/expert-heal';
import { canHealCampaign010, healCampaign010 } from '../domain/expert-heal';
import { readHeroeRec } from '../domain/run-fields';

const EXPLANATION =
  'Recibe 1 carta de encuentro boca abajo para curar daño igual al REC del héroe.';

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign010HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  INVALID_REC: 'Introduce un REC válido.',
};

function parseRawRec(raw: string | undefined): number {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return Number.NaN;
  return Number(trimmed);
}

export const campaign010ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign010(run, playerNumber, deps.heroLookup);
  },
  explanation: () => EXPLANATION,
  fields(run, playerNumber) {
    const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
    if (player === undefined || readHeroeRec(player) === undefined) {
      return [{ key: 'rec', kind: 'number', label: 'REC del héroe' } satisfies ExpertHealField];
    }
    return [];
  },
  heal(run, playerNumber, deps, input) {
    const recInput = input?.rec === undefined ? undefined : parseRawRec(input.rec);
    const outcome = healCampaign010(run, playerNumber, deps.heroLookup, recInput);
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `Carta de encuentro boca abajo: ${outcome.healed} puntos de vida curados.`,
    };
  },
};
