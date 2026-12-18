# Spec 031 — Player Aspect Source Catalog

**Feature Branch**: `031-aspect-source-catalog`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "I want to prepare `.sources/data/player/aspects.json` with aspects. It must include the Spanish and English name for Liderazgo, Justicia, Protección, Agresividad and Masacrismo (Leadership, Justice, Protection, Aggression and 'Pool). The UI must read the values from the JSON."

This feature's requirements use the `F031-FR-xxx` namespace. It makes
`.sources/data/player/aspects.json` the single source for the five hero aspect names and their
display order, derives every player-facing aspect label and selector order from it, and amends
the aspect label references in the shared campaign contract (`specs/campaigns/data_spec.md`) and
in the run, filter, statistics and visual specs that name the labels. Persisted aspect identifiers
(`LEADERSHIP`, `JUSTICE`, `PROTECTION`, `AGGRESSION`, `POOL`) and campaign-specific role aspect
values stay unchanged.

## 1. Context and objective

Hero aspect names are currently hardcoded in several modules:
`src/features/run-lifecycle/domain/run-labels.ts`,
`src/features/campaign-run-detail/ui/run-detail-screen.ts`,
`src/features/campaign-005/domain/roles.ts`,
`src/features/shared-theme/theme/campaign-theme.ts`, and the option-order lists in
`src/features/campaign-run-creation/ui/run-creation-screen.ts`,
`src/features/campaign-run-detail/ui/run-detail-screen.ts`,
`src/features/run-lifecycle/ui/run-filter-panel.ts` and the validation modules. The existing
labels are `Agresión` and `Pool`; the catalog needs the developer-specified names `Agresividad`
and `Masacrismo`, and a single editable input instead of repeated literals.

The objective is:

- `.sources/data/player/aspects.json` holds the five aspects with a stable identifier, an English
  name and a Spanish name. Its array order defines the player-facing display order:
  `LEADERSHIP`, `JUSTICE`, `PROTECTION`, `AGGRESSION`, `POOL`.
- The application reads those names and that order from the JSON at runtime through a typed
  aspect catalog module. Every UI selector, chip, filter, statistics row, theme label and
  campaign 005 role-aspect label resolves its Spanish text from the catalog.
- `scripts/check-source-data.mjs` validates the source file, and automated tests prove the
  catalog mirrors the JSON exactly.

## 2. Needs

### Users / actors

- Campaign Tracker player who selects and filters aspects and reads aspect chips, statistics and
  campaign 005 role summaries; the labels must be the approved European Spanish names.
- Campaign Tracker developer who edits aspect names in one JSON file instead of several source
  modules.

### User stories

- **US1 (P1)**: As a player, I want aspect selectors, chips, filters, statistics and role
  summaries to show `Liderazgo`, `Justicia`, `Protección`, `Agresividad` and `Masacrismo`, so
  that the aspect names match the approved Spanish catalogue.
- **US2 (P1)**: As a developer, I want the names and order to come from
  `.sources/data/player/aspects.json`, so that a label change does not require editing several
  modules.
- **US3 (P2)**: As a developer, I want the English name for each aspect available from the same
  catalogue, so that future English-facing surfaces can reuse it without a second list.

## 3. User scenarios and testing

### User Story 1 — Spanish aspect labels from the source JSON (Priority: P1)

**Independent Test**: Load the aspect catalogue and assert that its entries match
`.sources/data/player/aspects.json` ids, names and order, and that the label and option lists
shown by the screens use those values.

**Acceptance scenarios**:

1. **Given** the repository source file `.sources/data/player/aspects.json`, **When** the aspect
   catalogue is loaded, **Then** it exposes exactly the five entries in file order:
   `LEADERSHIP`/`Leadership`/`Liderazgo`, `JUSTICE`/`Justice`/`Justicia`,
   `PROTECTION`/`Protection`/`Protección`, `AGGRESSION`/`Aggression`/`Agresividad` and
   `POOL`/`'Pool`/`Masacrismo`.
2. **Given** a run creation or run detail aspect selector, **When** it renders, **Then** its
   options are the five catalog entries in source order with the Spanish names `Liderazgo`,
   `Justicia`, `Protección`, `Agresividad` and `Masacrismo` and the persisted values
   `LEADERSHIP`, `JUSTICE`, `PROTECTION`, `AGGRESSION` and `POOL`.
3. **Given** a run card, run selection chip, `Mis partidas` filter group, statistics aspect row
   or campaign 005 role summary, **When** it displays an aspect, **Then** it uses the Spanish
   name from the catalog (`Agresividad` for `AGGRESSION` and `Masacrismo` for `POOL`).
4. **Given** a source file with an unknown aspect identifier, a missing name or a duplicated
   identifier, **When** `npm run lint:data` runs, **Then** validation fails with a non-zero exit
   code and names the offending entry.
5. **Given** an existing run whose persisted player aspect is `AGGRESSION` or `POOL`, **When** it
   is loaded, **Then** its persisted value is unchanged and only its displayed label changes.

### User Story 2 — English name in the same catalogue (Priority: P2)

**Independent Test**: Assert that the catalogue exposes the English name for every aspect and
that the campaign 005 role aspect labels resolve through it.

**Acceptance scenarios**:

