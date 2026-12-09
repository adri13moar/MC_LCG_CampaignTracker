# Spec 008 — Installable Offline Web App

**Created**: 2026-12-03

**Status**: Accepted

**Input**: Developer goal: make the front end an installable web application that works offline, without changing campaign rules or adding runtime dependencies.

This feature’s requirements use the `F008-FR-xx` namespace. Older plans and tasks
cite `FR-...` without a namespace; map them by numeric suffix.

## 1. Context and objective

The application is a Vite-built single-page app with no backend. Campaign and scenario definitions are static JSON transcribed under `.sources/data/campaigns/`; all user data lives in Campaign Runs persisted through the dedicated IndexedDB data-access layer. The existing architecture keeps domain logic out of the UI and persists changes immediately with explicit failure handling and multi-tab synchronization.

This feature defines the application shell, installability and offline behavior needed to use the tracker as a downloadable app. It does not define campaign rules, new screens for campaign management, or changes to the persisted Campaign Run shape. `preview.html` is a development harness and stays outside the installable scope.

No implementation may start until this spec is accepted by the developer.

## 2. Needs

### Users / actors

- A player who installs the tracker on a phone, tablet or desktop and opens it without a network connection.
- A player who edits a Campaign Run offline and expects changes to be persisted and synchronized as before.
- A developer who verifies service worker registration, cache behavior, offline startup and update behavior in a real browser.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Install the app (Priority: P1)

The player installs the production build from a browser and launches it as a standalone application.

**Why this priority**: Installability is the stated goal and depends only on the production entry point.

**Independent Test**: Serve a production build over a secure origin and confirm that the browser reports the app as installable.

**Acceptance Scenarios**:

1. **Given** a production build with a valid manifest, **When** the app is served, **Then** the browser installability checks pass for name, icons, `start_url`, `scope` and standalone display.
2. **Given** the app has been installed, **When** it is launched, **Then** it opens in standalone mode without browser navigation chrome.
3. **Given** any player-facing text rendered by the installed app, **When** it is displayed, **Then** it is European Spanish without untranslated development prose.

### User Story 2 — Keep working offline (Priority: P1)

The player can reach the tracked campaign data and keep editing a Campaign Run while offline.

**Why this priority**: Offline use is the practical reason for installing the app and is the main data-integrity risk.

**Independent Test**: Load the app once, switch the browser to offline mode, reload, and open a campaign run detail screen.

**Acceptance Scenarios**:

1. **Given** the app shell has been cached by a previous load, **When** the browser is offline and the app starts, **Then** the application shell renders without a network request.
2. **Given** static campaign definitions are cached, **When** the player is offline, **Then** campaign and scenario definitions are readable from the cache.
3. **Given** the player edits a Campaign Run while offline, **When** the IndexedDB write succeeds, **Then** the change is persisted and the UI reports success only after persistence.
4. **Given** a transient IndexedDB failure while offline, **When** the data-access layer retries, **Then** the user is never told that the data was saved before the retry succeeds.
5. **Given** two tabs have the app open, **When** one tab changes a run while the other is offline, **Then** the existing multi-tab synchronization mechanism delivers the change when both tabs are active.
6. **Given** the app is reloaded while offline, **When** it starts, **Then** the last successfully persisted state is displayed.

### User Story 3 — Update the installed app (Priority: P2)

A new version of the app replaces the cached assets without losing user data.

**Why this priority**: Incorrect cache cleanup or storage migration would put Campaign Runs at risk.

**Independent Test**: Serve a second build with a changed cache version, reload the installed app and inspect storage.

**Acceptance Scenarios**:

1. **Given** a new service worker version is installed, **When** it activates, **Then** obsolete versioned caches are removed and no stale application shell is served.
2. **Given** an update is available, **When** the player is informed, **Then** the message is player-facing European Spanish and the choice is explicit.
3. **Given** a new IndexedDB schema version, **When** the update runs, **Then** the existing versioned upgrade transaction preserves Campaign Runs.

## 4. Functional requirements

### Manifest and entry point

- **F008-FR-01**: The production build SHALL include a Web App Manifest with a name and short name in European Spanish, icons in the sizes required by modern browsers, `start_url`, `scope`, `display: standalone`, and `theme_color` and `background_color` values sourced from the existing CSS custom properties.
- **F008-FR-02**: The service worker SHALL be registered only by the production entry point. `preview.html` SHALL NOT register a service worker.
- **F008-FR-03**: No backend calls SHALL be introduced for core features.

### Service worker and caching

