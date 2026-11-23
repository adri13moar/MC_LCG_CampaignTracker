# Implementation Plan: Campaign Selection Page

**Branch**: `001-campaign-selection` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-campaign-selection/spec.md`

## Summary

Implement the campaign selection screen as the app entry point. It loads a static, versioned campaign catalog, orders it by `campaignId` ascending, renders campaign cards, and navigates to the run-selection screen for the chosen campaign. No campaign rules are invented; campaign content remains static and active-scope campaigns are limited to 001–008,010.

## Technical Context

**Language/Version**: TypeScript 5.8, ES2020 target, ESNext modules (bundler resolution)

**Primary Dependencies**: Vite 7, Vitest 4, jsdom 30, ESLint 9, TypeScript ESLint 8. No UI framework and no runtime dependencies.

**Storage**: No user-data persistence for campaign definitions. Catalog is static/versioned app data derived from approved metadata and existing `.sources/data/campaigns/` transcriptions as external inputs; runtime reads catalog data only. Runs remain in IndexedDB via existing 004 seam.

**Testing**: Vitest + jsdom. Automated tests cover catalog loading, filtering active scope, ordering, and error/empty states (D-05, RF-1, RF-2). Responsive grid and visual presentation are manually verified.

**Target Platform**: Modern browsers, offline/PWA capable, mobile-first responsive UI.

**Project Type**: Single-page web application (no backend).

**Performance Goals**: No numeric target; catalog is small (12 defined campaigns, 9 active).

**Constraints**: Offline-first; no backend calls for core features; European Spanish UI text. No URL deep links/routing restoration (D-04). No campaign editing/creation/deletion. No search/filter.

**Scale/Scope**: 9 active campaigns displayed; 009+102 out of scope and 101 blocked must not appear as selectable active campaigns.

## Constitution Check

*GATE: Pass before implementation and re-check after design.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. Architecture and Pattern Fidelity | PASS | Feature-based `src/features/campaign-selection/`; catalog loading in data/domain layer, rendering in UI; no campaign-specific rule invention. |
| II. Strict Typing and Proportional Simplicity | PASS | Typed catalog model; no `any`; no generic catalog framework. |
| III. Test-First Development | PASS | Failing tests before catalog/filter/order/error logic; manual demo for responsive grid. |
| IV. Justified Dependencies Only | PASS | No new dependencies. Static JSON/TS catalog uses platform/bundler capabilities. |
| V. Specification Before Code and Language Discipline | PASS | Spec 001 accepted with D-01-D-05; campaign contracts respected; docs/code English, UI Spanish. |

No violation requires a Complexity Tracking entry.

## Specification Precedence

This feature follows `specs/README.md` and `specs/campaigns/README.md`:

- `specs/001-campaign-selection/spec.md` defines observable behavior (RF-1–RF-6).
- `specs/campaigns/data_spec.md` defines catalog metadata contract: `campaignId`, `campaignSpanishName`, optional `description` (ES, max 160), cover path `public/campaigns/{campaignId}/cover.webp`, ordered by `campaignId` ascending; `.sources/data/campaigns/` remain external transcription inputs.
- `specs/campaigns/README.md` defines active scope and exclusions: 009+102 grouped out of scope, 101 blocked.
- `specs/003-selection-visual/spec.md` owns visual appearance; 001 provides behavior/state hooks.

**Requirement ID mapping**: Historical feature specs use `RF-*` (001/002) and `RV-*` (003); `/speckit.analyze` examples use `FR-*`/`SC-*`. In this plan, the spec prefixes are authoritative and map 1:1 to analyzer requirement keys for traceability only. P7 (unifying the `FR-###`/`SHALL` convention) remains deferred; spec IDs are not renamed.

## Story Priority Map

| Story | Spec refs | Priority | Rationale |
|---|---|---|---|
| H1 - View campaigns | RF-1, RF-2, RF-3, RF-5 | P1 | Entry point of the app. |
| H2 - Select campaign | RF-4 | P1 | Required to reach run selection. |
| H3 - Identify campaign | RF-3 | P1 | Card content required by RF-3; implemented with H1. |

## Design Decisions

### Catalog source

Create a small static catalog module owned by the app, typed by the common contract, containing only active campaigns (001–008,010). Each entry includes `campaignId`, `campaignSpanishName`, optional `description`, and cover path. Excluded campaigns are not imported into the selectable catalog. This avoids reading arbitrary filesystem at runtime and keeps scope explicit.

The catalog may be seeded from `.sources/data/campaigns/*/campaignData.json` names/ids during implementation, but `.sources` remain external inputs and are not modified. If description metadata is absent, omit it (D-02).

