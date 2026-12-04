import { describe, expect, it } from 'vitest';

import { manifestData } from './manifest-data';

const EXPECTED_ICONS = [
  {
    src: '/icons/icon-192.png',
    sizes: '192x192',
    type: 'image/png',
  },
  {
    src: '/icons/icon-512.png',
    sizes: '512x512',
    type: 'image/png',
  },
  {
    src: '/icons/icon-maskable-512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'maskable',
  },
];

describe('manifestData', () => {
  it('declares the approved European Spanish name and short name', () => {
    expect(manifestData.name).toBe('Rastreador de Campañas de Marvel Champions');
    expect(manifestData.short_name).toBe('Rastreador MC');
  });

  it('targets the root deployment and standalone display', () => {
    expect(manifestData.start_url).toBe('/');
    expect(manifestData.scope).toBe('/');
    expect(manifestData.display).toBe('standalone');
  });

  it('uses the approved theme and background colours', () => {
    expect(manifestData.theme_color).toBe('#3B82F6');
    expect(manifestData.background_color).toBe('#FFFFFF');
  });

  it('declares the 192, 512 and maskable PNG icons', () => {
    expect(manifestData.icons).toEqual(expect.arrayContaining(EXPECTED_ICONS));
  });
});
