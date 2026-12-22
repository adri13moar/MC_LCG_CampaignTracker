<!-- spec-meta
{"campaignId":"101","document":"spec"}
-->

# Mojo Mania — Campaign Functional Specification

> **⚠️ BLOCKED** — The only citable source is `mojomania-insert.pdf`, an image-only
> PDF (no text layer), and there is no Spanish campaign sheet for this product.
> Campaign-specific content remains **PENDING** until OCR or manual transcription
> makes the source legible. The FR/BR content in this file is placeholder and must
> **not** be treated as binding EARS.

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the Mojo Mania campaign. The data model, UI mapping, and business
> rules go in `data_spec.md` (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Mojo Mania" campaign tracking experience. Campaign-specific details are pending extraction from the campaign sheet. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Mojo Mania campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- [PENDING: EARS requirements to be extracted from campaign sheet — .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/101-mojomania/rulebook_es.pdf` (the rulebook in the repository has a text layer, so this section is no longer blocked; the English insert is image-only). Victory instructions are applied in order only when the players win; a lost scenario may be replayed with no penalty. After each scenario the players record their results on the campaign sheet. Expert campaigns record each Superhero's remaining Health after every win (capped at printed Health) and exclude a defeated player from the victory instructions (that player rejoins at the next setup by accepting a facedown encounter card).

| Scenario | On success (Victory instructions) | Campaign sheet record |
|---|---|---|
| 1 — MaGog | If the Longshot ally is in play, note it. Mark the modular encounter set used. Each player may choose one Support or Upgrade they control costing 2 or less (3 or less if the champion has the ABUCHEOS face face-up) and write its name; it may start future scenarios in play in exchange for extra threat on the main scheme. No cards without a printed cost. Expert: record remaining Health. | Longshot in play; modular sets used; Support / Upgrade 1; remaining Health. |
| 2 — Espiral | If the Longshot ally is in play, note it. Mark each modular encounter set used. Each player may choose one Support or Upgrade costing 2 or less (3 or less if there are fewer than 10 threat per player on the main scheme); it may start the next scenario in play in exchange for extra threat. No cards without a printed cost. Expert: record remaining Health. | Longshot in play; modular sets used; Support / Upgrade 2; remaining Health. |
| 3 — Mojo | The players have won the campaign; no cards or records are granted. | Campaign `status` becomes `COMPLETED`. |

Consequences of recorded wins applied at later setups:

- Modular sets already marked cannot be chosen again in later scenarios.
- Each noted Support or Upgrade may be taken from any player's deck and put into play by its player, adding threat to the main scheme equal to the total cost of the cards played this way.
- Longshot is revealed if he was in play at the end of the previous scenario; otherwise his card is shuffled into the encounter deck.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- [To be derived from data spec rules and common campaign behavior.]

### Out of Scope

- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- [Campaign-specific test criteria to be defined.]

### Open Questions

- [PENDING] Campaign-specific details to be extracted from the campaign sheet.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Not implemented |
| Implemented by | — |
| Pending verification | — |
| Last reviewed | 2026-12-04 |
<!-- END GENERATED: implementation-status -->
