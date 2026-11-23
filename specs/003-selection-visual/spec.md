# Spec 003 — Visual for the campaign selection and run selection screens

> Spec of **visual appearance** (WHAT is seen and WHY it is seen that way), independent of the
> functionality. The functionality of the campaign selection screen is defined
> in `specs/001-campaign-selection/spec.md`; that of the run selection screen in
> `specs/002-campaign-run-selection/spec.md`. The data modeling is in
> `specs/campaigns/data_spec.md`. This spec defines the **visual** of both
> screens: layout, tokens, components, responsive and states, relying on
> `specs/campaigns/visual_spec.md` and on the `specs/campaigns/*/visual_spec.md`.

## 1. Context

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

- H1: As a player I want to see all the campaigns represented by their cover and
  name to recognize and identify at a glance which one I want to play.
- H2: As a player I want to know, without text, that each campaign has its own
  visual identity to distinguish it when entering its runs.
- H3: As a player I want a list of the runs of the chosen campaign, readable
  on mobile, to recognize each run by its key data and continue it.
- H4: As a player I want to see at a glance the heroes and their aspects to
  quickly identify a specific run.
- H5: As a player I want a clear invitation to create the first run when the
  campaign does not have any yet.

## 3. Requirements

### General appearance

- RV-1: THE SYSTEM SHALL apply the visual base of `specs/campaigns/visual_spec.md` to the
  campaign selection screen (background, surfaces, text and neutral components).
- RV-2: WHILE the run selection screen shows a campaign, THE SYSTEM SHALL load
  the visual tokens of `specs/campaigns/{id}/visual_spec.md` for
  that campaign (background gradient, primary color, surfaces, display font,
  bottom border and visual signature as watermark).
- RV-3: WHEN `visual_spec.md` does not exist for a campaign, THEN THE SYSTEM
  SHALL apply the neutral base tokens of `specs/campaigns/visual_spec.md` to its run selection.

### Global aspect tokens (neutral, shared by all campaigns)

The aspect colors are official to the game (FFG) and are applied as global
tokens, not per campaign:

| Aspect | Color | Hex | Token CSS |
|---|---|---|---|
| Liderazgo | Blue | `#1565C0` | `--aspect-leadership` |
| Agresión | Red | `#C62828` | `--aspect-aggression` |
| Protección | Green | `#2E7D32` | `--aspect-protection` |
| Justicia | Yellow | `#F9A825` | `--aspect-justice` |
| Pool | Pink | `#E91E8C` | `--aspect-pool` |

These tokens are defined in the shared theme stylesheet owned by this feature
(`src/features/shared-theme/styles/tokens.css`) and are not overwritten by any
per-campaign `visual_spec.md` or campaign CSS override.

### Cover image assets

- RV-8a: THE SYSTEM SHALL look for the cover of each campaign in
  `public/campaigns/{id}/cover.webp`. If it does not exist, the placeholder is used
  (gradient with the primary color of the campaign + campaign name as text).
- The box cover assets are provided as image files in
  `public/campaigns/{id}/cover.webp` (recommended format: WebP; fallback: PNG/JPG).

### Campaign selection

- RV-4: THE SYSTEM SHALL display the campaigns in a responsive grid (`grid`) in which
  each card uses the box cover of the product as the main image at the top,
  followed by the campaign name and a short description below.
- RV-5: IF there is no cover image available for a campaign, THEN THE
  SYSTEM SHALL display a placeholder in its place without breaking the
  grid alignment.
- RV-6: IF there are no campaigns available, THEN THE SYSTEM SHALL display a
  message indicating that there are no campaigns (empty state).
- RV-7: IF the loading of campaigns fails, THEN THE SYSTEM SHALL display an error
  state with a retry option, instead of an empty grid.

### Run selection (themed per campaign)

- RV-8: THE SYSTEM SHALL display a themed campaign header with the cover
  (or placeholder), the campaign name and the complete visual identity of that
  campaign according to its `visual_spec.md` (background gradient, display font,
  bottom border with accent color, visual signature as watermark).
- RV-9: THE SYSTEM SHALL present the runs as cards stacked in a single
  column (vertical list), prioritizing mobile readability.
- RV-10: Each run card shall display the key data — start date, number
  of players, difficulty and status — next to a main "Entrar" button.
