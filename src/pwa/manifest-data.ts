export interface ManifestIcon {
  readonly src: string;
  readonly sizes: string;
  readonly type: string;
  readonly purpose?: 'any' | 'maskable';
}

export interface WebAppManifest {
  readonly name: string;
  readonly short_name: string;
  readonly start_url: string;
  readonly scope: string;
  readonly display: 'browser' | 'fullscreen' | 'minimal-ui' | 'standalone';
  readonly theme_color: string;
  readonly background_color: string;
  readonly icons: readonly ManifestIcon[];
}

/**
 * Web App Manifest values approved in spec 008 (D1-D8).
 *
 * `theme_color` mirrors `--color-primary` and `background_color` mirrors
 * `--surface-base`; a webmanifest cannot read CSS custom properties.
 */
export const manifestData = {
  name: 'Rastreador de Campañas de Marvel Champions',
  short_name: 'Rastreador MC',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: '#3B82F6',
  background_color: '#FFFFFF',
  icons: [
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
  ],
} as const satisfies WebAppManifest;