1. **Given** the aspect catalogue, **When** English names are requested, **Then** it returns
   `Leadership`, `Justice`, `Protection`, `Aggression` and `'Pool` keyed by their identifiers.
2. **Given** a campaign 005 role whose stored aspect values are English names such as
   `Aggression` and `Protection`, **When** the role summary renders, **Then** it shows
   `Agresividad + Protección` using the catalog mapping.

## 4. Functional requirements

- **F031-FR-001**: `.sources/data/player/aspects.json` MUST be a non-empty array whose entries
  each contain non-empty string fields `aspectId`, `aspectEnglishName` and `aspectSpanishName`.
- **F031-FR-002**: The source file MUST contain exactly the five unique identifiers
  `LEADERSHIP`, `JUSTICE`, `PROTECTION`, `AGGRESSION` and `POOL` in that order, with the English
  names `Leadership`, `Justice`, `Protection`, `Aggression`, `'Pool` and the Spanish names
  `Liderazgo`, `Justicia`, `Protección`, `Agresividad`, `Masacrismo`.
- **F031-FR-003**: THE SYSTEM SHALL read the aspect identifiers, names and order from
  `.sources/data/player/aspects.json` through a single typed catalogue module in the run
  lifecycle domain and SHALL NOT redeclare aspect labels or option-order lists in UI, theme or
  campaign modules.
- **F031-FR-004**: THE SYSTEM SHALL expose the Spanish label per aspect identifier for player-facing
  UI and the English label per aspect identifier from the same catalogue.
- **F031-FR-005**: THE SYSTEM SHALL populate every aspect selector, filter group option list and
  statistics label from the catalogue in source-file order, while persisting the existing aspect
  identifiers unchanged.
- **F031-FR-006**: THE SYSTEM SHALL resolve campaign 005 stored role aspect English names through
  the catalogue when rendering Spanish role summaries.
- **F031-FR-007**: `npm run lint:data` SHALL validate the source file shape, unique identifiers
  and exact expected identifier set, and SHALL fail when the file is missing, malformed, missing
  names or contains duplicated or unexpected identifiers.
- **F031-FR-008**: THE SYSTEM SHALL NOT add a runtime dependency or change the persisted run,
  backup or import/export format.

## 5. Key entities

- **Aspect source entry**: `{ aspectId, aspectEnglishName, aspectSpanishName }` in
  `.sources/data/player/aspects.json`; `aspectId` is the existing persisted `HeroAspect`
  identifier.
- **Aspect catalog entry**: `{ id: HeroAspect, englishName: string, spanishName: string }`
  exposed by the run lifecycle domain; derived from the source file without copying literals.
- **Aspect label maps**: `Record<HeroAspect, string>` for Spanish and English names, exposed
  with the catalog; the Spanish map replaces the existing `ASPECT_LABELS` source of truth.
- **Aspect order**: the source-file array order, used to build option lists and label-ordered
  displays.

## 6. Success criteria

- `src/features/run-lifecycle/domain/aspect-catalog.test.ts` proves the catalog mirrors the
  source JSON exactly (ids, English names, Spanish names and order) and that all five labels
  match the approved values.
- Existing UI tests assert the updated labels `Agresividad` and `Masacrismo` and the source order.
- `npm run build`, `npm run lint`, `npm run test:ci`, `npm run lint:lang` and
  `npm run verify:docs` pass.
- Changing a name or order in `.sources/data/player/aspects.json` requires no other production
  code edit to update the UI labels.

## 7. Assumptions

- The English name `Aggression` is used (correcting the typo `Agression` in the request); the
  `'Pool` name keeps the apostrophe as provided.
- The source array order supplied by the developer (`Liderazgo`, `Justicia`, `Protección`,
  `Agresividad`, `Masacrismo`) becomes the option order in selectors and filters.
- The UI continues to display Spanish labels; English names are exposed by the catalogue for
  reuse but are not shown in the current screens.
- Persisted aspect identifiers and campaign 005 stored role aspect English values are not
  migrated.

## 8. Dependencies

- `.sources/data/player/aspects.json` source data file.
- `src/features/run-lifecycle/domain/run-labels.ts` and existing consumers of `ASPECT_LABELS`.
- `scripts/check-source-data.mjs` (`npm run lint:data`).
- `tsconfig.app.json` JSON module resolution for the static import.
- Shared campaign contract `specs/campaigns/data_spec.md`.

## 9. Out of scope

- Changing persisted `HeroAspect` identifiers, run identifiers or campaign 005 stored role
  aspect values.
- Translating the interface into English or adding a language selector.
- Editing card names, campaign data or any other source JSON file.
- Changing aspect colours or visual tokens.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| Developer decision 2026-12-18 | Fix the source fields and label values: `Agresividad` for `AGGRESSION`, `Masacrismo` for `POOL`, the English names from the request with `Aggression` corrected, and the UI reads aspect values from the JSON. |

### Feature 032 amendment (2026-12-18)

The multiaspect tag is not added to `.sources/data/player/aspects.json`, the five-aspect selectable catalog or its order: its English name `Multiaspect` and Spanish name `Multiaspecto` live in the hero aspect policy and purple `--aspect-multiaspect` visual defined by feature 032. Aspect selectors and filters still use only the five catalog entries. See `specs/032-hero-aspect-exceptions/spec.md` (F032-FR-001, F032-FR-002, F032-FR-014; D-158).
