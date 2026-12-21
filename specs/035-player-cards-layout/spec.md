# Spec 035 — Player Cards Layout Frame

**Feature Branch**: `035-player-cards-layout`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "A frame that contains all cards, player cards depending on player count. A player card with common data, such as HP, aspect, etc., which is already mentioned in the common campaign specs, and then a part that is for each specific campaign where each campaign shows its elements." Follow-up: build the shared layout component and adopt it in the run detail screen, with the frame owning layout and named regions only; the run detail screen keeps rendering the common header content and each campaign keeps appending its own player controls into the body region.

This feature's requirements use the `F035-FR-xxx` namespace. It introduces a shared, presentational player-card layout component in `src/features/player-cards/ui/` and makes the run detail screen the first consumer, replacing the current `[data-role="player-panel"]` / `[data-role="player-entry"]` wrappers built by `src/features/campaign-run-detail/ui/run-detail-screen.ts`. The frame keeps the cards in a single vertical column at every viewport width, with each card's shared header and campaign body regions laid out as horizontal wrapping rows. This feature must not be confused with the separate player-card controls and per-campaign data already specified in the campaign contracts: it moves markup ownership, not campaign rules, persisted fields, schemas or backups.

## 1. Context and objective

Today the run detail screen builds one panel element and, inside it, one entry per player directly from `createPlayerPanel`. The panel is a single-column grid of entries; each entry is a flex-wrapping row that receives the shared fields (hero name, Expert base HP, current HP, aspect controls) and then the campaign-specific player controls appended by the active section through the `appendPlayerControls` hook registered in `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` (campaigns 001, 002 and 005 contribute controls today). Nothing prevents the panel from becoming a grid of cards, but the markup structure, its data roles and its styles are owned by the run detail screen and mixed with the run's rules, so a count-aware card layout cannot be reused or reasoned about without reading the screen.

The objective is to separate the layout from the content:

- A shared frame component renders one card per player, in player order, and exposes a stable named header region and body region per card. It knows only about layout and ordering: not about campaigns, heroes, aspects, HP rules, run state or persistence.
- Every card occupies the full available width and the cards stack in one vertical column in player order, while each card's header and body regions lay out their content horizontally and wrap only when needed; the frame still reports the player count on `data-players`.
- The run detail screen passes its existing shared fields into each card's header region and keeps the `appendPlayerControls` hook contract, retargeted so campaign controls append into the card's body region instead of the whole entry.
- The migration renames the markup roles from `player-panel` / `player-entry` to the new frame and card roles, updating the affected selectors, styles and test fixtures without changing any visible behavior, rule, field, value or persisted shape.

## 2. Needs

### Users / actors

- Campaign Tracker player viewing a run detail screen with one to four players on a phone, tablet or desktop window, who needs each player's common data and campaign-specific controls grouped in a card and arranged according to the available width.
- Campaign Tracker player whose run belongs to a campaign that contributes no player controls, who must still see the same card with the shared fields and no empty visual gap where the body region is.
- Campaign contributor (internal developer role) adding a campaign's player controls, who needs one documented region per card as the append target without touching the shared frame or screen layout.

### User stories

- **US1 (P1)**: As the run detail screen, I want a shared frame that renders one card per player with a header region and a body region, so that the common player data and the campaign-specific controls have stable, separated homes that the layout component itself does not need to understand.
- **US2 (P1)**: As a player viewing a run with one to four players, I want every player card in a single vertical stack with its content laid out horizontally, so that no card becomes narrow and each player's data reads left to right without horizontal overflow.
- **US3 (P1)**: As a player using the run detail screen, I want the migrated cards to keep every existing field and control working exactly as before (HP editing, aspect selectors, campaign player controls, read-only and Expert rules), so that the layout change does not alter behavior while the campaign controls appear inside their own body region of the card.

## 3. User scenarios and testing

### User Story 1 — Shared frame, card shell and named regions (Priority: P1)

The frame factory receives one input per player in the order the cards must render. Each input carries the player number and two callbacks: one fills the card's header region and one fills the card's body region. The factory builds the frame, each card and both regions before invoking the callbacks, so each callback receives the real region element of its own card. The returned element is the whole frame; the caller appends it wherever it needs it.

**Why this priority**: The frame and its regions are the shared contract the run detail screen and future consumers build on; nothing else in the feature is possible without them.

