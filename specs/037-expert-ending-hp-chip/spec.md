# Spec 037 — Expert Ending HP Aspect Chips

**Feature Branch**: `037-expert-ending-hp-chip`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "for scenario cards at expert mode, instead a text for the hp completed, we are going to implement a chip. The chip will have the hero name + hp at format [heroName: finishingHP] and the background will be the colour of the aspect (multiaspect if necesssary)" Clarifications: the visible chip text omits the brackets (`{heroeName}: {hp}`); the aspect is snapshotted per scenario when the scenario becomes `SUCCESSFUL` so the chip keeps the aspect used at completion.

This feature's requirements use the `F037-FR-xxx` namespace. It amends the scenario-card ending HP presentation of feature 030 (`specs/030-expert-ending-hp-modal/spec.md`, F030-FR-011 and D-152) and the shared campaign contract (`specs/campaigns/data_spec.md`): `ScenarioEntry` gains an optional per-scenario aspect snapshot captured with the ending HP. It applies to Expert runs of the scenarios that use the shared scenario list (active campaigns 001–008) and keeps campaign 010 unchanged.

## 1. Context and objective

Today, a successful Expert scenario row of campaigns 001–008 renders one text field, `HP al final: J1 10, J2 9`, built from `scenarios[key].endingHp` in ascending player-number order. The text uses player numbers instead of hero names and carries no aspect information. Player aspects are editable between scenarios, so the current `players[].aspects` value cannot reliably describe the aspect a player was using when an earlier scenario was completed.

The objective is to replace the ending HP text with one chip per player:

- Each chip shows the hero name and the finishing HP as `{heroeName}: {hp}` in European Spanish data values, inside a `[data-role="ending-hp-chip"]` element in ascending player-number order.
- The chip background follows the existing aspect chip conventions: a solid `--aspect-*` token for a single aspect, a diagonal split using the two aspect tokens for a two-aspect hero (Spiderwoman), and the purple `--aspect-multiaspect` token for Adam Warlock's empty aspect list.
- Because aspects can change between scenarios, the aspect used at completion is persisted per player in a new optional `ScenarioEntry.endingAspects` map captured in the same write as `endingHp` when an Expert scenario becomes `SUCCESSFUL`. Reversion and clearing follow the existing `endingHp` rules.
- Legacy successful scenarios stored without `endingAspects` still render chips, falling back to the matching player's current `aspects` for colour without writing on load. Normal runs, non-successful scenarios and campaign 010 are unchanged.

## 2. Needs

### Users / actors

- Campaign Tracker player reviewing a successful Expert scenario card who needs to see which hero finished with which HP, with the aspect colour identifying that hero's deck at the time the scenario was completed.
- Campaign Tracker player using Spiderwoman's two distinct aspects or Adam Warlock's `Multiaspecto` tag, whose chip must show the split or purple multiaspect treatment.
- Campaign Tracker player continuing a legacy run saved before this feature, who must still see ending HP chips and keep all stored data unchanged on load.
- Campaign contributor (internal developer role) adding or maintaining campaign result flows, who needs the aspect snapshot captured through the shared scenario result path without per-campaign duplication or campaign-identifier branching.

### User stories

- **US1 (P1)**: As a player reviewing a successful Expert scenario card, I want each player's finishing HP rendered as an aspect-coloured chip showing `{heroeName}: {hp}`, so that the scenario row is readable at a glance instead of a plain `HP al final` text line.
- **US2 (P1)**: As a player who changes aspects between scenarios, I want each successful scenario to remember the aspect each player had when it was completed, so that older scenario chips keep their historical aspect colour even after later aspect changes.
- **US3 (P2)**: As a player with a legacy run or a Normal-difficulty run, or a campaign 010 player, I want the new chips to fall back or stay hidden exactly as specified, so that no stored data is rewritten and no existing behavior changes.

## 3. User scenarios and testing

### User Story 1 — Scenario card ending HP chips (Priority: P1)

**Why this priority**: Replaces the plain ending HP text with the requested per-player chips and is directly visible to every Expert player of campaigns 001–008.

**Independent Test**: Render an Expert run with a `SUCCESSFUL` scenario whose `endingHp` has several players and whose `endingAspects` has single, dual and empty aspect snapshots; inspect the row's `[data-role="ending-hp"]` container and its `[data-role="ending-hp-chip"]` children for order, text, player markers and aspect hooks; verify Normal, non-successful and campaign 010 rows render no chips.

**Acceptance scenarios**:

