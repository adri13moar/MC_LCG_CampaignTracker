# Implementation Plan: Selection Screens Visual Specification

**Branch**: `003-selection-visual` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-selection-visual/spec.md`

## Summary

Implement the visual layer for campaign selection and campaign run selection screens. Campaign selection uses the neutral shared theme; run selection applies the selected campaign theme through `:root[data-campaign="NNN"]` token overrides from `specs/campaigns/visual_spec.md` and per-campaign visual specs. Behavior remains owned by specs 001/002; this feature delivers CSS tokens/components, theme resolution, accessible states, and manual visual verification.

## Technical Context

**Language/Version**: TypeScript 5.8, ES2020 target, ESNext modules (bundler resolution)

**Primary Dependencies**: Vite 7, Vitest 4, jsdom 30, ESLint 9, TypeScript ESLint 8. No UI framework, no CSS-in-JS, no Tailwind, no runtime dependencies.

**Storage**: N/A for new persistence. Reads static campaign visual metadata/catalog already owned by feature 001 and campaign contracts.

**Testing**: Vitest + jsdom for theme-resolution and state-mapping logic. Visual components/layout/accessibility are verified by manual checks (no snapshot tests), per constitution.

**Target Platform**: Modern browsers, offline/PWA capable, mobile-first responsive UI.

**Project Type**: Single-page web application (no backend).

**Performance Goals**: No numeric target; theme application is a small attribute/token switch.

**Constraints**: Native CSS custom properties only; European Spanish UI text; WCAG 2.1 AA contrast (D-14); touch targets >=44px; `prefers-reduced-motion` disables entrance/transition animations (D-18); no pagination/infinite loading (D-17). Active campaign scope excludes 009+102 and 101 from implementation planning.

**Scale/Scope**: Two screens, shared theme, and active campaign theme overrides (001–008,010).

## Constitution Check

*GATE: Pass before implementation and re-check after design.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. Architecture and Pattern Fidelity | PASS | Visual behavior implemented as feature CSS/modules; no business rules in UI styling; campaign rules not invented. |
| II. Strict Typing and Proportional Simplicity | PASS | Small typed theme-resolution helpers; no framework/CSS-in-JS abstraction. |
| III. Test-First Development | PASS | Failing tests before theme-resolution/state logic; visual layout/components manually verified as allowed. |
| IV. Justified Dependencies Only | PASS | No new dependencies. |
| V. Specification Before Code and Language Discipline | PASS | Spec 003 accepted with D-03/D-12-D-18; visual contracts in `specs/campaigns/visual_spec.md`; docs/code English, UI Spanish. |

No violation requires a Complexity Tracking entry.

## Specification Precedence

This feature follows `specs/README.md` and `specs/campaigns/README.md`:

- `specs/003-selection-visual/spec.md` defines observable visual behavior (RV-1–RV-18).
- `specs/001-campaign-selection/spec.md` and `specs/002-campaign-run-selection/spec.md` define screen behavior/actions; 003 must not change them.
- `specs/campaigns/visual_spec.md` defines shared tokens/components, override model, and `:root[data-campaign="NNN"]` scoping.
- Per-campaign `visual_spec.md` files define campaign identity overrides for active campaigns.
- `RV-14`/`RV-16` interaction behavior is owned by 001/002; 003 owns visual presentation, accessibility affordances, and theme styling for those interactions.

**Requirement ID mapping**: Historical feature specs use `RF-*` (001/002) and `RV-*` (003); `/speckit.analyze` examples use `FR-*`/`SC-*`. In this plan, the spec prefixes are authoritative and map 1:1 to analyzer requirement keys for traceability only. P7 (unifying the `FR-###`/`SHALL` convention) remains deferred; spec IDs are not renamed.

## Story Priority Map

| Story | Spec refs | Priority | Rationale |
|---|---|---|---|
| H1 - Recognize campaigns | RV-1, RV-4, RV-5, RV-8a | P1 | Campaign selection entry experience. |
| H2 - Distinguish campaign identity | RV-2, RV-3, RV-8 | P1 | Core neutral→themed transition. |
| H3 - Readable run list | RV-9, RV-10, RV-18 | P1 | Primary run-selection usability. |
| H4 - Identify heroes/aspects | RV-11 | P1 | Key run identification data. |
| H5 - First-run invitation | RV-12 | P1 | Empty-state CTA. |

## Design Decisions

### Theme application

- Campaign selection root has no campaign data attribute; shared neutral tokens apply (RV-1).
- Run selection sets `data-campaign="{campaignId}"` on the theme root; campaign CSS provides overrides under `:root[data-campaign="NNN"]` (RV-2, visual contract §7).
- Missing campaign visual spec falls back to neutral tokens and omits watermark/signature (RV-3, D-16).

**Developer decision 2026-11-23 (delete confirmation):** feature 002 keeps its injected
synchronous `confirm(message): boolean` callback. This feature provides themed
`.modal-overlay`/`.modal-content` CSS and manual-check expectations only; it does not change
002 behavior or introduce an async confirmation contract. App-level wiring of a themed dialog
remains future work.

