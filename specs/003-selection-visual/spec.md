# Spec 003 — Visual for the campaign selection and run selection screens

> Spec of **visual appearance** (WHAT is seen and WHY it is seen that way), independent of the
> functionality. The functionality of the campaign selection screen is defined
> in `specs/001-campaign-selection/spec.md`; that of the run selection screen in
> `specs/002-campaign-run-selection/spec.md`. The data modeling is in
> `specs/campaigns/data_spec.md`. This spec defines the **visual** of both
> screens: layout, tokens, components, responsive states, relying on
> `specs/campaigns/visual_spec.md` and on the `specs/campaigns/*/visual_spec.md`.

Visual requirements keep the `RV-n` identifiers used by the rest of the
specification tree; they are this feature's requirements and are not part of the
campaign `C001-FR-xx` namespace.

## 1. Context and objective

The entry flow of the application has two consecutive screens with different visual
roles. The **campaign selection** is the entry door: it must
present all the expansions in a clear and attractive way so that the player
chooses which one to play, using a neutral visual base of the whole application. The
**run selection** already belongs to a specific campaign: the player arrives at it
knowing which campaign they have chosen and needs to see their runs, continue one
or start a new one; that is why it is themed with the visual identity of that campaign.
This separation (neutral → themed) is the central visual decision of the spec.

## 2. Needs

### Users / actors

- Marvel Champions LCG player who wants to choose a campaign and then a
  run of that campaign (view, continue, duplicate, delete or create).

### User stories

- **H1**: As a player I want to see all the campaigns represented by their cover and
  name to recognize and identify at a glance which one I want to play.
- **H2**: As a player I want to know, without text, that each campaign has its own
  visual identity to distinguish it when entering its runs.
- **H3**: As a player I want a list of the runs of the chosen campaign, readable
  on mobile, to recognize each run by its key data and continue it.
- **H4**: As a player I want to see at a glance the heroes and their aspects to
  quickly identify a specific run.
- **H5**: As a player I want a clear invitation to create the first run when the
  campaign does not have any yet.

## 3. User scenarios and testing

### User Story 1 — Recognize a campaign by its card (Priority: P1)

**Independent test**: Open campaign selection at mobile, tablet and desktop widths and verify
cover, name and optional description in a responsive grid.

**Acceptance scenarios**:

1. **Given** the neutral base, **When** campaign selection renders, **Then** background, surfaces, text and components follow `specs/campaigns/visual_spec.md` (RV-1).
2. **Given** a campaign with a cover, **When** its card renders, **Then** the cover is the primary image, followed by name and optional description (RV-4).
3. **Given** a campaign without a cover, **When** its card renders, **Then** a placeholder keeps grid alignment (RV-5, RV-8a).
4. **Given** no campaigns, **When** the screen renders, **Then** an empty-state message appears (RV-6).
5. **Given** a catalog load failure, **When** the screen renders, **Then** an error state with retry replaces the grid (RV-7).

### User Story 2 — Feel the campaign identity on run selection (Priority: P1)

**Independent test**: Open run selection for a campaign with and without `visual_spec.md` and
compare tokens, header and watermark.

**Acceptance scenarios**:

1. **Given** a campaign with `visual_spec.md`, **When** run selection renders, **Then** its background gradient, primary color, surfaces, display font, bottom border and watermark apply (RV-2, RV-8).
2. **Given** a campaign without `visual_spec.md`, **When** run selection renders, **Then** neutral base tokens apply and the watermark is omitted (RV-3, D-16).
3. **Given** a themed header, **When** it renders, **Then** it shows the cover or placeholder, the campaign name and the complete visual identity (RV-8).

### User Story 3 — Read and act on a run card (Priority: P1)

**Independent test**: Render runs with several players and aspects, then verify chips, actions and
the modal.

**Acceptance scenarios**:

