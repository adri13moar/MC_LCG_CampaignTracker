/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

import { manifestData } from './src/pwa/manifest-data'

function webAppManifest(): Plugin {
  const body = JSON.stringify(manifestData, null, 2)

  return {
    name: 'web-app-manifest',
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(body)
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: body,
      })
    },
  }
}

export default defineConfig({
  plugins: [webAppManifest()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.ts'],
  },
})
