# Implementation Plan — Spec 008

## 1. Technical approach

1. **Build-time manifest, no runtime dependency.** A small Vite plugin in `vite.config.ts`
   serializes `manifestData` from `src/pwa/manifest-data.ts` and emits
   `manifest.webmanifest` in the build (and serves it in development). `index.html` links the
   manifest, declares the theme colour and keeps the Apple touch icon.
2. **Static service worker.** `public/sw.js` owns a versioned cache (`mc-tracker-vN`). On
   install it fetches `/index.html`, derives the hashed `/assets/...` URLs from the markup and
   precaches the shell, manifest, icons and built assets. Activation deletes older
   `mc-tracker-*` caches and calls `clients.claim()`.
3. **Fetch strategy (D1).** Navigations are served from the cached shell when
   `navigator.onLine === false`, otherwise network-first with the cached shell as fallback.
   Same-origin static assets are cache-first with a network fill; non-GET and cross-origin
   requests are ignored.
4. **Production-only registration.** `src/pwa/register-service-worker.ts` registers `/sw.js`
   with scope `/` only when `import.meta.env.PROD` and a service worker container exist.
   `index.html` bootstraps it through `src/pwa/bootstrap.ts`; `preview.html` never imports it
   (D5).
5. **Explicit update flow.** `src/pwa/update-notice.ts` is a pure state machine. When a waiting
   worker appears, `bootstrap.ts` shows the banner from `src/pwa/update-banner.ts`; `Actualizar`
   posts `SKIP_WAITING`, and `controllerchange` reloads only after the notice state is
   `applied`. `Ahora no` dismisses without reloading (D2).
6. **User data untouched.** Campaign Runs stay in IndexedDB behind the spec 004 repository; the
   service worker never reads or writes them (F008-FR-07 and F008-FR-09).

## 2. File layout

- `vite.config.ts` — manifest plugin and Vite/Vitest configuration.
- `index.html` — manifest link, theme colour, Apple touch icon and bootstrap entry.
- `src/pwa/manifest-data.ts` — typed, immutable manifest values.
- `src/pwa/register-service-worker.ts` — production and container guards.
- `src/pwa/update-notice.ts` — pure notice state machine and approved strings.
- `src/pwa/update-banner.ts` and `src/pwa/update-banner.css` — accessible banner view.
- `src/pwa/bootstrap.ts` — registration, waiting-worker detection and apply/dismiss wiring.
- `public/sw.js` — install/activate/fetch handlers and `SKIP_WAITING`.
- `public/icons/icon-192.png`, `icon-512.png` and `icon-maskable-512.png` — local icons.

## 3. Sequencing (TDD)

1. RED tests for the manifest values and icons; GREEN `manifest-data.ts`, the Vite plugin and
   the `index.html` links.
2. RED tests for the registration guards and root scope; GREEN the registration module and the
   bootstrap entry.
3. RED tests for the notice strings and transitions; GREEN the pure state machine, the banner
   and the bootstrap wiring.
4. Implement the service worker handlers; there is no unit harness for `public/sw.js`, so the
   cache and offline behaviour are verified in a real browser.
5. Run the full validation suite and the Chrome DevTools MCP checklist.

## 4. Key decisions

- D1: Same-origin static assets are cache-first; navigations skip the network when offline and
  are otherwise network-first with the cached shell as fallback.
- D2: Updates require an explicit `Actualizar` action; no automatic reload.
- D3: Installation relies only on the native browser prompt.
- D4: Icons are local PNG assets with the approved monogram direction.
- D5: `preview.html` remains excluded from service worker registration.
- D6: The worker precaches the shell, manifest, icons and built assets; there is no standalone
  campaign JSON request.
- D7: `lang="es"` is used in `index.html` and `preview.html`.
- D8: Deployment is assumed at the root (`start_url` and `scope` are `/`).

## 5. Risks and mitigations

- **Stale application shell:** `CACHE_VERSION` must be bumped on every release that changes
  built assets; the install step derives asset URLs from the generated `index.html`.
- **Mixed shell and assets:** navigations never overwrite the cached shell, so a new
  `index.html` cannot be paired with assets that are not cached yet.
- **Update loops:** the pure state machine only reloads once the notice reaches `applied`;
  dismissing never reloads.
- **`preview.html` leak:** registration lives in a separate module imported only by the
  production entry point and is guarded by `import.meta.env.PROD`.
- **Manifest drift:** a test pins the approved names, colours and icon list because a
  webmanifest cannot read CSS custom properties.