**Independent Test**: Call the frame factory with two players whose callbacks append marked spans, assert the frame's role and player count, the two cards and their player markers in order, and assert each marked span landed inside the header or body region of its own card.

**Acceptance scenarios**:

1. **Given** an input list of three players numbered 1, 2 and 3, **When** the frame factory is called, **Then** it returns an `HTMLElement` whose `data-role` is `player-cards`, whose `data-players` is `3`, and whose direct children are three elements with `data-role` `player-card` and `data-player` values `1`, `2` and `3` in that order.
2. **Given** any card produced by the frame, **When** its children are inspected, **Then** its first child is an element with `data-role` `player-card-header` and its second child is an element with `data-role` `player-card-body`, and both regions are children of that card only.
3. **Given** a card whose header callback appends an element with `data-field` `hero-name`, **When** the frame is inspected, **Then** that element is a child of the card's `player-card-header` region and is not inside the card's body region; the same holds symmetrically for a body callback element appended to the body region and kept out of the header region.
4. **Given** the frame factory is called with one input per card, **When** rendering completes, **Then** each card's header callback was called exactly once with that card's own header region element, each card's body callback was called exactly once with that card's own body region element, and no callback received another card's region element or the card element itself.
5. **Given** an input whose body callback is omitted, **When** the frame is rendered, **Then** the card still has a `player-card-body` region as its second child, and that region has no child nodes.
6. **Given** an empty input list, **When** the frame factory is called, **Then** it returns the `player-cards` frame with `data-players` `0` and no card children, without throwing.
7. **Given** two separate frame factory calls with identical inputs, **When** both frames are inspected, **Then** they share no element instances, and appending a node to one frame's region does not change the other frame.

### User Story 2 — Single-column card stack with horizontal card content (Priority: P1)

The frame renders every card in one vertical column at every viewport width; no count-dependent column rules are applied. Each card's header region and body region keep horizontal wrapping rows so the shared fields and campaign controls flow side by side on one line and wrap only when the width requires it. The layout component's stylesheet lives with the component, is loaded by the application entry point and uses only declared design tokens. jsdom does not evaluate layout, so the DOM contract (`data-players`, region roles and order) is covered by automated tests and the single-column arrangement, horizontal content flow, overflow and empty-body collapse are verified manually in a browser at narrow and wide widths.

**Why this priority**: Keeping cards full width and stacked avoids the narrow and square multi-column arrangements the developer rejected for three or four players, and horizontal wrapping inside the card keeps the shared fields and campaign controls on a single readable row.

**Independent Test**: Render frames with one, two, three and four players through the run detail screen and a standalone fixture, confirm each frame reports its player count, then verify in a browser at narrow (below 640 CSS px) and wide (1024 CSS px or more) widths that the cards stack in one full-width column with their header and body content flowing horizontally and never cause horizontal overflow.

**Acceptance scenarios**:

1. **Given** a frame with any number of cards from one to four, **When** it is rendered at any viewport width, **Then** the cards occupy a single grid column, each card takes the full available width and the cards stack vertically in player order with the shared card gap between them.
2. **Given** a frame with two or more cards, **When** it is rendered at 640 CSS px or wider, **Then** the cards still stack in one vertical column and no two cards share a row.
3. **Given** a card's header region or body region, **When** it is rendered at a width where its content fits, **Then** the region lays its children out horizontally in one row with the shared gap instead of stacking them vertically.
4. **Given** a card whose header or body content exceeds the available width, **When** it is rendered, **Then** the region wraps its children onto additional lines inside the card without the card or the frame overflowing horizontally.
5. **Given** a card containing a long unbroken value or a wide campaign control, **When** it is rendered at any width, **Then** the card does not force the column wider than the available width and the frame does not overflow horizontally.
6. **Given** a card whose body region is empty, **When** it is rendered, **Then** the empty body region contributes no visible gap or spacing inside the card.
7. **Given** the component stylesheet, **When** validation runs, **Then** every color, spacing, radius and border value resolves through declared design tokens and no campaign stylesheet or theme rule is required by the frame.

### User Story 3 — Run detail screen adoption (Priority: P1)

The run detail screen builds its player area with the shared frame. Each run player produces one card in player order. The shared fields keep their current construction and behavior inside the card's header region: hero name, Expert base HP and current HP (inline input or read-only span depending on the campaign extension), and the aspect controls selected by the hero aspect policy. The campaign sections keep their `appendPlayerControls` hook, whose first argument becomes the card's body region instead of the whole entry, so every campaign-contributed control renders inside the body region of the player it belongs to.