1. **Given** an Expert run of campaigns 001–008 with a `SUCCESSFUL` scenario whose `endingHp` is `{ 2: 7, 1: 10 }` and whose players are player 1 `Spider-Man` and player 2 `Captain America`, **When** the scenario row renders, **Then** `[data-role="ending-hp"]` contains two `[data-role="ending-hp-chip"]` elements in ascending player order: `data-player="1"` with text `Spider-Man: 10` and `data-player="2"` with text `Captain America: 7`, without brackets or the former `HP al final:` prefix.
2. **Given** the same row, **When** the ending HP container is inspected, **Then** it preserves the `data-field="ending-hp"` and `data-role="ending-hp"` hooks and has the accessible name `HP al final` (for example through `aria-label`), while its visible text consists only of the chip labels.
3. **Given** a chip whose stored snapshot for that player is a single aspect such as `['JUSTICE']`, **When** the chip is inspected, **Then** it has `data-value="JUSTICE"`, no `data-split`, and no inline aspect custom properties.
4. **Given** a chip whose stored snapshot is two aspects such as `['LEADERSHIP', 'JUSTICE']`, **When** the chip is inspected, **Then** it has `data-split="LEADERSHIP,JUSTICE"`, no `data-value`, and inline `--aspect-chip-primary` `var(--aspect-leadership)` and `--aspect-chip-secondary` `var(--aspect-justice)`.
5. **Given** a chip whose stored snapshot is the empty Adam Warlock list `[]`, **When** the chip is inspected, **Then** it has `data-value="MULTIASPECT"` and text `Adam Warlock: 9`.
6. **Given** a legacy `SUCCESSFUL` Expert scenario that stores `endingHp` but no `endingAspects`, **When** the row renders, **Then** each chip falls back to the matching run player's current `aspects` for its aspect hooks, the chip text still shows the hero name and stored HP, and no persistence write occurs.
7. **Given** an ending HP entry whose player number has no matching run player, **When** the row renders, **Then** the chip text falls back to `J{playerNumber}: {hp}` and the chip renders the empty-list multiaspect hook.
8. **Given** a Normal-difficulty run or a scenario whose status is `CURRENT`, `PENDING` or `FAILED`, **When** the scenario row renders, **Then** no `[data-role="ending-hp"]` container and no `[data-role="ending-hp-chip"]` element is rendered, even if legacy stored data contains `endingHp` or `endingAspects`.
9. **Given** an Expert campaign 010 run, **When** the detail renders, **Then** its scenario grid and inline HP behavior stay unchanged and no `ending-hp` chip is rendered.
10. **Given** an Expert run whose success modal stored ending HP values, **When** the row re-renders after confirming, **Then** the chips show exactly those stored values and the snapshot aspects captured with the success.

### User Story 2 — Per-scenario aspect snapshot capture and lifecycle (Priority: P1)

**Why this priority**: Without the persisted snapshot, a chip would show the current aspect instead of the aspect used when the scenario was completed, which is the behaviour the developer chose.

**Independent Test**: Exercise the shared scenario result path for Expert and Normal runs, assert stored `endingAspects` values and reversion/clearing outcomes, then use the backup codec to round-trip a run with `endingAspects` and reject a malformed snapshot.

**Acceptance scenarios**:

1. **Given** an Expert run of campaigns 001–008 with a `CURRENT` scenario and players using single, dual and empty aspect lists, **When** the scenario becomes `SUCCESSFUL`, **Then** the same result stores `scenarios[key].endingAspects[playerNumber]` as a copy of each player's current `aspects` in aspect-catalog order, alongside `scenarios[key].endingHp`, and the existing single persistence write stores both.
2. **Given** a player with a single aspect, Spiderwoman with two distinct aspects and Adam Warlock with no aspects, **When** the Expert scenario succeeds, **Then** their snapshots are respectively a one-element array, the two aspects in catalog order, and an empty array stored under that player's key.
3. **Given** a successful Expert scenario with a stored snapshot, **When** a player changes their aspects before a later scenario, **Then** the earlier scenario's `endingAspects` and rendered chip colour remain unchanged, and completing the later scenario stores a new snapshot for that later scenario.
4. **Given** a Normal-difficulty run, **When** a scenario becomes `SUCCESSFUL`, **Then** neither `endingHp` nor `endingAspects` is stored, and any previously stored `endingAspects` on that entry is deleted with `endingHp`.
5. **Given** a `SUCCESSFUL` scenario reverted to `CURRENT`, **When** the reversion runs, **Then** `endingAspects` is preserved alongside `endingHp` and the success modal still prefills from the preserved `endingHp`.
6. **Given** a `SUCCESSFUL` or `CURRENT` scenario reverted to `PENDING` through a path that clears `endingHp` (campaign 001 generic reset, campaign 002 `resetScenario`, campaign 004 frontier reset), **When** the reversion runs, **Then** `endingAspects` is cleared together with `endingHp`; when the scenario later succeeds again, a fresh snapshot is captured.
7. **Given** an Expert run with stored `endingAspects`, **When** the run is duplicated, **Then** the duplicate copies every snapshot; when the run is abandoned, non-`SUCCESSFUL` entries lose their snapshots with their entries while `SUCCESSFUL` entries keep them, matching `endingHp` behavior.
8. **Given** an exported backup containing an Expert `SUCCESSFUL` scenario with `endingAspects`, **When** the backup is imported, **Then** the snapshot values are preserved, valid backups without `endingAspects` are still accepted, and a run whose `endingAspects` is malformed (not a player-number record or containing a non-aspect value) is discarded under the existing per-run discard rule.
9. **Given** the backup and storage contracts, **When** the feature is complete, **Then** `CURRENT_SCHEMA_VERSION` remains `2`, the IndexedDB storage version remains `4`, no migration runs, and loading a legacy run performs no writes.
10. **Given** an Expert campaign 010 run, **When** its completion rules run, **Then** it never stores `endingAspects`.