- RV-11: THE SYSTEM SHALL display on each card the list of the players' heroes,
  each one accompanied by an aspect chip with its official color:
  "Liderazgo" blue (`#1565C0`), "Agresión" red (`#C62828`), "Protección" green
  (`#2E7D32`), "Justicia" yellow (`#F9A825`), "Pool" pink (`#E91E8C`).
  The chip is a colored pill bearing the Spanish aspect name; players without an
  assigned aspect show no chip (D-12).
- RV-12: WHEN there are no runs for the campaign, THEN THE SYSTEM SHALL display
  an invitation message ("Aún no hay partidas") next to a prominent "Nueva partida"
  button as the main action.
- RV-13: IF the loading of runs fails, THEN THE SYSTEM SHALL display an error
  state with a retry option.
- RV-18: THE SYSTEM SHALL present the sort field dropdown and direction toggle
  defined in Spec 002 RF-6/RF-7 in a toolbar above the run list, using the
  `select` and `btn` components of the active theme (D-15).

### Interaction and states

- RV-14: WHEN a player presses the `Entrar` button on a run card, THE SYSTEM
  SHALL navigate directly to the game flow (enter, without changing any run
  status), without going through an intermediate detail screen. The card body and
  the duplicate/delete buttons SHALL NOT trigger navigation (D-13).
- RV-15: THE SYSTEM SHALL visually distinguish the duplicate and delete buttons
  (secondary / danger) from the main "Entrar" button, using the components
  `btn` of the active theme.
- RV-16: WHEN deleting a run is requested, THE SYSTEM SHALL show the confirmation
  modal with the style of the active theme, warning that the action cannot be
  undone unless a backup exists.
- RV-17: THE SYSTEM SHALL respect `prefers-reduced-motion` by disabling entrance
  and transition animations; instant focus and state changes remain (D-18).

## 4. Rules and limits

### Non-functional requirements

- Both screens shall be responsive and optimized for mobile (breakpoints of
  `specs/campaigns/visual_spec.md`: 1 column at <640px, 2 at 640-1023px, 4 at ≥1024px for the
  campaign grid; run list in a single column).
- Touch targets shall measure at least 44×44px.
- The visible text of the interface shall be in European Spanish.
- The text shall meet WCAG 2.1 AA contrast over the surfaces of the active theme:
  4.5:1 for normal text and 3:1 for large text (D-14).
- While campaigns or runs are loading, both screens shall show skeleton
  placeholders in place of the cards (D-03).
- Many runs shall be presented with simple vertical scroll, without pagination
  or infinite loading (D-17).
- All actions shall be accessible by keyboard, with a visible focus ring defined
  in this feature's shared theme (`src/features/shared-theme/styles/tokens.css`),
  applied through `:focus-visible` on interactive controls.

### Edge cases

- Campaign without a box cover (placeholder).
- Campaign without `visual_spec.md` (neutral tokens and no watermark; D-16).
- Loading of campaigns or runs (skeleton placeholders; retry error state on failure).
- Campaign without runs (invitation empty state).
- Error loading campaigns or runs (error state with retry).
- Newly created run without heroes/aspects assigned yet (the card shows the
  key data and leaves the heroes area empty/placeholder).
- Deletion of a run (confirmation with warning).

### Out of scope

- The detail/game screen of a run (it opens when pressing "Entrar" and is
  specified in another spec).
- The creation flow of a new run (specified in another spec).
- The editing of the data of an existing run.
- The editing, creation or deletion of campaigns.
- The content of the per-campaign `visual_spec.md` (they already exist).
- The functional specification of these screens (Specs 001 and 002).

## 5. Closure

### Completion criteria

- Manual visual verification of both screens at the breakpoints of
  `specs/campaigns/visual_spec.md` (mobile, tablet, desktop).
- The run selection loads and uses the tokens of at least one `visual_spec.md`
  of a campaign and the neutral fallback for another one.
- Components (cards, aspect chips, buttons, confirmation modal, empty
  states) consistent with `specs/campaigns/visual_spec.md`.
- Cover fallback, empty state for campaigns and for runs, and error states
  manually verified.
- Touch targets (≥44px), visible focus and `prefers-reduced-motion` verified.

### Open questions

- None. The three initial doubts have been resolved:
  1. Cover assets: `public/campaigns/{id}/cover.webp` convention, with
     placeholder as fallback.
  2. Aspect mapping: 5 official aspects (FFG) with confirmed hex; neutral
     global tokens.
  3. Run selection header theming: the complete `visual_spec.md` of the campaign
     is applied (gradient, display font, bottom border, visual
     signature).