**Why this priority**: Without adoption, the shared frame has no production caller and the old wrappers, roles and duplicated layout remain the real implementation.

**Independent Test**: Render the run detail screen for runs of campaigns with and without player controls, with one and several players and in Normal and Expert modes, assert the frame and card structure, the placement of shared fields in header regions and campaign controls in body regions, and run the existing run detail, seeded run detail and campaign UI suites after their selector updates to confirm behavior is unchanged.

**Acceptance scenarios**:

1. **Given** a stored run whose player count is three, **When** the run detail screen renders it, **Then** the screen contains one `player-cards` frame with `data-players` `3` and three `player-card` children whose `data-player` values follow the run's player order, and the screen contains no element with `data-role` `player-panel` or `player-entry`.
2. **Given** a rendered run detail screen, **When** a player card is inspected, **Then** its `player-card-header` region contains the player's `hero-name` field, the Expert `base-hp` field and `current-hp` control when the run is Expert, and the aspect controls for the hero's aspect policy; the header region contains no element contributed by a campaign's `appendPlayerControls` hook.
3. **Given** a campaign section that exposes `appendPlayerControls` (for example campaign 001 Expert obligation controls, campaign 002 collection controls or campaign 005 role controls), **When** the run detail screen renders, **Then** the hook receives that player's `player-card-body` region element as its first argument and the controls it appends are descendants of that player's body region, not of another player's card and not of the header region.
4. **Given** a campaign whose section does not expose `appendPlayerControls`, **When** the run detail screen renders, **Then** each player card still has an empty `player-card-body` region after its header region, and the shared fields behave as before.
5. **Given** the existing run detail interactions, **When** a player edits the inline Expert current HP, changes a single aspect, changes a paired two-aspect selection, or opens an aspect policy chip, **Then** the same domain mutation and persistence path runs with the same arguments as before the migration and the re-rendered frame shows the updated values.
6. **Given** a terminal or read-only run, **When** the run detail screen renders, **Then** the inputs, selects, HP controls and campaign controls inside every card remain disabled or hidden exactly as they were before the migration.
7. **Given** the Expert ending-HP capture, scenario success flow, heal flow and campaign section controls, **When** their existing run detail suites run against the migrated screen, **Then** they pass with only their player wrapper selectors updated from `player-entry` to `player-card` and no behavioral assertion changed.
8. **Given** the run detail stylesheet and the component stylesheet, **When** the migration is complete, **Then** no stylesheet or source file references the `player-panel` or `player-entry` roles, the styling previously applied to the panel and entry is preserved for the card and its two regions (including the mobile full-width children and the campaign control flex-basis rules), and the card container uses the theme surface, border, radius and spacing tokens the panel used.
9. **Given** a run whose player count changes between rendered updates (for example after loading a different run into the same host), **When** the host re-renders, **Then** the frame is rebuilt with the new card count and each frame's regions and listeners belong to the latest render only.
10. **Given** an Expert run whose player card header shows the printed HP field and the read-only current HP span, **When** the header is inspected and rendered, **Then** both read-outs are presented as inline chips with the unchanged text `HP impreso: {printed}` and `HP actual: {current}` (em dash when the value is missing), while the inline-editing current HP input keeps its label and input presentation (F035-FR-014, D-178).

## 4. Functional requirements