1. **Given** several runs, **When** the list renders, **Then** cards stack in one column (RV-9).
2. **Given** a run card, **When** it renders, **Then** start date, player count, difficulty, status, completed-scenario count and `Entrar` are visible (RV-10).
3. **Given** players with aspects, **When** hero chips render, **Then** single-aspect chips use the official aspect color and Spanish label, an Adam Warlock player shows a purple `Multiaspecto` chip, a Spiderwoman player shows one diagonally split chip with both colors and labels, and no chip appears when no aspect applies (RV-11, D-12, feature 032 D-158).
4. **Given** no runs, **When** the screen renders, **Then** `Aún no hay partidas` and `Nueva partida` are the main action (RV-12).
5. **Given** a run-list load failure, **When** the screen renders, **Then** an error state with retry appears (RV-13).
6. **Given** sort controls, **When** the toolbar renders, **Then** it uses the active theme's `select` and `btn` components (RV-18, D-15).

### User Story 4 — Interact safely (Priority: P1)

**Independent test**: Activate `Entrar`, duplicate, delete and keyboard navigation; enable reduced
motion and verify animations stop.

**Acceptance scenarios**:

1. **Given** a run card, **When** the player activates `Entrar`, **Then** the game flow opens without changing run status; card body and duplicate/delete do not navigate (RV-14, D-13).
2. **Given** duplicate and delete actions, **When** they render, **Then** they are visually secondary/danger relative to `Entrar` (RV-15).
3. **Given** a deletion request, **When** the confirmation modal opens, **Then** it uses the active theme and warns about backup recovery (RV-16).
4. **Given** `prefers-reduced-motion`, **When** the screens render, **Then** entrance and transition animations are disabled while focus and state changes remain instant (RV-17, D-18).

### Edge cases

- Campaign without a box cover (placeholder).
- Campaign without `visual_spec.md` (neutral tokens and no watermark; D-16).
- Loading of campaigns or runs (skeleton placeholders; retry error state on failure).
- Campaign without runs (invitation empty state).
- Error loading campaigns or runs (error state with retry).
- Newly created run without heroes/aspects assigned yet (key data shown, heroes area empty or placeholder); an Adam Warlock player shows the `Multiaspecto` tag (feature 032).
- Deletion of a run (confirmation with warning).

## 4. Functional requirements

### General appearance

- **RV-1**: THE SYSTEM SHALL apply the visual base of `specs/campaigns/visual_spec.md` to the
  campaign selection screen (background, surfaces, text and neutral components).
- **RV-2**: WHILE the run selection screen shows a campaign, THE SYSTEM SHALL load
  the visual tokens of `specs/campaigns/{id}/visual_spec.md` for
  that campaign (background gradient, primary color, surfaces, display font,
  bottom border and visual signature as watermark).
- **RV-3**: WHEN `visual_spec.md` does not exist for a campaign, THEN THE SYSTEM
  SHALL apply the neutral base tokens of `specs/campaigns/visual_spec.md` to its run selection.

### Global aspect tokens (neutral, shared by all campaigns)

The aspect colors are official to the game (FFG) and are applied as global
tokens, not per campaign:

| Aspect | Color | Hex | Token CSS |
|---|---|---|---|
| `Liderazgo` | Blue | `#1565C0` | `--aspect-leadership` |
| `Agresividad` | Red | `#C62828` | `--aspect-aggression` |
| `Protección` | Green | `#2E7D32` | `--aspect-protection` |
| `Justicia` | Yellow | `#F9A825` | `--aspect-justice` |
| `Masacrismo` | Pink | `#E91E8C` | `--aspect-pool` |
| `Multiaspecto` | Purple | `#7B1FA2` | `--aspect-multiaspect` |

The five rows above are the selectable hero aspects; `--aspect-multiaspect` is a
display-only tag token added by feature 032 for the multiaspect hero policy (D-158).

These tokens are defined in the shared theme stylesheet owned by this feature
(`src/features/shared-theme/styles/tokens.css`) and are not overwritten by any
per-campaign `visual_spec.md` or campaign CSS override.

### Cover image assets

- **RV-8a**: THE SYSTEM SHALL look for the cover of each campaign in
  `public/campaigns/{id}/cover.webp`. If it does not exist, the placeholder is used
  (gradient with the primary color of the campaign + campaign name as text).
- The box cover assets are provided as image files in
  `public/campaigns/{id}/cover.webp` (recommended format: WebP; fallback: PNG/JPG).

### Campaign selection