### User Story 3 — Chip visual tokens and responsive layout (Priority: P2)

**Why this priority**: The chips must look consistent with the existing aspect chips, respect the design-token contract and remain readable on mobile widths.

**Independent Test**: Run `npm run lint:tokens`, then verify in a browser at narrow (below 640 CSS px) and wide widths that single, dual and multiaspect chips use the expected background and contrast and the scenario row wraps without horizontal overflow.

**Acceptance scenarios**:

1. **Given** the ending HP chip stylesheet selectors, **When** `npm run lint:tokens` runs, **Then** every colour, spacing, radius and border resolves through declared design tokens, with no hardcoded colour and no retired token.
2. **Given** an Expert scenario row with several chips at a narrow width, **When** it is rendered in a browser, **Then** the chips wrap within the row inside a wrapping container and the row does not overflow horizontally.
3. **Given** single, dual and multiaspect chips in a browser, **When** they are compared with the existing aspect chip, **Then** the base pill, white text, text shadow, solid aspect colour, diagonal two-aspect gradient and purple multiaspect background match the existing aspect chip presentation.
4. **Given** the final diff, **When** it is reviewed, **Then** no runtime dependency, CSS framework or inline hardcoded colour was introduced.

## 4. Functional requirements

- **F037-FR-001**: FOR an Expert `SUCCESSFUL` scenario of campaigns 001–008 with stored `endingHp`, THE SYSTEM SHALL render `[data-role="ending-hp"]` inside the scenario row with one `[data-role="ending-hp-chip"]` child per ending HP entry in ascending player-number order, SHALL NOT render the former `HP al final: J1 …` text, SHALL preserve the `data-field="ending-hp"` hook on the container, and SHALL give the container the accessible name `HP al final`.
- **F037-FR-002**: THE SYSTEM SHALL render each ending HP chip's visible text as `{heroeName}: {hp}` using the matching run player's hero name and the stored ending HP, without brackets; when no run player matches the player number it SHALL fall back to `J{playerNumber}: {hp}`.
- **F037-FR-003**: THE SYSTEM SHALL choose each chip's aspect data from the scenario's stored `endingAspects[playerNumber]` when present, otherwise from the matching run player's current `aspects` for legacy scenarios, and SHALL use an empty aspect list when neither exists, without persisting or mutating the run while rendering.
- **F037-FR-004**: THE SYSTEM SHALL express chip aspect styling with the existing aspect chip hooks: a single stored aspect sets `data-value` to that aspect, an empty list sets `data-value="MULTIASPECT"`, and two aspects set `data-split="{first},{second}"` with inline `--aspect-chip-primary` and `--aspect-chip-secondary` set to `var(--aspect-{name})`, preserving the stored snapshot order.
- **F037-FR-005**: THE SYSTEM SHALL share the existing aspect chip base, solid-colour, multiaspect and diagonal-split rules in `src/features/campaign-run-selection/ui/campaign-run-selection.css` with `[data-role="ending-hp-chip"]` (not duplicating token mappings), and SHALL add scenario-row chip container layout rules in `src/features/campaign-run-detail/ui/run-detail.css` using declared design tokens only, wrapping chips without horizontal overflow.
- **F037-FR-006**: THE SYSTEM SHALL render the ending HP container and chips only when `campaignDifficulty === 'EXPERT'`, the scenario status is `SUCCESSFUL` and stored `endingHp` exists; Normal runs, non-successful scenarios, scenarios without stored ending HP and campaign 010 SHALL render none.
- **F037-FR-007**: `ScenarioEntry` SHALL include an optional `endingAspects?: Record<number, HeroAspect[]>` field documented in `specs/campaigns/data_spec.md`; the field SHALL be absent on scenarios without a captured Expert success and SHALL NOT be required on legacy runs.
- **F037-FR-008**: WHEN a scenario becomes `SUCCESSFUL` in an Expert run of campaigns 001–008, THE SYSTEM SHALL store `scenarios[key].endingAspects[playerNumber]` as a copy of each player's current `aspects` in aspect-catalog order in the same result and single persistence write that stores `endingHp`, covering every campaign-specific submit override through the shared scenario result path; WHEN the run is Normal, THE SYSTEM SHALL delete `endingAspects` together with `endingHp`.
- **F037-FR-009**: THE SYSTEM SHALL keep each captured snapshot historical: later player aspect edits SHALL NOT modify stored `endingAspects`, and a later successful scenario SHALL capture a new snapshot for that scenario.
- **F037-FR-010**: THE SYSTEM SHALL mirror the existing `endingHp` lifecycle for `endingAspects`: preserve it on `SUCCESSFUL` → `CURRENT` reversion, clear it wherever a reversion clears `endingHp` (campaign 001 reset, campaign 002 `resetScenario`, campaign 004 `clearScenario004Data`), preserve it on retry and duplication, and clear it with non-`SUCCESSFUL` entries on abandonment.
- **F037-FR-011**: THE SYSTEM SHALL export `endingAspects` in backups, accept valid version `2` backups with or without the optional field on import, validate the optional field shape when present (a player-number record whose values are arrays of valid aspect identifiers) and discard a malformed run under the existing per-run discard rule, and SHALL keep backup schema version `2` and IndexedDB storage version `4` with no migration and no write on load.
- **F037-FR-012**: THE SYSTEM SHALL leave campaign 010 unchanged: existing Expert inline HP input, scenario grid, `scenario-completed` checkbox, no success modal and no `endingHp`/`endingAspects` capture or chips.
- **F037-FR-013**: THE SYSTEM SHALL write all technical documents, identifiers, test names and comments in English and all player-facing text in European Spanish (the existing accessible label `HP al final` and preserved hero name and numeric data values), SHALL use only declared design tokens with no hardcoded colours, SHALL add no runtime dependency, and SHALL preserve existing accessibility, single-write persistence, save-error handling and reversion semantics.

