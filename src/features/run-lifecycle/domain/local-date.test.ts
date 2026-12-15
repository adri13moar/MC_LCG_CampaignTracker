import { describe, expect, it } from 'vitest';

import { localDateStamp } from './local-date';

describe('localDateStamp', () => {
  it('formats zero-padded local calendar dates as YYYY-MM-DD', () => {
    expect(localDateStamp(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
    expect(localDateStamp(new Date(2026, 11, 25, 0, 0))).toBe('2026-12-25');
  });

  it('uses local calendar getters instead of UTC or ISO conversion', () => {
    const date = new Date(2026, 11, 15, 12, 0);
    date.getFullYear = () => 2026;
    date.getMonth = () => 11;
    date.getDate = () => 15;
    date.toISOString = () => '2026-12-14T23:30:00.000Z';

    expect(localDateStamp(date)).toBe('2026-12-15');
  });
});