- **F008-FR-04**: On install, the service worker SHALL precache the production application shell, manifest, icons and built same-origin assets referenced by `index.html`. The build has no separate campaign JSON request: campaign catalogs are TypeScript constants compiled into the JavaScript bundle, so no standalone JSON precache step exists.
- **F008-FR-05**: Cache names SHALL be versioned. Activation SHALL delete caches that belong to older versions.
- **F008-FR-06**: For navigation requests, the service worker SHALL serve the cached application shell when the network is unavailable. For same-origin static assets, the caching strategy SHALL be decided before acceptance and recorded as a developer decision.
- **F008-FR-07**: The service worker SHALL NOT own, copy or transform Campaign Run user data. All reads and writes SHALL continue to go through the existing data-access layer.

### Persistence and synchronization

- **F008-FR-08**: Immediate persistence, explicit failure reporting, automatic retry of transient failures and multi-tab synchronization SHALL behave offline exactly as they behave online.
- **F008-FR-09**: Schema evolution SHALL remain in versioned IndexedDB upgrade transactions; a service worker update SHALL NOT clear or replace user data stores.

### Constraints

- **F008-FR-10**: No runtime dependency SHALL be added. Any build-time PWA tooling MUST be justified against the constitution and approved by the developer before use.
- **F008-FR-11**: The installable UI SHALL remain responsive and optimized for mobile use, using native CSS with custom properties and no UI framework.
- **F008-FR-12**: Type checking, linting, language checks and tests SHALL keep passing with the same strictness as the current codebase.

## 5. Key entities

- **Web App Manifest**: Static metadata that makes the production build installable.
- **Service Worker**: Versioned cache owner for the application shell and built assets; never touches Campaign Run data.
- **Cache Version**: Identifier that groups precached assets so activation can remove obsolete caches.
- **Update Notice**: The explicit, player-facing prompt that asks whether to activate a new version.

## 6. Success criteria

- Automated tests remain limited to domain logic and the data-access layer, co-located with their sources. Visual components are verified manually and are exempt from snapshot tests.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass before the feature is considered complete.
- Manual and MCP-assisted verification uses Chrome DevTools MCP against `npm run preview`: inspect the manifest and service worker registration, Cache Storage contents, offline mode, IndexedDB stores, and synchronization across two tabs.
- Manual visual verification covers the install entry point, standalone launch, mobile viewport, offline startup and the update notice. Results are reported separately from automated test results.
- A reload while offline renders the shell and the last persisted Campaign Run state.
- Activating a new service worker removes only obsolete caches; Campaign Runs remain intact.

## 7. Assumptions

- The application is served from a secure origin, as required for service workers and installation.
- Deployment lives at the root path (`/`); no Vite `base` change is planned.
- Campaign definitions remain bundled TypeScript constants, so there is no runtime campaign JSON request to cache.
- Players accept the native browser install prompt; no custom install button is required.

## 8. Dependencies

- Vite production build and the existing `index.html` / `preview.html` entry points.
- The existing IndexedDB data-access layer, versioned upgrade transactions and tab synchronization.
- Shared CSS custom properties for manifest colors.
- Developer decisions D1–D8 below.

## 9. Out of scope

- Campaign rules, scenario behavior and campaign-specific data contracts.
- Changes to the Campaign Run shape, import/export format or backup semantics.
- New runtime dependencies or a UI framework.
- Offline editing of campaign definitions; definitions remain static and immutable.

## 10. Developer decisions applied

The developer accepted the following decisions on 2026-12-03. They are normative for this spec and close the earlier open questions.

| ID | Decision |
| --- | --- |
| D1 | Same-origin static assets use `cache-first`; versioned built assets and compiled campaign catalogs are served from the cache. Navigations skip the network when `navigator.onLine === false`; otherwise they use `network-first` with the cached shell as fallback. |
| D2 | Updates require an explicit player action; no automatic reload. Approved player-facing strings are `Hay una nueva versión disponible. ¿Actualizar ahora?`, `Actualizar` and `Ahora no`. |
| D3 | Installation relies only on the native browser prompt. No custom install button is added in this iteration. |
| D4 | Icons are local assets only: `icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, using an `MC` monogram in the effective primary colour with white text. The developer approved this artwork direction as part of D1–D8. |
| D5 | `preview.html` remains excluded from service worker registration. |
| D6 | F008-FR-04 is corrected as recorded in §4: the service worker precaches the production shell, manifest, icons and built assets; no standalone campaign JSON request exists. |
| D7 | `lang="en"` becomes `lang="es"` in `index.html` and `preview.html` as one small consistency fix. This is a metadata correction, not a change to player-visible wording. |
| D8 | Deployment is assumed at the root: `start_url` is `/` and `scope` is `/`. Subpath hosting is out of scope unless the developer approves a Vite `base` change before implementation. |

Manifest values are `Rastreador de Campañas de Marvel Champions` for `name` and `Rastreador MC` for `short_name`. `theme_color` copies the effective root token `--color-primary` (`#3B82F6`) and `background_color` copies `--surface-base` (`#FFFFFF`); webmanifest files cannot consume CSS variables, so the source tokens are recorded here instead of in a code comment.
