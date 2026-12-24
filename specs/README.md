# Specification Trees

This directory contains two specification trees with different purposes. Some numeric IDs overlap (for example, `001-campaign-selection` and `campaigns/001-the-rise-of-red-skull`), but they identify different artifacts.

## 1. Feature specs — `specs/NNN-<feature>/`

**Purpose:** Define application features, screens, and workflows to implement.

**Current feature specs:**

| Path | Purpose |
|---|---|
| `001-campaign-selection/` | Campaign catalog selection screen. |
| `002-campaign-run-selection/` | Campaign run selection and management screen for a chosen campaign. Amended by 028: responsive filter panel and group dropdowns, with no campaign filter. |
| `003-selection-visual/` | Visual appearance for the campaign and run selection screens. |
| `004-run-lifecycle-and-backup/` | Campaign run lifecycle, persistence, backup/import. |
| `005-campaign-run-detail/` | Campaign run detail view for campaign 001, driven by `onEnterRun`. |
| `006-campaign-001-decisions/` | Additive campaign-001 rules: upgrade drafts, allies, obligations, scenario data and reversion. |
| `007-run-dev-page/` | Single development preview page for the full run flow. |
| `008-pwa-offline-install/` | Installable offline web app shell, service worker lifecycle and update flow. |
| `009-campaign-004-shield-tech/` | Campaign 004 S.H.I.E.L.D. Tech assisted draft: shared pool, optional choice, reroll and reopening. |
| `010-campaign-004-run-detail/` | Campaign 004 run detail: five scenarios, results, Expert defeat, Normal retry, HP, aspects, notes and preview demos. |
| `011-campaign-004-reputation/` | Campaign 004 reputation: calculator, track and milestones, community service, Osborn Tech, S.H.I.E.L.D. Tech mount, reversion and final score. |
| `012-campaign-run-creation/` | Campaign run creation: validated roster, difficulties, start date, canonical run identifiers and creation persistence. |
| `013-campaign-002-run-detail/` | Campaign 002 run detail and campaign rules: units, market cards, Headhunter, artifacts, Power Gem, Expert defeat and playable creation. |
| `014-campaign-003-run-detail/` | Campaign 003 run detail and narrative checkboxes: nine optional flags, no campaign defeat, reversion and playable creation. |
| `015-campaign-005-run-detail/` | Campaign 005 run detail: roles, aspects, gated role upgrades, Future Past cards, Jubilee cascade, captured allies and playable creation. |
| `016-campaign-006-run-detail/` | Campaign 006 run detail: three unique Marauders, randomizer, Morlocks, Hope Summers and six lockable side schemes. |
| `017-campaign-008-run-detail/` | Campaign 008 run detail: evidence reveal, deduction grids, hidden mole truth, secrets matrix and playable creation. |
| `018-campaign-010-run-detail/` | Campaign 010 non-linear run detail: villains, attempts, scenario randomizer, Kingpin, Mary, removed cards and playable creation. |
| `019-campaign-007-run-detail/` | Campaign 007 run detail: side-mission assignment and results, Overseer defeats and the mission-gated Scenario 5 outcome. |
| `020-navigation-shell/` | Persistent navigation shell across views: trail, focus and announcement on view change. Amended by 027: the trail levels are activatable and there is no separate back control. |
| `021-main-menu/` | Main menu root with `Mis partidas`, `Estadísticas` and `Campañas`; initial disabled placeholders (enabled by 022/023), the new `Inicio` trail root and the `Copia de seguridad` fourth entry added by 025. |
| `022-my-runs/` | Cross-campaign run list from `Mis partidas`: flat date-ordered cards, player-count, status, aspect and `Campaña` filters, loading/error/empty states. Amended by 028: responsive filter panel, group dropdowns and the `Mis partidas`-only `Campaña` filter. |
| `023-statistics/` | Read-only all-history dashboard from `Estadísticas`: global figures, campaign status table, player/hero/aspect/difficulty tables and recent runs. |
| `024-run-progress-summary/` | Completed-scenario `x/total` field on run cards and the run detail summary; amends specs 002, 005 and 022. |
| `025-import-export/` | Player-facing backup view from the main menu: global JSON export through save dialog, share sheet or download and validate-preview-confirm import; amends specs 004 and 021. |
| `026-solid-architecture/` | SOLID declaration and per-feature branch rule; campaign registry for identity, scenarios, policies, validators and initializers; domain purity and run detail extension registry. |
| `027-trail-navigation/` | Activatable trail navigation: every non-current level opens its view, the `Volver` control is removed, and specs 020, 021, 022, 023 and 025 are amended. |
| `028-run-filter-responsive-panel/` | Responsive run filter panel: collapsible behind `Filtros` below the wide threshold, sticky sidebar at 1200 CSS px content width, per-group inline dropdown triggers showing only selected values and the `Mis partidas`-only `Campaña` filter; amends specs 002 and 022. |
| `029-scenario-success-modal/` | Shared scenario success modal for campaigns 001–008: row `Superado` opens a native dialog editing scenario-row options on a draft and persisting options plus result in one write; read-only Spanish summaries after success; in-modal vs external blocked-success handling; campaign 001 rescued allies/weapons and `heroeSpecificAlly`-based removed-ally options; campaign 010 excluded. |
| `030-expert-ending-hp-modal/` | Expert ending HP in the scenario success modal: read-only hero-panel HP for campaigns 001–008, per-player ending HP capture in one write, Expert-only scenario-card ending HP, and campaign 010 unchanged. |
| `031-aspect-source-catalog/` | Player aspect source catalog: five hero aspects in `.sources/data/player/aspects.json` with English and Spanish names and display order, read by the UI through the aspect catalog; amends aspect labels and order in shared, feature and visual specs. |
| `032-hero-aspect-exceptions/` | Hero aspect exceptions: Adam Warlock multiaspect purple `Multiaspecto` tag and Spiderwoman two distinct aspects with diagonal split chip, `aspects` persistence, IndexedDB v4 migration, backup schema v2, `MULTIASPECT` run IDs, hero-aware creation/detail controls and flattened filters/statistics. |
| `033-expert-heal-obligation/` | Campaign 001 Expert `Curar` heal flow: replaces `Aleatorio` with an always-visible `Curar` button, confirms before adding a random unassigned obligation, restores printed HP, shows the added obligation and preserves limits/read-only states. |
| `034-expert-heal-policy/` | Shared Expert healing policy for all active campaigns: one registry contract (`Readonly<Record<ActiveCampaignId, ExpertHealPolicy>>`) and `Curar` button/dialog/lifecycle with optional policy fields, campaign 001 migrated unchanged, per-campaign persisted fields (`002` units via `healedPlayers`, `003`–`007` per-scenario `healedPlayers`, `008`/`010` per-player `heroeRec` and `008` `remainingSecrets` cap 0–3 Expert / 0–4 Normal), and cross-campaign contract coverage. |
| `035-player-cards-layout/` | Shared player-cards layout frame with header/body regions, single-column full-width cards, Expert HP chips and run detail adoption; former `player-panel`/`player-entry` roles retargeted. |
| `036-dialog-theme-centering/` | Native modal dialog centring (`dialog:modal` base rule) and campaign theme scoping for the scenario success, Expert heal and campaign 004 milestone dialogs through a shared `openThemedDialog` helper. |
| `037-expert-ending-hp-chip/` | Expert scenario-card ending HP chips: per-player `{heroeName}: {hp}` chips coloured by the scenario's aspect snapshot, persisted `endingAspects` capture/reversion/backup rules; amends spec 030's ending HP text. |
| `038-data-loss-prevention/` | Local-only data-loss prevention: automatic one-time persistent browser-storage request after run persistence, and a `Copia de seguridad` status block with storage-protection state and last successful backup date; amends specs 004 and 025. |
| `039-scenario-rewards/` | Two-step scenario success modal (inputs then rewards) for campaigns that supply reward content, campaign 001 TECHNOLOGY/basic-ALTERATION upgrade choices in the reward step, and read-only reward summaries on `SUCCESSFUL` rows; amends specs 029, 005, 006 and the campaign 001 contracts. |
| `040-campaign-003-step-instructions/` | Campaign 003 step-1 instructions: renders the step-1 helper paragraph inside the campaign-log fieldset for scenarios 1–4 when `CURRENT`, keeps the fieldset (legend, no checkboxes, no instruction) for the flagless Scenario 5, and leaves the copy verbatim from the campaign 003 contract. |
| `045-rulebook-instructions-source-data/` | Bilingual source data for campaign and per-scenario rulebook setup and victory instructions. |
| `046-scenario-run-flow/` | Three-step scenario run flow from rulebook instructions: read-only `Preparación`, `Victoria` recording, player-election step, standardized copy layer, tokens/totals, bindings and campaign 001 pilot; amends specs 029 and 039 for campaign 001. |