## 5. Key entities

- **Ending HP Chip Group**: `span[data-field="ending-hp"][data-role="ending-hp"]` inside an Expert `SUCCESSFUL` scenario row, with accessible name `HP al final`, containing one chip per stored ending HP entry in ascending player-number order. Presentational only; it is not persisted.
- **Ending HP Chip**: `span[data-role="ending-hp-chip"][data-player="{playerNumber}"]` showing `{heroeName}: {hp}` (or the `J{n}` fallback) and carrying the shared aspect chip hooks `data-value` / `data-split` and inline `--aspect-chip-primary` / `--aspect-chip-secondary`. Presentational only; it is not persisted.
- **Aspect Snapshot (`endingAspects`)**: Optional persisted `Record<number, HeroAspect[]>` on `ScenarioEntry`, keyed by player number and storing a copy of each player's ordered aspects at the time an Expert scenario became `SUCCESSFUL`. It is independent from the player's later `aspects` edits and follows the `endingHp` reversion lifecycle.
- **Aspect colour hooks**: The existing aspect chip `data-value` / `data-split` attributes and runtime `--aspect-chip-primary` / `--aspect-chip-secondary` custom properties consumed by the shared aspect chip CSS rules and `--aspect-*` tokens.

## 6. Success criteria

- SC-001: Automated tests determine the Expert aspect snapshot capture, clearing on reversion, duplication, Normal omission, backup acceptance/validation and campaign 010 exception; existing domain suites that assert exact scenario entries are updated to the new optional field without weakening assertions.
- SC-002: Expert successful scenario rows of campaigns 001–008 show one chip per player in ascending player-number order with text `{heroeName}: {hp}`, `data-player`, and aspect hooks matching single, dual and empty-list snapshots; no row renders the old `HP al final:` prefix.
- SC-003: A legacy successful Expert scenario without `endingAspects` renders chips using current player aspects and opens without writes; a scenario completed before an aspect change keeps its historical aspect colour.
- SC-004: `npm run test:ci`, `npm run lint`, `npm run build` and `npm run verify:docs` pass; `npm run lint:tokens` accepts the shared chip rules; backup schema version `2` and IndexedDB storage version `4` are unchanged; no runtime dependency is added.

