import type {
  ExpertHealField,
  ExpertHealFieldOption,
  ExpertHealPolicy,
} from '../../campaign-run-detail/domain/expert-heal';
import { readHeroeRec } from '../domain/run-fields';
import type { Campaign008HealFailureReason } from '../domain/expert-heal';
import { healCampaign008 } from '../domain/expert-heal';
import { canHealCampaign008 } from '../domain/expert-heal';
import type { SecretDirector } from '../domain/secrets';

const EXPLANATION =
  'Coloca 1 contador de secreto en un entorno de Miembro de la Junta para curar daño igual al REC del héroe.';

const BOARD_MEMBER_OPTIONS: readonly ExpertHealFieldOption[] = [
  { value: 'medicalDirector', label: 'Director médico' },
  { value: 'surveillanceDirector', label: 'Director de vigilancia' },
  { value: 'operationsDirector', label: 'Directora de operaciones' },
];

const DIRECTOR_LABELS: Readonly<Record<SecretDirector, string>> = {
  medicalDirector: 'Director médico',
  surveillanceDirector: 'Director de vigilancia',
  operationsDirector: 'Directora de operaciones',
};

const HEAL_FAILURE_MESSAGES: Readonly<Record<Campaign008HealFailureReason, string>> = {
  NORMAL_DIFFICULTY: 'La curación Experta solo está disponible en Experto.',
  RUN_NOT_EDITABLE: 'La partida no es editable.',
  SCENARIO1_NOT_COMPLETE: 'Supera el escenario 1 antes de curar.',
  SCENARIO_NOT_ACTIVE: 'No hay un escenario en curso para curar.',
  UNKNOWN_PLAYER: 'Jugador desconocido.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  HP_NOT_DAMAGED: 'El héroe ya tiene sus puntos de vida completos.',
  INVALID_REC: 'Introduce un REC válido.',
  INVALID_BOARD_MEMBER: 'Selecciona un miembro de la Junta.',
};

function parseRawRec(raw: string | undefined): number {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return Number.NaN;
  return Number(trimmed);
}

export const campaign008ExpertHealPolicy: ExpertHealPolicy = {
  canHeal(run, playerNumber, deps) {
    return canHealCampaign008(run, playerNumber, deps.heroLookup);
  },
  explanation: () => EXPLANATION,
  fields(run, playerNumber) {
    const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
    const fields: ExpertHealField[] = [];
    if (player === undefined || readHeroeRec(player) === undefined) {
      fields.push({ key: 'rec', kind: 'number', label: 'REC del héroe' });
    }
    fields.push({
      key: 'boardMember',
      kind: 'select',
      label: 'Miembro de la Junta',
      initialValue: 'medicalDirector',
      options: BOARD_MEMBER_OPTIONS,
    });
    return fields;
  },
  heal(run, playerNumber, deps, input) {
    const outcome = healCampaign008(run, playerNumber, deps.heroLookup, {
      rec: parseRawRec(input?.rec),
      boardMember: input?.boardMember,
    });
    if (!outcome.ok) {
      return { ok: false, message: HEAL_FAILURE_MESSAGES[outcome.reason] };
    }
    return {
      ok: true,
      run: outcome.run,
      resultText: `Contador de secreto en ${DIRECTOR_LABELS[outcome.boardMember]}: ${outcome.healed} puntos de vida curados.`,
    };
  },
};