**Typical artifacts:** `spec.md` (WHAT/WHY, acceptance criteria), `clarification.md` (QA review; historical/non-normative unless promoted by a decision or spec update), and, when planned, `plan.md`, `tasks.md`, and evidence/analysis artifacts.

**Authority:** Application behavior and acceptance criteria. Feature specs must respect campaign contracts and the constitution; they must not invent or silently reinterpret campaign rules.

## 2. Campaign specs — `specs/campaigns/`

**Purpose:** Define campaign content and contracts derived from `.sources/` and validated campaign rules.

**Shared contracts:**

| File | Purpose |
|---|---|
| `campaigns/data_spec.md` | Common campaign data contract: entities, validation, business rules, and UI field mapping. |
| `campaigns/visual_spec.md` | Shared visual/theme contract extended by campaign visual specs. |
| `campaigns/README.md` | Layer precedence and scope status for campaign specs. |
| `campaigns/source-data.md` | The three validated `campaignData.json` source shapes. |
| `campaigns/clarification.md` / `campaigns/clarification-campaigns.md` | QA review history and cross-campaign tracking. |

**Per-campaign folders:** `specs/campaigns/NNN-<campaign>/`

| File | Purpose |
|---|---|
| `spec.md` | Functional campaign behavior (WHAT/WHY, EARS requirements). |
| `data_spec.md` | Campaign data shape, validation, persistent business rules, and UI field mapping. |
| `visual_spec.md` | Campaign visual identity, tokens, and component appearance. |
| `clarification.md` | Campaign QA review history (non-normative unless promoted by a decision or spec update). |