## 7. Assumptions

- The square brackets in the requested format `[heroName: finishingHP]` are notation for the chip text; the visible text is `{heroeName}: {hp}` as confirmed by the developer.
- "Multiaspect if necessary" maps to the existing aspect chip conventions: an empty aspect list renders the `MULTIASPECT` purple token (`--aspect-multiaspect`) and a two-aspect list renders the diagonal split gradient.
- The aspect snapshot is taken from the committed run's players at the moment the scenario transition to `SUCCESSFUL` is persisted; the success modal edits only HP, so aspects are whatever the run had before opening the modal.
- Legacy successful scenarios stored without `endingAspects` are rendered with the matching player's current `aspects`; they are not migrated or rewritten on load.
- The backup envelope keeps schema version `2` because `endingAspects` is an optional additive scenario field that existing validation flows preserve and valid older backups remain readable; no transformation is needed. The IndexedDB store keeps version `4` because no key, index or record shape migration is required.
- Campaign 010 continues not to use `endingHp` and therefore captures no `endingAspects`.

## 8. Dependencies

- Shared scenario result and reversion code in `src/features/campaign-run-detail/domain/scenario-progress.ts`, campaign-specific reversion modules (`src/features/campaign-001/domain/reversion.ts`, `src/features/campaign-002/domain/reversion.ts`, `src/features/campaign-004/domain/frontier.ts`) and run lifecycle code in `src/features/run-lifecycle/domain/lifecycle.ts`.
- `ScenarioEntry` and player aspect types in `src/features/run-lifecycle/domain/campaign-run.ts` and `src/features/run-lifecycle/domain/aspect-catalog.ts`; hero aspect ordering in `src/features/run-lifecycle/domain/hero-aspect-policy.ts`.
- Backup codec and validation in `src/features/run-lifecycle/domain/backup-codec.ts` and backup/import behavior in `src/features/run-lifecycle/domain/backup.ts`.
- Scenario row rendering in `src/features/campaign-run-detail/ui/run-detail-screen.ts` and ending HP helpers in `src/features/campaign-run-detail/ui/`.
- Existing aspect chip renderer `src/features/run-lifecycle/ui/aspect-chip.ts`, aspect chip CSS rules in `src/features/campaign-run-selection/ui/campaign-run-selection.css`, scenario row styles in `src/features/campaign-run-detail/ui/run-detail.css`, and design tokens in `src/features/shared-theme/styles/tokens.css`.
- Existing campaign-run-detail, run-lifecycle, campaign reversion and backup Vitest suites, plus the documentation validation scripts (`npm run verify:docs`).

## 9. Out of scope

- Changing aspect editing controls, hero aspect policies, aspect labels, aspect colors or the aspect catalog.
- Changing the scenario success modal's HP inputs, validation, prefilling, focus handling, save-error behavior or single-write semantics except that the same write now also stores the snapshot.
- Changing campaign rules, scenario ordering, retries, defeat rules, reputation/frontier rules or existing `endingHp` progression behavior.
- Adding `endingHp`/`endingAspects` or chips to campaign 010.
- Bumping the IndexedDB storage version, migrating stored runs, bumping the backup schema version or changing backup encryption/merge semantics.
- Visual snapshot tests, new runtime dependencies, CSS frameworks or translations of source JSON values.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-181 | Replace the Expert scenario-card `HP al final: J1 10, J2 9` text with one `[data-role="ending-hp-chip"]` per player showing `{heroeName}: {hp}` (no literal brackets) in ascending player-number order inside `[data-role="ending-hp"]`, with the existing `HP al final` accessible name preserved on the container. |
| D-182 | Persist a per-scenario aspect snapshot `endingAspects?: Record<number, HeroAspect[]>` on `ScenarioEntry`, captured from each player's current ordered `aspects` in the same write as `endingHp` when an Expert scenario becomes `SUCCESSFUL`; mirror `endingHp` reversion/clearing/duplication behavior, keep legacy fallback to current aspects without load writes, and keep backup schema version `2` and storage version `4` with import validation of the optional shape. |
| D-183 | Colour each ending HP chip through the shared aspect chip hooks and `--aspect-*` design tokens: solid single aspect, diagonal split for two aspects, purple `--aspect-multiaspect` for an empty list, reusing the existing aspect chip CSS mappings for the new chip role rather than duplicating token colours. |

Full rationale is recorded in `specs/decisions-2026-12-21-expert-ending-hp-chip.md`.
