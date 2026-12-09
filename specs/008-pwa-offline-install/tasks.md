# TDD Tasks — Spec 008

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Manifest and entry point (F008-FR-01, D1, D4, D7, D8)

- [x] T001 `[R]` Test the approved name, short name, root start/scope, standalone display,
      theme and background colours and the three icons in `src/pwa/manifest-data.test.ts`.
- [x] T002 `[G]` Add `src/pwa/manifest-data.ts` and the Vite manifest plugin in
      `vite.config.ts`.
- [x] T003 `[G]` Link `/manifest.webmanifest`, the theme colour and the Apple touch icon from
      `index.html`; set `lang="es"` (D7).

## Block 2 — Service worker and caching (F008-FR-04–F008-FR-07, D1, D6)

- [x] T004 `[G]` Implement `public/sw.js`: versioned cache, shell and asset precache,
      activation cleanup, navigation and asset handlers and `SKIP_WAITING`.
- [ ] T005 `[V]` Verify in Chrome DevTools MCP that Cache Storage contains the shell, manifest,
      icons and hashed assets and that activation removes only older `mc-tracker-*` caches.
- [ ] T006 `[V]` Verify an offline reload renders the shell and the last persisted run state.

## Block 3 — Registration (F008-FR-02, D5)

- [x] T007 `[R]` Test production-only, container-only registration and the `/sw.js` scope in
      `src/pwa/register-service-worker.test.ts`.
- [x] T008 `[G]` Implement `src/pwa/register-service-worker.ts` and wire
      `src/pwa/bootstrap.ts`.
- [ ] T009 `[V]` Confirm `preview.html` does not register a service worker.

## Block 4 — Update notice (F008-FR-05, D2)

- [x] T010 `[R]` Test the approved strings and the notice transitions in
      `src/pwa/update-notice.test.ts`.
- [x] T011 `[G]` Implement `src/pwa/update-notice.ts`, `src/pwa/update-banner.ts` and
      `src/pwa/update-banner.css`.
- [x] T012 `[G]` Wire the banner to the waiting worker, `SKIP_WAITING` and the post-apply
      reload in `src/pwa/bootstrap.ts`.
- [ ] T013 `[V]` Verify the update banner, `Actualizar` and `Ahora no` against a second build
      with a bumped cache version.

## Block 5 — Persistence and synchronization (F008-FR-08, F008-FR-09)

- [ ] T014 `[V]` Verify offline IndexedDB writes keep immediate persistence, retry and explicit
      failure reporting.
- [ ] T015 `[V]` Verify two tabs still synchronize while one is offline.

## Block 6 — Validation and manual checks (F008-FR-11, F008-FR-12)

- [x] T016 `[V]` Run `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang`.
- [ ] T017 `[V]` Complete the installability, standalone launch, mobile and update-notice
      manual checks.

## Verification status

Implementation is complete and the automated checks pass. The browser and MCP checks (T005,
T006, T009, T013, T014, T015 and T017) remain for the developer.
