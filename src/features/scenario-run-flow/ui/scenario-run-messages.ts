import type { PresentationAccessErrorCode } from '../domain/presentation-types';

export const SCENARIO_RUN_ERROR_MESSAGES: Readonly<Record<PresentationAccessErrorCode, string>> = {
  PLACEHOLDER_CAMPAIGN: 'Esta campaña todavía no está disponible.',
  UNMAPPED_SCENARIO: 'No se pudo encontrar este escenario en la campaña.',
  MISSING_ENTRY: 'Faltan instrucciones de la presentación de este escenario.',
  INVALID_PRESENTATION: 'La presentación de este escenario no supera la validación.',
  UNKNOWN_CAMPAIGN: 'No se pudo identificar la campaña de esta partida.',
};

export function scenarioRunErrorMessage(code: PresentationAccessErrorCode): string {
  return SCENARIO_RUN_ERROR_MESSAGES[code];
}

export const SET_ICON_ACCESSIBLE_LABEL = 'icono de conjunto';

export const PER_PLAYER_TOTAL_SEPARATOR = ' · ';
export const PER_PLAYER_TOTAL_PER_PLAYER_WORD = 'por jugador';
export const PER_PLAYER_TOTAL_TOTAL_WORD = 'total';
export const PER_PLAYER_TOTAL_LABEL_SEPARATOR = ': ';

export function formatPerPlayerTotal(
  perPlayer: number,
  total: number,
  sourceLabel: string,
): string {
  return (
    `${perPlayer} ${PER_PLAYER_TOTAL_PER_PLAYER_WORD}` +
    `${PER_PLAYER_TOTAL_SEPARATOR}${PER_PLAYER_TOTAL_TOTAL_WORD}` +
    `${PER_PLAYER_TOTAL_LABEL_SEPARATOR}${total}` +
    `${PER_PLAYER_TOTAL_SEPARATOR}${sourceLabel}` +
    `${PER_PLAYER_TOTAL_LABEL_SEPARATOR}${perPlayer}`
  );
}
