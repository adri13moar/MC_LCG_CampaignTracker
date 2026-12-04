export type UpdateNoticeState = 'hidden' | 'available' | 'dismissed' | 'applied';

export type UpdateNoticeAction = 'available' | 'dismiss' | 'apply';

export const UPDATE_NOTICE_STRINGS = {
  message: 'Hay una nueva versión disponible. ¿Actualizar ahora?',
  confirm: 'Actualizar',
  dismiss: 'Ahora no',
} as const;

const TRANSITIONS: Readonly<
  Record<UpdateNoticeState, Partial<Record<UpdateNoticeAction, UpdateNoticeState>>>
> = {
  hidden: { available: 'available' },
  available: { dismiss: 'dismissed', apply: 'applied' },
  dismissed: { apply: 'applied' },
  applied: {},
};

/**
 * Pure update-notice state machine. Applying an action never reloads or
 * touches the DOM; the caller owns those side effects.
 */
export function nextUpdateNoticeState(
  state: UpdateNoticeState,
  action: UpdateNoticeAction,
): UpdateNoticeState {
  return TRANSITIONS[state][action] ?? state;
}