- **F035-FR-001**: The system MUST expose a shared frame factory `createPlayerCardsFrame` from `src/features/player-cards/ui/player-cards-frame.ts` that accepts a readonly list of player card inputs and returns the root `HTMLElement` with `data-role` `player-cards`.
- **F035-FR-002**: The frame root MUST carry `data-players` equal to the number of supplied cards written as a decimal string, and MUST render one `player-card` child per input, in input order, each with `data-player` equal to that input's `playerNumber` written as a decimal string.
- **F035-FR-003**: Each card MUST contain exactly one `player-card-header` region and one `player-card-body` region as its first and second children respectively, both created before any content callback runs, and the body region MUST be present even when the input supplies no body callback or the callback appends nothing.
- **F035-FR-004**: The frame MUST invoke a card input's header callback exactly once with that card's header region element and its optional body callback exactly once with that card's body region element; callbacks MUST NOT receive the card element or another card's region, and the region element MUST be the callback's only argument.
- **F035-FR-005**: The frame module MUST NOT import domain, data or persistence modules, read run state, know campaign identifiers, player counts limits, heroes, aspects, HP rules or user data, and MUST NOT branch on campaign or player identity; it MUST only build layout elements and invoke the supplied callbacks.
- **F035-FR-006**: The frame stylesheet `src/features/player-cards/ui/player-cards.css` MUST be imported by `src/main.ts` and MUST arrange the frame as a single vertical column at every viewport width, with each card taking the full available width and no count-dependent column rules; each card header and body region MUST lay its content out as a horizontal wrapping row with the shared gap, and the card and its contents MUST NOT overflow the column.
- **F035-FR-007**: Every spacing, radius, border and color value in the frame stylesheet MUST resolve through declared design tokens, and the empty body region MUST be visually collapsed without removing the region element from the DOM.
- **F035-FR-008**: When the run detail screen renders its player area, it MUST use the shared frame instead of the previous panel and entry wrappers, so that the rendered screen contains no `player-panel` or `player-entry` role, and it MUST pass the run's players to the frame in the run's player order.
- **F035-FR-009**: When the run detail screen fills a player's header region, it MUST keep placing the hero name, the Expert base HP field, the Expert current-HP control (editable input for the campaign extension that declares inline editing, read-only display otherwise) and the aspect controls for the hero aspect policy in the header region, preserving their existing order, labels, handlers, validation and read-only behavior.
- **F035-FR-010**: When a campaign section exposes `appendPlayerControls`, the run detail screen MUST call it with that player's body region element as its first argument and pass the run, player and read-only flag unchanged, so each campaign's player controls are rendered inside that player's body region only.
- **F035-FR-011**: The migration MUST NOT change persisted run shapes, IndexedDB schema versions, backup formats, creation flows, campaign rule modules, campaign identifiers, hero catalog lookups or any Spanish player-facing label.
- **F035-FR-012**: The run detail and campaign stylesheets MUST retarget the former entry-level selectors to the new card, header region and body region roles so that existing field, label, control, warning, mobile full-width and campaign-control layout rules keep their current effective styling and specificity.
- **F035-FR-013**: Automated tests for the frame and for the migrated run detail screen MUST cover the acceptance scenarios in section 3, updating existing player wrapper selectors in affected suites without weakening or altering their behavioral assertions.
- **F035-FR-014**: The run detail header MUST present the Expert printed HP field and the read-only current HP span as inline chips styled in `src/features/campaign-run-detail/ui/run-detail.css` through their existing `data-field` and `data-role` hooks and declared design tokens, with the current HP chip using a `--color-info` background and `--text-on-info` text so contrast meets WCAG AA in every campaign theme, keeping the unchanged text `HP impreso: {printed}` and `HP actual: {current}` with the em dash fallback, intrinsic chip width inside the wrapping header row, and no change to DOM structure, field order, handlers or the inline-editing current HP label and input.

## 5. Key entities

- **Player card input**: Presentational input to the frame, holding the player number used for the card data attribute plus the header and optional body content callbacks. It is not persisted and is created per render.
- **Player cards frame**: Root layout element with the `player-cards` role and a `data-players` count attribute; owns the single-column stack and the order of the cards.
- **Player card**: Card element with the `player-card` role and a `data-player` marker; owns the two ordered regions and the card surface styling. It is not persisted.
- **Header region**: First region of a card (`player-card-header`), a slot filled by the consumer with the player's common fields. The frame never inspects or validates its contents.
- **Body region**: Second region of a card (`player-card-body`), a slot filled by the consumer with campaign-contributed player controls, hidden visually when empty. It replaces the former entry element as the target passed to campaign player-control hooks.

## 6. Success criteria

- `npm run test:ci` passes with new frame tests covering the shared frame and region contract and updated run detail, seeded run detail and campaign UI suites covering the migrated screen.
- `npm run build`, `npm run lint` and `npm run lint:lang` pass with no strictness, rule or configuration exception introduced.
- `npm run verify:docs` passes, including the token check over the new stylesheet and all documentation and reference checks.
- A source search finds no remaining `player-panel` or `player-entry` role reference in production code or stylesheets under `src/`; only negative test assertions that those roles are absent keep naming them.
- Manual browser verification recorded in a manual-check note confirms the single-column card stack and horizontal header/body content for one to four players at narrow and wide widths, the absence of horizontal overflow, the collapsed empty body region, the preserved control styling and touch target sizes, and the unchanged behavior of the existing run detail controls.
- The frame and its stylesheet contain no campaign identifier, hero, aspect, HP or persistence reference.