**Developer decision 2026-11-23:** the per-campaign visual specs disagree with the JSON transcription for IDs 006 and 010. The static catalog uses the exact `.sources/data/campaigns/*/campaignData.json` values: `Próxima Evolución` for 006 and `No temeré ningún mal` for 010. These are preserved data values, not translated prose.

**Cover URL representation:** `public/campaigns/{campaignId}/cover.webp` is the source-tree location from the data contract. Catalog entries store the equivalent runtime URL `/campaigns/{campaignId}/cover.webp`, which Vite serves from that public folder. No cover assets exist yet; the UI fallback hook is required from the start.

- `description` is optional static UI metadata (D-02). The catalog includes a description only when it exists in approved app-owned metadata; missing/empty descriptions are omitted. Do not invent descriptions from `.sources`, campaign rules, or external text during implementation.

**Load boundary**: `src/features/campaign-selection/data/campaign-catalog.ts` exports the static active entries; `campaign-catalog-repository.ts` exposes `loadCatalog(): Promise<CampaignCatalogEntry[]>` that wraps the imported module in `Promise.resolve(...)`. There is no runtime `fetch`, HTTP, or filesystem read. The repository accepts an optional injected loader for tests; production uses the imported-module loader. This keeps loading deterministic, offline-safe, and dependency-free.

### Loading/error behavior

- While loading catalog: show skeleton placeholders (D-03).
- If catalog load fails: show retryable error state (RF-6, D-03).
- If no campaigns available: show empty-state message (RF-5).
- Missing cover image: placeholder/fallback in UI (edge case); selection still works.
- `RF-6` is interpreted as failure to load or present selectable campaigns (catalog load/read failure). The selection action itself is an in-memory navigation boundary in this scope; it has no persistence/backend failure path. If implementation introduces a real selection failure path, add an explicit error state and test before coding it.

### Navigation

RF-4 navigates to the existing-runs/new-run screen for selected campaign. No router is introduced (D-04); navigation is an app-level state transition/callback boundary to be wired with 002.

## Project Structure

### Documentation (this feature)

```text
specs/001-campaign-selection/
├── spec.md
├── clarification.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/features/campaign-selection/
├── domain/
│   ├── campaign-catalog.ts            # Catalog types, active-scope filter, ordering
│   └── campaign-catalog.test.ts
├── data/
│   ├── campaign-catalog-repository.ts # Static catalog load/access
│   └── campaign-catalog-repository.test.ts
├── ui/
│   ├── campaign-selection-screen.ts   # Loading/error/empty/ready states, selection
│   ├── campaign-selection-screen.test.ts
│   └── campaign-selection.manual-check.md
└── index.ts
```

**Structure Decision**: One feature folder with domain/data/ui separation. The catalog repository exposes async load to preserve loading/error states even for static data, making tests deterministic and future-proof. UI is testable under jsdom; responsive grid is manually verified.

## Complexity Tracking

No constitution violations. This section remains empty.

## Implementation Verification

This section records scope verification after implementation. It does not reinterpret the
historical requirements above.

- **No campaign rules invented**: the feature owns only catalog metadata, active-scope
  filtering, ordering and presentation. It adds no scenario, status, progress or campaign-specific
  rule logic. Descriptions stay absent because no approved app-owned description exists.
- **Developer decision 2026-11-23 preserved**: IDs 006 and 010 use the exact JSON transcriptions
  `Próxima Evolución` and `No temeré ningún mal`. The divergent visual-spec strings were not used.
- **Scope exclusions preserved**: `009-civil-war` + `102-synthezoid-smackdown` remain out of scope
  and `101-mojo-mania` remains blocked; none appears in the static catalog. Run creation, run
  editing, campaign editing, search, filtering, deep links and routing are not implemented.
  `onSelectCampaign(campaignId)` is a callback boundary for later wiring, not a router.
- **Visual ownership unchanged**: 001 provides semantic markup, state hooks and stable data
  attributes. Feature 003 owns CSS, tokens, grid appearance and focus affordances. No cover
  assets exist yet; the placeholder hook preserves the grid slot and remains selectable.
- **Deferred analyzer priorities unchanged**: P7 (`FR-###`/`SHALL` convention) and P8 (local
  ignored feature pointer) remain documented priorities; no historical spec identifier was
  renamed to close them.
- **Evidence**: 20 feature tests pass; the full suite, build, ESLint and document-language
  check pass. Responsive layout and touch targets are recorded in
  `src/features/campaign-selection/ui/campaign-selection.manual-check.md` for manual review.
- **Post-implementation analysis**: `/speckit.analyze` for 001 found no CRITICAL, HIGH,
  MEDIUM or LOW findings across `spec.md`, `plan.md` and `tasks.md`. Constrained-field checks
  were not applicable because this feature has no `data-model.md`. Requirement coverage is
  6/6 (100%).

