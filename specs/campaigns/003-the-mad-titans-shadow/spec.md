<!-- spec-meta
{"campaignId":"003","document":"spec"}
-->

# The Mad Titan's Shadow — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the boolean narrative checkbox mechanics of The Mad Titan's Shadow
> campaign. The data model, UI mapping, and business rules go in `data_spec.md`
> (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "The Mad Titan's Shadow" campaign tracking experience: how the system manages independent boolean checkboxes that track specific campaign log narrative states across 5 scenarios played in order: Ebony Maw, Tower Defense, Thanos, Hela, and Loki. Each scenario has checkboxes that record whether certain cards have been added to the campaign reserve or whether specific conditions were met. Scenario 5 (Loki) has no campaign log checkboxes. The data persisted to support this behaviour is defined in `data_spec.md`.

## Clarifications

### Session 2026-12-10

- Q: When a scenario is marked `SUCCESSFUL`, should the 003 narrative checkboxes stay editable for correcting mistakes, or become read-only until the scenario is reverted? → A: Declare an `[OVERRIDE, declared]` deviation — the boolean narrative fields stay editable while their scenario is `SUCCESSFUL`, and are reverted or preserved per FR-6/FR-7.
- Q: Should campaign 003 define a campaign-defeat rule (the run can become `LOST`), or explicitly remain a campaign where a failed final scenario is only ever retried? → A: No campaign-defeat rule — a failed scenario, including scenario 5, is retried in both difficulties; `LOST` is unreachable and documented as such.
- Q: How should the five scenario records be stored: only inside the shared scenario map, or also as the five separate typed scenario fields the 003 schema currently declares alongside it? → A: The `scenarios` map is the single persisted shape; `scenario1`…`scenario5` are typed views of the same entries, never a second copy.
- Q: How should the 003 theme apply its colours so the campaign look reaches shared components and does not leak into other campaigns? → A: Scope the tokens to `:root[data-campaign="003"]` and map the palette onto the shared semantic tokens (primary, surfaces, text, icon), keeping decorative gems/accents as extra tokens.
- Q: Should the eight narrative flags be stored as optional booleans where "missing" means not recorded yet, or as required booleans that always default to `false`? → A: Store them as optional booleans (`boolean | undefined`): a missing flag means "not recorded yet" and renders unchecked; the field is persisted only when the user toggles it. (The fields number nine: two in scenario 1, three in scenario 2, two in scenario 3, two in scenario 4.)

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to track narrative checkboxes so that campaign log states are preserved across scenarios.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new The Mad Titan's Shadow campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- FR-4: WHEN a scenario's status is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow the user to toggle each boolean narrative field belonging to that scenario (see `data_spec.md`, § "Field Specifications & User Interface (UI) Mapping").
- FR-5: WHEN a scenario's status is `PENDING` or `FAILED`, THEN THE SYSTEM SHALL lock (disable) all boolean narrative fields of that scenario. On `FAILED` the current values are preserved; on retry (`FAILED` → `CURRENT`) the fields unlock and keep their values.
- FR-6: WHEN a scenario's status changes back to `PENDING` (from `SUCCESSFUL` or `CURRENT`), THEN THE SYSTEM SHALL revert all boolean narrative fields of that scenario to `false`.
- FR-7: WHEN a scenario's status changes from `SUCCESSFUL` back to `CURRENT`, THEN THE SYSTEM SHALL unlock that scenario's boolean narrative fields for editing while preserving their current values.
- FR-8: THE SYSTEM SHALL treat all campaign log boolean narrative fields as independent — no toggle of one field SHALL affect another field.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/003-the-mad-titans-shadow/rulebook_en.pdf`, "Campaign Instructions" for Scenarios 1–5. Victory instructions are applied in order only when the players win; a lost scenario may be reset and retried with no penalty. Expert campaigns record each identity's remaining hit points after every win (capped at base hit points) and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Ebony Maw | If Secure the Landing Pad was defeated, add Cosmo to the campaign pool. If Attack on Knowhere 1B was completed, add Security Breach to the campaign pool. Expert: record remaining hit points. | `scenario1.hasCosmoBeenAdded`; `scenario1.hasSecurityBreachBeenAdded`. |
| 2 — Tower Defense | If Save the Shawarma Place was defeated, add Shawarma to the campaign pool. If Black Swan is NOT in the victory display, add her to the campaign pool. If Avengers Tower has the Damaged trait, record it in the campaign log. Expert: record remaining hit points. | `scenario2.hasShawarmaBeenAdded`; `scenario2.hasBlackSwanBeenAdded`; `scenario2.isAvengersTowerDamaged`. |
| 3 — Thanos | If Defensive Protocols is NOT in the victory display, add System Shock to the campaign pool (the app label uses its Spanish name, "Calambrazo"). If The Infinity Stones 1B was completed, record it. Expert: record remaining hit points. | `scenario3.hasZapBeenAdded`; `scenario3.isInfinityGauntlet1BCompleted`. |
| 4 — Hela | If Find the Norn Stones was defeated, add Norn Stone to the campaign pool. If Retrieve Odin's Armor is in the victory display, add Odin to the campaign pool. Expert: record remaining hit points. | `scenario4.hasNornStoneBeenAdded`; `scenario4.hasOdinBeenAdded`. |
| 5 — Loki | Loki is defeated and the players win the campaign; the conclusion is read outside the app. | Campaign `status` becomes `COMPLETED`. The rulebook's Expert rule that losing this scenario loses the campaign is a documented deviation: the app keeps the scenario retryable and never sets `LOST` (see Clarifications, 2026-12-10). |

Consequences of recorded wins applied at later setups:

- Avengers Tower recorded as Damaged: at Scenario 3 setup, deal 3 damage to each identity.
- The Infinity Stones 1B recorded as completed: at Scenarios 4 and 5 setup, each player discards the top half of their deck.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/003-the-mad-titans-shadow/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5: Scenario 2 (`Defender la Torre`), "Each player may place one acceleration token on one of the main schemes to heal their identity to its full hit point value."; Scenarios 3–5 (`Thanos`, `Hela`, `Loki`), "Each player may place one acceleration token on the main scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers`; developer decisions D-166, D-170 and D-173 apply.

- FR-9: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` button (feature 034) on each Expert player card. `NORMAL` runs SHALL render no Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (feature 034, D-166).
- FR-10: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` list (D-173).
- FR-11: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the campaign's Spanish explanation (see the Expert Healing Flow section in `data_spec.md`) without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (feature 034, D-166).
- FR-12: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers`, restore the player's `currentHp` to printed HP, persist the run in one write, and show the result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-173).
- FR-13: Each Expert heal SHALL restore the player's `currentHp` to the hero's printed HP in full, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port. The heal's cost is the tabletop acceleration token described in the dialog copy (one on one of the main schemes in scenario 2; one on the main scheme in scenarios 3–5) and is not otherwise persisted (D-170).
- FR-14: `scenarios[key].healedPlayers` SHALL be an optional additive field on every campaign 003 scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-170).

#### Step-1 Instructions (scenario success modal)

- FR-15: WHEN Scenario 1 is `CURRENT`, THEN the scenario success modal SHALL render, inside the campaign-log fieldset and after its legend, a helper paragraph (`data-role="scenario-instruction"`) with the exact text "Marca «Cosmo añadido a la reserva» si se derrotó el plan secundario «Asegurar la plataforma de aterrizaje». Marca «Violación de seguridad añadida a la reserva» si se completó la etapa 1B de «Ataque a Sapiencial».".
- FR-16: WHEN Scenario 2 is `CURRENT`, THEN the modal SHALL render the exact helper text "Marca «Shawarma añadido a la reserva» si se derrotó el plan secundario «Salvar el local de shawarmas»; «Cisne Negro añadido a la reserva», si «Cisne Negro» no está en la zona de victoria; y «Torre de los Vengadores dañada», si la Torre tiene el rasgo Dañado.".
- FR-17: WHEN Scenario 3 is `CURRENT`, THEN the modal SHALL render the exact helper text "Marca «Calambrazo añadido a la reserva» si «Protocolos de defensa» no está en la zona de victoria. Marca «Las Gemas del Infinito 1B completado» si se completó la etapa 1B de «Las Gemas del Infinito».".
- FR-18: WHEN Scenario 4 is `CURRENT`, THEN the modal SHALL render the exact helper text "Marca «Piedra de las nornas añadida a la reserva» si se derrotó el plan secundario «En busca de las piedras de las nornas». Marca «Odín añadido a la reserva» si «Recuperar la armadura de Odín» está en la zona de victoria.".
- FR-19: FOR Scenario 5 and any scenario without campaign-log flags, the modal SHALL render no step-1 instruction; the Expert ending-HP helper is the shared one from feature 029 (D-193). The Spanish card names used in FR-15–FR-18 come from `.sources/data/campaigns/003-the-mad-titans-shadow/rulebook_es.pdf` and the copy SHALL NOT introduce a rule beyond the "Scenario Rewards" table (D-194).

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- An empty campaign log: all boolean narrative fields remain `false`; the system SHALL show them unchecked and editable when their scenario is `CURRENT` or `SUCCESSFUL` (per FR-4/FR-5).
- Campaign reversion after `COMPLETED`: per the common `data_spec.md` reversion rules, the last scenario becomes `CURRENT` again. Scenario 5 (Loki) has no narrative fields, so only the shared status selector is affected there. Narrative fields of scenarios that are `SUCCESSFUL` remain editable and keep their current values (per FR-4 and the 003 editability override of the common read-only `SUCCESSFUL` rule). Unlocking a scenario does not unlock prior/later scenarios.
- Scenario status changed from `SUCCESSFUL` to `CURRENT`: narrative fields of that scenario remain editable and keep their values (per FR-7).
- Scenario status `FAILED` (retryable): narrative checkboxes are locked and their current values are preserved; on retry (`FAILED` → `CURRENT`) they unlock and keep those values (per FR-5). The scenario's `healedPlayers` record is likewise preserved on retry.
- Last-scenario reversal after `COMPLETED`: changing the last scenario's status directly does not auto-revert the campaign `status`; the user must manually set it back to `IN_PROGRESS` (which sets the last scenario to `CURRENT` per the common rule). Since scenario 5 has no narrative fields, this reversal has no checkbox fallout.
- No campaign-defeat rule: a `FAILED` scenario, including scenario 5, is retried via `FAILED` → `CURRENT` in both difficulties. The campaign `status` never becomes `LOST`.
- Expert healing (`Curar`, FR-9–FR-14): In Expert, each player may place one acceleration token on the main scheme (one of the main schemes in scenario 2) once per scenario setup to restore their hero's `currentHp` to printed HP; the use is recorded in that scenario's `healedPlayers`. Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Resetting a scenario to `PENDING` clears `healedPlayers`; reopening `SUCCESSFUL` to `CURRENT` preserves it. Healing never uses randomness and persists no other fields.
- Scenario 5 (Loki) Expert healing: Although scenario 5 has no narrative checkboxes, an eligible player in Expert can use `Curar` while scenario 5 is `CURRENT`; the use is recorded in `scenarios["scenario5"].healedPlayers`.
- Imported invalid `healedPlayers`: a 003 run whose `healedPlayers` is not an array of unique integer player numbers 1–4 fails campaign 003 import validation and is discarded; valid runs still import and local data is untouched.

### Out of Scope

- Visual styling and aesthetics (defined in `visual_spec.md`).
- Scenario 5 (Loki) has no campaign log narrative checkboxes; no narrative fields are modelled for it.
- Campaign defeat (`LOST`) and any campaign-level win/loss condition: this campaign defines none, so `LOST` is unreachable.
- Persisting or modelling the physical tabletop acceleration token cost; only per-player usage in `healedPlayers` and player `currentHp` are tracked (D-170).

## 5. Closure

### Completion Criteria

- All FRs (FR-1 to FR-19) have passing unit tests.
- The 4 scenarios with narrative checkboxes (`scenario1`–`scenario4`) render their checkboxes gated by scenario status per FR-4/FR-5.
- Scenario 5 (Loki) renders with no narrative checkboxes.
- Empty-log edge case and reversion edge cases verified (see Edge Cases).
- A failed scenario, including scenario 5, is retryable in both difficulties and no `LOST` transition occurs.
- `scenario1`…`scenario5` and `scenarios["scenario1"]`…`scenarios["scenario5"]` resolve to the same entries, and a run round-trips through export/import with a single stored copy per scenario.
- A run whose narrative flags were never toggled keeps them absent on disk and renders them unchecked; toggling stores an explicit boolean and reading never writes defaults back.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, once-per-player-per-scenario limit, tabletop acceleration-token cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and mapped Spanish copy verified (feature 034, D-166, D-170, D-173).

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`014-campaign-003-run-detail`) |
| Implemented by | `014-campaign-003-run-detail` |
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
