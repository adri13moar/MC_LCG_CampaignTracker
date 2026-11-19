## QA Review — Spec 003: Visual for the campaign selection and run selection screens

### 1. Ambiguities

1. [MAJOR] RV-2 — "THE SYSTEM SHALL load the visual tokens of `specs/campaigns/{id}/visual_spec.md`" does not define the technical mechanism: are CSS files imported? Are CSS variables read at runtime? Is a dynamic theme generated? The way of "loading" visual tokens is ambiguous and affects the architecture.

2. [MAJOR] RV-8 — "THE SYSTEM SHALL display a themed campaign header with the cover (or placeholder), the campaign name and the complete visual identity of that campaign according to its `visual_spec.md`" is vague about what constitutes the "complete visual identity". Does it include all the color, typography and surface tokens? Or only the visual elements explicitly listed (gradient, display font, bottom border, visual signature)?

3. [MINOR] RV-11 — "THE SYSTEM SHALL display on each card the list of the players' heroes, each one accompanied by an aspect chip with its official color" does not define the chip format: is it a badge, a color dot, colored text? It also does not define what happens when a player does not have an aspect assigned yet.

4. [MINOR] RV-14 — "WHEN a player clicks a run's card, THE SYSTEM SHALL navigate directly to the game flow (continue)" is ambiguous: is the whole card clickable? Only the "Continuar" button? If the card has duplicate and delete buttons (RV-15), clicking those buttons should not navigate to the game.

5. [MINOR] Section "Non-functional requirements" — "The text shall maintain sufficient contrast over the surfaces of the active theme (text/surface contrast according to the tokens of each theme)" does not define a minimum contrast ratio (WCAG 2.1 AA requires 4.5:1 for normal text). "Sufficient" is subjective.

### 2. Requirement contradictions

1. [MAJOR] RV-14 says that clicking the card navigates "directly to the game flow (continue), without going through an intermediate detail screen", but RV-15 defines that the cards have duplicate and delete buttons. If the whole card is clickable to navigate to the game, the duplicate/delete buttons would be inside a larger clickable area, creating an interaction conflict. How this conflict is resolved is not defined (stop propagation? separate click areas?).

2. [MINOR] RV-9 says that the runs are displayed as "cards stacked in a single column (vertical list)", but Spec 002 RF-6 and RF-7 define sorting functionality (field dropdown and direction button). Spec 003 does not mention how the sorting is visually represented nor the sort controls in the UI.

3. [MINOR] RV-10 lists the card fields as "start date, number of players, difficulty and status", but Spec 002 RF-2 lists "start date, player count, hero names, aspects, and difficulty". There is a discrepancy about which fields are visible: Spec 003 does not mention hero names and aspects as primary card fields (only in RV-11 as chips), whereas Spec 002 lists them as direct fields.

### 3. Uncovered edge cases

1. [MAJOR] The visual behavior is not defined when a campaign has a `visual_spec.md` with tokens that clash with the global aspect tokens (RV-1 says that the aspect tokens are global and are not overwritten, but does not define what happens if a `visual_spec.md` tries to overwrite them).

2. [MAJOR] The visual fallback for the campaign visual signature/watermark (RV-8 mentions it as part of the visual identity) is not defined when the campaign has no `visual_spec.md`. RV-3 says that neutral tokens are applied, but does not clarify whether the watermark is omitted or displayed with a default value.

3. [MINOR] The loading/spinner behavior for the loading of campaigns or runs is not defined. RV-7 and RV-13 define error states, but not loading states.

4. [MINOR] It is not defined how the UI behaves when there are many runs (infinite scroll vs pagination vs simple scroll).

5. [MINOR] The `prefers-reduced-motion` behavior is not defined beyond "limiting animations to essential transitions" (RV-17). Which are the "essential transitions"? Are all entrance animations disabled?

### 4. Conflicts with constitution

1. [MAJOR] Constitution rule 1 ("Use only React, TypeScript, Vite, and Tailwind. No new dependency without justification.") — RV-2 defines that visual tokens are loaded from `visual_spec.md` per campaign. If this requires a dynamic theming system (CSS-in-JS, runtime theme injection), a new dependency could be justified. The spec does not define the implementation strategy, leaving open the possibility of requiring unjustified dependencies.

2. [MINOR] Constitution rule 5 ("Offline-first persistence.") — The spec defines error states for data loading (RV-7, RV-13), but does not mention how the visual-spec data is loaded nor where the campaigns come from. If the campaign data is static (bundled), the loading error states are unlikely. If it is dynamic (IndexedDB), it should reference the persistence layer.

3. [MINOR] Constitution rule 6 ("User-facing Spanish.") — The spec is written in English and the mentioned UI texts are in Spanish ("Aún no hay partidas", "Nueva partida"), which is correct. However, RV-6 mixes Spanish with English: "IF no hay campañas disponibles, THEN EL SISTEMA mostrará..." (EARS structure in English with content in Spanish). It is not a functional conflict, but inconsistent with the convention of the spec.