- **RV-4**: THE SYSTEM SHALL display the campaigns in a responsive grid (`grid`) in which
  each card uses the box cover of the product as the main image at the top,
  followed by the campaign name and a short description below.
- **RV-5**: IF there is no cover image available for a campaign, THEN THE
  SYSTEM SHALL display a placeholder in its place without breaking the
  grid alignment.
- **RV-6**: IF there are no campaigns available, THEN THE SYSTEM SHALL display a
  message indicating that there are no campaigns (empty state).
- **RV-7**: IF the loading of campaigns fails, THEN THE SYSTEM SHALL display an error
  state with a retry option, instead of an empty grid.

### Run selection (themed per campaign)

- **RV-8**: THE SYSTEM SHALL display a themed campaign header with the cover
  (or placeholder), the campaign name and the complete visual identity of that
  campaign according to its `visual_spec.md` (background gradient, display font,
  bottom border with accent color, visual signature as watermark). The header is
  identical on the per-campaign run list, on the run detail and on the run creation
  screen, and spans the shared content column edge-to-edge (D-112).
- **RV-9**: THE SYSTEM SHALL present the runs as cards stacked in a single
  column (vertical list), prioritizing mobile readability.
- **RV-10**: Each run card SHALL display the key data — start date, number
  of players, difficulty, status and completed-scenario count — next to a main
  "Entrar" button.
- **RV-11**: THE SYSTEM SHALL display on each card the list of the players' heroes,
  each one accompanied by an aspect chip reflecting the player's stored aspects and
  hero policy: a single aspect uses its official color (`Liderazgo` blue `#1565C0`,
  `Agresividad` red `#C62828`, `Protección` green `#2E7D32`, `Justicia` yellow
  `#F9A825`, `Masacrismo` pink `#E91E8C`) and Spanish label; a player with zero
  aspects under the multiaspect hero policy (Adam Warlock) shows a purple
  `Multiaspecto` chip (`--aspect-multiaspect`, `#7B1FA2`); a player with two aspects
  (Spiderwoman) shows one chip diagonally split between both official colors and
  labelled with both Spanish aspect labels joined by `+`; players without an applicable
  aspect show no chip (D-12; feature 032 F032-FR-007, D-158).
- **RV-12**: WHEN there are no runs for the campaign, THEN THE SYSTEM SHALL display
  an invitation message (`Aún no hay partidas`) next to a prominent "Nueva partida"
  button as the main action.
- **RV-13**: IF the loading of runs fails, THEN THE SYSTEM SHALL display an error
  state with a retry option.
- **RV-18**: THE SYSTEM SHALL present the sort field dropdown and direction toggle
  defined in Spec 002 F002-FR-06/F002-FR-07 in a toolbar above the run list, using the
  `select` and `btn` components of the active theme (D-15).

### Interaction and states

- **RV-14**: WHEN a player presses the `Entrar` button on a run card, THE SYSTEM
  SHALL navigate directly to the game flow (enter, without changing any run
  status), without going through an intermediate detail screen. The card body and
  the duplicate/delete buttons SHALL NOT trigger navigation (D-13).
- **RV-15**: THE SYSTEM SHALL visually distinguish the duplicate and delete buttons
  (secondary / danger) from the main "Entrar" button, using the components
  `btn` of the active theme.
- **RV-16**: WHEN deleting a run is requested, THE SYSTEM SHALL show the confirmation
  modal with the style of the active theme, warning that the action cannot be
  undone unless a backup exists.
- **RV-17**: THE SYSTEM SHALL respect `prefers-reduced-motion` by disabling entrance
  and transition animations; instant focus and state changes remain (D-18).

### Non-functional requirements

- Both screens SHALL be responsive and optimized for mobile (breakpoints of
  `specs/campaigns/visual_spec.md`: 1 column at <640px, 2 at 640-1023px, 4 at ≥1024px for the
  campaign grid; run list in a single column).
- Touch targets SHALL measure at least 44×44px.
- The visible text of the interface SHALL be in European Spanish.
- The text SHALL meet WCAG 2.1 AA contrast over the surfaces of the active theme:
  4.5:1 for normal text and 3:1 for large text (D-14).