**Developer decision 2026-11-23 (themed header):** feature 002 accepts optional `campaignName`
and `coverUrl` dependencies and renders the `[data-role="campaign-header"]` semantic hook.
Feature 003 styles that hook; later app wiring supplies the values from the feature 001 catalog.
No campaign name or cover data is duplicated in shared-theme.

**Implementation note 2026-11-23 (font assets):** the exact campaign display-font stacks are
declared in the per-campaign CSS files with the fallbacks from the visual specs. The font files
themselves are not bundled or referenced in the repository, so the real typographic identity
depends on a future asset change. CSS tokens, layout, colors and fallbacks are complete and do
not require external fetches.

**Implementation note 2026-11-23 (theme scope):** `applyCampaignTheme` writes `data-campaign`
on the screen element. Each campaign file therefore styles both `:root[data-campaign="NNN"]`
and `[data-campaign="NNN"]`, preserving the documented override model while keeping overrides
scoped to the themed screen.

### Components and states

- Use shared components/classes from `specs/campaigns/visual_spec.md`: cards, buttons, form controls, badges/chips as applicable.
- Aspect chips use global aspect tokens (`--aspect-*`) and Spanish labels; no chip when player has no assigned aspect (RV-11, D-12).
- `Entrar` is the only navigation trigger on run cards (RV-14, D-13). **Behavior ownership:** 002 implements the navigation callback/action and semantic markup; 003 implements CSS hit-target separation, focus styling, and visual affordance that prevents card-body/duplicate/delete from appearing as the primary navigation target. 003 does not add navigation side effects.
- Delete confirmation uses active theme modal styling and required warning (RV-16, D-11). **Behavior ownership:** 002 owns confirmation behavior; 003 owns modal visual shell/theme and warning presentation.
- Loading uses skeleton placeholders; errors use retry states (RV-7, RV-13, D-03).
- Sort controls in a toolbar above single-column run list, using active theme `select` and `btn` (RV-18, D-15).
- Cover assets: active campaigns use `public/campaigns/{id}/cover.webp`. Missing files fall back to a deterministic placeholder surface; implementation must not require external fetches.

### UI contract boundary with 002

- Feature 002 owns semantic markup, state hooks, and stable data attributes in `run-selection-screen.ts` (loading/error/empty/ready states; run cards; new-run, duplicate, delete, sort controls; modal shell hooks).
- Feature 003 owns CSS classes, theme tokens, visual states, focus affordances, and hit-target separation in campaign CSS/manual checks.
- 003 consumes 002's stable hooks/data attributes; it must not introduce independent navigation behavior. If a new state hook is needed, add it in 002 first and reference it from 003.

### Accessibility and responsiveness

- Breakpoints per shared visual spec: campaign grid 1/2/4 columns at <640/640-1023/>=1024px; run list single column.
- Touch targets >=44px; visible keyboard focus.
- Contrast: 4.5:1 normal text, 3:1 large text (D-14).
- `prefers-reduced-motion`: disable entrance/transition animations; keep instant focus/state changes (D-18).

## Project Structure

### Documentation (this feature)

```text
specs/003-selection-visual/
├── spec.md
├── clarification.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/features/
├── campaign-selection/
│   └── ui/
│       ├── campaign-selection.css
│       └── campaign-selection.manual-check.md
├── campaign-run-selection/
│   └── ui/
│       ├── campaign-run-selection.css
│       └── run-selection.manual-check.md
└── shared-theme/
    ├── theme/
    │   ├── campaign-theme.ts          # Resolve active theme/data-campaign attribute
    │   └── campaign-theme.test.ts
    └── styles/
        ├── tokens.css                 # Shared base tokens/components mapping
        └── campaigns/
            ├── 001-the-rise-of-red-skull.css
            ├── ...
            └── 010-fear-no-evil.css   # Active campaigns only
```

**Structure Decision**: Keep theme-resolution logic small and testable; keep visual styling in native CSS. Exact file placement may follow existing repo conventions when implementation starts, but theme logic must be separate from CSS files and visual checks remain manual.

## Post-implementation analysis

`/speckit.analyze` for 003 initially reported three documentation-only findings: C1 and C2 cited
tokens and a focus state in `specs/campaigns/visual_spec.md` that are actually owned by this
feature's `src/features/shared-theme/styles/tokens.css`, and C3 used `'Pool` instead of the
preserved UI label `Pool`. All three were approved and corrected in `spec.md`. Requirement coverage
is 18/18 (100%); no CRITICAL, HIGH, MEDIUM or LOW findings remain. Constrained-field checks are not
applicable because this feature has no `data-model.md`. The themed confirmation modal remains an
intentional CSS-shell-only deviation recorded in the Design Decisions section above.

## Complexity Tracking

No constitution violations. This section remains empty.
