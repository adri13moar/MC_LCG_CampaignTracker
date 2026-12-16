import type { Campaign004MutationError } from '../domain/reputation';

const DEFAULT_MESSAGE = 'No se pudo aplicar el cambio de campaña.';

const MESSAGES: Readonly<Record<Campaign004MutationError, string>> = {
  RUN_NOT_IN_PROGRESS: 'La partida no está en curso.',
  UNKNOWN_SCENARIO: 'Escenario desconocido.',
  SCENARIO_NOT_CURRENT: 'Ese escenario no está en curso.',
  SCENARIO_NOT_FAILED: 'Ese escenario no está fallido.',
  INVALID_VICTORY_POINTS: 'Los puntos de Victoria deben ser un entero igual o mayor que 0.',
  UNKNOWN_COMMUNITY_CARD: 'La carta de Servicio Comunitario no es válida.',
  COMMUNITY_CARD_UNAVAILABLE: 'Esa carta ya está asignada a otro escenario.',
  COMMUNITY_CATALOG_UNAVAILABLE: 'No hay cartas de Servicio Comunitario disponibles.',
  INVALID_NIGHTMARE_COUNT: 'Pesadilla despierta debe ser un entero igual o mayor que 0.',
  UNKNOWN_VILLAIN: 'El villano no pertenece al catálogo de Asalto Siniestro.',
  VILLAIN_ALREADY_SELECTED: 'Ese villano ya está en la lista.',
  VILLAIN_LIMIT_REACHED: 'No puedes registrar más de seis villanos.',
  INVALID_FINAL_SCORE: 'La puntuación final debe ser un entero entre 0 y 25.',
  UNKNOWN_PLAYER: 'No se encontró al jugador.',
  ASSET_LOCKED: 'Esa carta todavía no está desbloqueada por la reputación.',
  ASSET_TOO_LONG: 'El nombre de la carta no puede superar los 50 caracteres.',
  SHIELD_TECH_LOCKED: 'Las Tecnologías de S.H.I.E.L.D. se desbloquean en el nivel 1.',
  SHIELD_CARD_UNAVAILABLE: 'Esa carta ya pertenece a otro jugador o no está disponible.',
  NO_OSBORN_THRESHOLD_PENDING: 'No hay ningún umbral de Tecnología de Osborn pendiente.',
  UNKNOWN_OSBORN_CARD: 'El accesorio de Osborn no es válido.',
  OSBORN_CARD_ALREADY_ADDED: 'Ese accesorio ya está registrado.',
  OSBORN_CATALOG_UNAVAILABLE: 'No hay catálogo de Tecnologías de Osborn disponible.',
  FAILED_NOT_ALLOWED: 'La derrota solo se puede registrar en el último escenario en Experto.',
  UNKNOWN_HERO: 'No se encontró el héroe en el catálogo.',
  INVALID_HP: 'Los puntos de vida no son válidos.',
  NO_SCENARIO_TO_RESET: 'No hay ningún escenario superado que reiniciar.',
  NO_SCENARIO_TO_START: 'No hay ningún escenario pendiente que empezar.',
  SCENARIO_ALREADY_CURRENT: 'Ya hay un escenario en curso.',
};

export function campaign004ErrorMessage(error: Campaign004MutationError): string {
  return MESSAGES[error] ?? DEFAULT_MESSAGE;
}