## 7. Assumptions

- The frame renders whatever card count it receives without enforcing the one-to-four player creation range; callers pass valid player numbers and the frame only reports the count.
- Duplicate or non-sequential player numbers are not validated by the frame; the run detail screen and creation rules remain responsible for valid player numbering.
- The frame keeps the repository's plain-element convention: elements are created with `document.createElement('div')` and identified through `data-role` and `data-field` attributes with no new ARIA landmark or heading added in this feature.
- The frame does not reorder, sort, collapse, filter or drag cards, and it exposes no public re-render or update API; consumers rebuild the frame on each render.
- The frame arranges cards in one vertical column at every viewport width; only the content inside each card's header and body regions wraps horizontally, and the frame applies no count-dependent column rules.
- The header region's contents stay owned by the run detail screen; the frame does not render common header cells, labels or value formatting and does not move HP, hero or aspect rules into the shared component.
- The migration keeps the existing visual identity for each player's block by moving the former panel surface styling onto the card, so the change is structural and layout-only rather than a redesign.
- The campaign player-control hook contract is changed only in its target element (from entry to body region); its name, argument order, ownership and return behavior stay unchanged.
- The creation screen's player section form is out of scope and keeps its current markup.

## 8. Dependencies

- `specs/campaigns/visual_spec.md` — shared card surface, radius and spacing token conventions.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — first and only consumer migrated by this feature.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — registry that wires the `appendPlayerControls` hook; its contract shape is preserved.
- `src/features/campaign-run-detail/ui/run-detail.css` — stylesheet whose entry-level selectors are retargeted.
- `src/features/shared-theme/styles/tokens.css` and `src/index.css` — design tokens consumed by the new stylesheet.
- `src/features/campaign-001/ui/decision-controls.ts`, `src/features/campaign-002/ui/campaign-002-section.ts` and `src/features/campaign-005/ui/campaign-005-section.ts` — existing `appendPlayerControls` implementations whose controls move into the body region.
- `src/main.ts` — application stylesheet import list, which must import the new component stylesheet.

## 9. Out of scope

- Rendering the common header cells (hero name, HP, aspects) inside the frame or moving their rules, formatting or validation into a shared component.
- Moving aspect, hero, HP or other campaign-specific player state into a new base/derived data model, splitting or deprecating the merged `PlayerData` shape, or changing run creation and validation.
- Migrating the creation screen player sections or any other screen to the frame.
- Multi-column, breakpoint-driven or container-query-driven card arrangements, animated reflow, drag-and-drop ordering, collapsing cards or per-card actions.
- Adding new ARIA landmarks, heading levels, keyboard navigation or focus management beyond the existing controls.
- Changing campaign rules, scenario data, labels, player counts, persisted shapes, IndexedDB schema versions, backup formats or statistics.
- Redesigning the visual identity of the card, adding campaign-themed card colors or replacing the shared theme tokens.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-174 | Keep the composition design discussed with the developer: a dumb frame owns layout and named regions only, and the common header content stays rendered by the run detail screen inside the header slot instead of the frame rendering base player cells that campaigns override. |
| D-175 | Every card has a header region and a body region; the run detail screen fills the header with the existing common fields, and the existing campaign `appendPlayerControls` hook targets the body region. An empty body region stays in the DOM and is collapsed with CSS. |
| D-176 | The frame stacks every card in one vertical column at every viewport width, with each card taking the full available width and its header and body regions laying their content out in horizontal wrapping rows. `data-players` stays as the reported player count but does not drive column layout. The same feature migrates the run detail screen and retargets the former panel and entry styles, roles and tests. |
| D-177 | The frame imports no domain or data modules and this feature does not change persisted shapes, schemas or backups; splitting the merged `PlayerData` type stays a separate future feature. |
| D-178 | The Expert printed HP and read-only current HP read-outs in the player card header render as inline chips carrying the full `HP impreso: {printed}` and `HP actual: {current}` text instead of plain text. Printed HP is a neutral bordered chip and current HP is an info-colored chip using a `--color-info` background with `--text-on-info` text so contrast meets WCAG AA in every campaign theme; the campaign 010 inline-editing current HP input keeps its label and number input. | The developer asked for the HP read-outs to be chips with the label and value inside one pill, so the header scans as compact data chips next to the hero name. |