**Authority:** Campaign rules come from `.sources/` and these specs. When sources or specs conflict or are ambiguous, ask the developer; the developer has final authority.

**Scope status:**

- **Active:** `001`–`008`, `010`.
- **Out of scope, grouped for later implementation:** `009-civil-war` + `102-synthezoid-smackdown`.
- **Blocked by source availability:** `101-mojomania`.

## Cross-cutting decisions

- `specs/decisions-*.md` records approved developer decisions that resolve ambiguities or conflicts. Decisions should be incorporated into, or explicitly referenced by, the normative spec they affect.
- [`decisions-2026-11-23.md`](./decisions-2026-11-23.md) — decisions D-19…D-32 for features 005–007, including the additive campaign-001 contract and the development preview page.
- [`decisions-2026-12-09.md`](./decisions-2026-12-09.md) — decisions D-33…D-37 for feature 009, the campaign 004 S.H.I.E.L.D. Tech assistant.
- [`decisions-2026-12-09-campaign-004.md`](./decisions-2026-12-09-campaign-004.md) — decisions D-38…D-40 for feature 010, the campaign 004 run detail and preview scope.
- [`decisions-2026-12-09-campaign-004-reputation.md`](./decisions-2026-12-09-campaign-004-reputation.md) — decisions D-41…D-47 for feature 011, the campaign 004 reputation, assets and reversion slice.
- [`decisions-2026-12-10-campaign-run-creation.md`](./decisions-2026-12-10-campaign-run-creation.md) — decisions D-48…D-53 for feature 012, the campaign run creation flow.
- [`decisions-2026-12-11-main-menu.md`](./decisions-2026-12-11-main-menu.md) — decisions D-95…D-98 for feature 021, the main menu root and the amendment to feature 020.
- [`decisions-2026-12-14-my-runs.md`](./decisions-2026-12-14-my-runs.md) — decisions D-99…D-103 for feature 022, the cross-campaign `Mis partidas` list.
- [`decisions-2026-12-14-statistics.md`](./decisions-2026-12-14-statistics.md) — decisions D-104…D-109 for feature 023, the `Estadísticas` dashboard.
- [`decisions-2026-12-14-run-progress-summary.md`](./decisions-2026-12-14-run-progress-summary.md) — decisions D-110…D-111 for feature 024, the completed-scenario field on run cards and the run summary.
- [`decisions-2026-12-14-import-export.md`](./decisions-2026-12-14-import-export.md) — decisions D-112…D-115 for feature 025, the backup view, export download and import preview/confirmation.
- [`decisions-2026-12-15-export-destination.md`](./decisions-2026-12-15-export-destination.md) — decisions D-116…D-117 for feature 025, native save dialog and share sheet export destinations.
- [`decisions-2026-12-15-solid.md`](./decisions-2026-12-15-solid.md) — decisions D-118…D-126 for feature 026, SOLID declaration, feature branches and codebase readaptation.
- [`decisions-2026-12-16-trail-navigation.md`](./decisions-2026-12-16-trail-navigation.md) — decisions D-127…D-130 for feature 027, activatable trail navigation replacing the back control.
- [`decisions-2026-12-16-run-filter-panel.md`](./decisions-2026-12-16-run-filter-panel.md) — decisions D-131…D-138 for feature 028, the responsive run filter panel, per-group dropdowns and the `Mis partidas` campaign filter.
- [`decisions-2026-12-17-scenario-success-modal.md`](./decisions-2026-12-17-scenario-success-modal.md) — decisions D-139…D-149 for feature 029, the shared scenario success modal, campaign 001 ally/weapon/specific-ally changes and the 010 exception.
- [`decisions-2026-12-17-expert-ending-hp-modal.md`](./decisions-2026-12-17-expert-ending-hp-modal.md) — decisions D-150…D-154 for feature 030, Expert ending HP in the scenario success modal, read-only hero-panel HP, scenario-card ending HP and the 010 exception.
- [`decisions-2026-12-18-hero-aspect-exceptions.md`](./decisions-2026-12-18-hero-aspect-exceptions.md) — decisions D-155…D-160 for feature 032, hero aspect policies for Adam Warlock and Spiderwoman, `aspects` persistence, migration, backup schema v2 and run-ID `MULTIASPECT`.
- [`decisions-2026-12-18-expert-heal-obligation.md`](./decisions-2026-12-18-expert-heal-obligation.md) — decisions D-161…D-164 for feature 033, the campaign 001 Expert `Curar` heal flow replacing the `Aleatorio` obligation picker.
- [`decisions-2026-12-18-expert-heal-policy.md`](./decisions-2026-12-18-expert-heal-policy.md) — decisions D-165…D-173 for feature 034, the shared Expert heal policy contract/registry across all active campaigns, one `Curar` UI/library/form fields, per-campaign persisted fields (`healedPlayers`, `heroeRec`, extended secret cap) and campaign 010's scenario-gate exception.
- [`decisions-2026-12-18-player-cards-layout.md`](./decisions-2026-12-18-player-cards-layout.md) — decisions D-174…D-178 for feature 035, the shared player cards layout frame with header and body regions, the single-column full-width card stack, the Expert HP chips and the run detail migration.
- [`decisions-2026-12-21-dialog-theme-centering.md`](./decisions-2026-12-21-dialog-theme-centering.md) — decisions D-179…D-180 for feature 036, modal dialog centring at the base layer and the shared themed-dialog opening helper for the scenario success, heal and milestone dialogs.
- [`decisions-2026-12-21-expert-ending-hp-chip.md`](./decisions-2026-12-21-expert-ending-hp-chip.md) — decisions D-181…D-183 for feature 037, Expert scenario-card ending HP chips, the persisted `endingAspects` snapshot lifecycle and the shared aspect chip colour hooks.
- [`decisions-2026-12-21-data-loss-prevention.md`](./decisions-2026-12-21-data-loss-prevention.md) — decisions D-184…D-187 for feature 038, local-only scope, the automatic one-time persistent-storage request, the backup view status block and the version 5 metadata store.
- [`decisions-2026-12-21-scenario-rewards.md`](./decisions-2026-12-21-scenario-rewards.md) — decisions D-189…D-191 for feature 039, the two-step success modal, reward summaries and the campaign 001 upgrade choices moved into the reward step.
- [`decisions-2026-12-22-scenario-rewards-copy.md`](./decisions-2026-12-22-scenario-rewards-copy.md) — decision D-192 for feature 039, limiting the campaign 001 reward copy to real decisions and manual tabletop steps.
- [`decisions-2026-12-22-scenario-step-instructions.md`](./decisions-2026-12-22-scenario-step-instructions.md) — decision D-193 for campaign 001, headings and helper texts for the scenario success modal step 1.
- [`decisions-2026-12-22-campaign-003-step-instructions.md`](./decisions-2026-12-22-campaign-003-step-instructions.md) — decisions D-194 and D-199…D-201 for campaign 003, step-1 victory-condition helper text in the campaign log fieldset, the flagless-scenario fieldset and the `CURRENT`-only instruction gating.
- [`decisions-2026-12-22-campaign-004-step-instructions.md`](./decisions-2026-12-22-campaign-004-step-instructions.md) — decision D-195 for campaign 004, step-1 grouped instructions and rulebook Spanish labels.
- [`decisions-2026-12-22-campaign-002-step-instructions.md`](./decisions-2026-12-22-campaign-002-step-instructions.md) — decision D-196 for campaign 002, step-1 grouped instructions for units, Headhunter, evasion and eliminated players.
- [`decisions-2026-12-22-campaign-005-step-instructions.md`](./decisions-2026-12-22-campaign-005-step-instructions.md) — decision D-197 for campaign 005, step-1 grouped instructions for defeat records, role upgrades, Jubilee and ally records.
- [`decisions-2026-12-22-campaign-008-step-instructions.md`](./decisions-2026-12-22-campaign-008-step-instructions.md) — decision D-198 for campaign 008, step-1 grouped instructions for threat, captives, Adaptoids, Thunderbolts and the final accusation.
- [`decisions-2026-12-24-scenario-run-flow.md`](./decisions-2026-12-24-scenario-run-flow.md) — decisions D-202…D-210 for feature 046, the three-step scenario run flow, standardized presentation layer, bindings and campaign 001 pilot.