- While campaigns or runs are loading, both screens SHALL show skeleton
  placeholders in place of the cards (D-03).
- Many runs SHALL be presented with simple vertical scroll, without pagination
  or infinite loading (D-17).
- All actions SHALL be accessible by keyboard, with a visible focus ring defined
  in this feature's shared theme (`src/features/shared-theme/styles/tokens.css`),
  applied through `:focus-visible` on interactive controls.

## 5. Key entities

- **Neutral theme**: The shared base tokens applied to campaign selection.
- **Campaign theme**: The per-campaign token overrides applied to run selection.
- **Aspect chip**: A colored pill with the Spanish aspect label; a purple `Multiaspecto` tag for a multiaspect hero with zero aspects and a diagonally split two-color chip with both labels for two aspects (feature 032; D-158).
- **Cover asset**: `public/campaigns/{id}/cover.webp` or its placeholder.
- **Skeleton card**: The loading placeholder used instead of a campaign or run card.

## 6. Success criteria

- Manual visual verification of both screens at the breakpoints of
  `specs/campaigns/visual_spec.md` (mobile, tablet, desktop).
- The run selection loads and uses the tokens of at least one `visual_spec.md`
  of a campaign and the neutral fallback for another one.
- Components (cards, aspect chips, buttons, confirmation modal, empty
  states) are consistent with `specs/campaigns/visual_spec.md`.
- Cover fallback, empty state for campaigns and for runs, and error states
  are manually verified.
- Touch targets (≥44px), visible focus and `prefers-reduced-motion` are verified.

## 7. Assumptions

- The three initial doubts are resolved: covers use `public/campaigns/{id}/cover.webp` with a placeholder fallback; aspect mapping uses the five official FFG colors as global tokens; run selection applies the complete campaign `visual_spec.md`. Feature 032 adds the purple `--aspect-multiaspect` token for the display-only `Multiaspecto` tag (D-158).
- Campaign visual specs already exist and are not authored by this feature.
- The shared theme stylesheet is the single owner of the global aspect tokens.

## 8. Dependencies

- `specs/campaigns/visual_spec.md` for the shared visual base and breakpoints.
- `specs/campaigns/*/visual_spec.md` for per-campaign identities.
- `src/features/shared-theme/styles/tokens.css` for the runtime tokens.
- Spec 001 and Spec 002 for the functional behavior of both screens.

## 9. Out of scope

- The detail/game screen of a run (it opens when pressing "Entrar" and is
  specified in another spec).
- The creation flow of a new run (specified in `specs/012-campaign-run-creation/spec.md`).
- The editing of the data of an existing run.
- The editing, creation or deletion of campaigns.
- The content of the per-campaign `visual_spec.md` (they already exist).
- The functional specification of these screens (Specs 001 and 002).

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-03 | Show skeleton placeholders while campaigns or runs load. |
| D-12 | Aspect chips carry the Spanish aspect name; no chip without an assigned aspect. |
| D-13 | Only `Entrar` navigates; the card body and duplicate/delete do not. |
| D-14 | Visible text meets WCAG 2.1 AA contrast (4.5:1 normal, 3:1 large). |
| D-15 | Sort controls live in a toolbar using the active theme's `select` and `btn`. |
| D-16 | No `visual_spec.md` means neutral tokens and no watermark. |
| D-17 | Many runs use simple vertical scroll; no pagination or infinite loading. |
| D-18 | `prefers-reduced-motion` disables entrance and transition animations. |
| D-112 | The campaign header looks the same on the per-campaign run list, the run detail and the run creation screen: same cover or placeholder, campaign name, watermark and shared content column, with the banner spanning the column edge-to-edge. |

### Feature 032 amendment (2026-12-18)

Adds the purple `--aspect-multiaspect` token (`#7B1FA2`) for the display-only `Multiaspecto` tag shown for Adam Warlock (zero aspects), documents the diagonal split chip showing both colors and labels for Spiderwoman's two aspects, and keeps single-aspect chips unchanged. The tag is not a selectable aspect and appears only as a chip; players without an applicable aspect still show no chip. See `specs/032-hero-aspect-exceptions/spec.md` (F032-FR-007, F032-FR-014; D-158).
