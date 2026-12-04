import { describe, expect, it } from 'vitest';

import { UPDATE_NOTICE_STRINGS, nextUpdateNoticeState } from './update-notice';

const STATES = ['hidden', 'available', 'dismissed', 'applied'] as const;
const ACTIONS = ['available', 'dismiss', 'apply'] as const;

const EXPECTED_TRANSITIONS: Readonly<Record<string, string>> = {
  'hidden:available': 'available',
  'available:dismiss': 'dismissed',
  'available:apply': 'applied',
  'dismissed:apply': 'applied',
};

describe('UPDATE_NOTICE_STRINGS', () => {
  it('returns the three approved European Spanish strings exactly', () => {
    expect(UPDATE_NOTICE_STRINGS).toEqual({
      message: 'Hay una nueva versión disponible. ¿Actualizar ahora?',
      confirm: 'Actualizar',
      dismiss: 'Ahora no',
    });
  });
});

describe('nextUpdateNoticeState', () => {
  it.each(Object.entries(EXPECTED_TRANSITIONS))(
    'transitions %s to the expected state',
    (key, expected) => {
      const [state, action] = key.split(':') as [
        (typeof STATES)[number],
        (typeof ACTIONS)[number],
      ];

      expect(nextUpdateNoticeState(state, action)).toBe(expected);
    },
  );

  it('returns the same state for every other combination', () => {
    for (const state of STATES) {
      for (const action of ACTIONS) {
        if (`${state}:${action}` in EXPECTED_TRANSITIONS) {
          continue;
        }

        expect(nextUpdateNoticeState(state, action)).toBe(state);
      }
    }
  });

  it('only returns the next state without mutating the DOM or reloading', () => {
    const before = document.documentElement.outerHTML;
    const href = window.location.href;

    const result = nextUpdateNoticeState('hidden', 'available');

    expect(typeof result).toBe('string');
    expect(document.documentElement.outerHTML).toBe(before);
    expect(window.location.href).toBe(href);
  });
});
