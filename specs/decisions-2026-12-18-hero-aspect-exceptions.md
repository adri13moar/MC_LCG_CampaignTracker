# Developer Decisions — 2026-12-18 (Feature 032)

This log records the decisions that define feature 032, the two hero aspect exceptions
(Adam Warlock and Spiderwoman). They are incorporated into
`specs/032-hero-aspect-exceptions/spec.md` and amend the shared campaign contract and the
affected feature specifications.

| ID | Decision | Rationale |
|---|---|---|
| D-155 | Persist player aspects as `aspects: HeroAspect[]` instead of a single `aspect`. A hero aspect policy keyed by `heroeId` gives `ADWA` zero aspects, `SPWO` two distinct aspects and every other hero one aspect. IndexedDB schema version 4 migrates stored runs; backup schema version 2 stores `aspects` and converts v1 backups on import. Existing run IDs remain parseable; a first player without a single aspect uses the `MULTIASPECT` run-ID segment. | The developer chose the recommended future-proof model over an additive sentinel field, and accepted the IndexedDB and backup migrations. |
| D-156 | `Multiaspecto` is a display-only tag, not an aspect filter option or a statistics row. Spiderwoman runs match an aspect filter when either chosen aspect matches, and the statistics distribution counts both of her aspects. Adam Warlock contributes no aspect count. | The developer chose to keep multiaspect as a tag and accepted the established Spiderwoman aspect behaviour. |
| D-157 | Adam Warlock has no aspect selector in creation or run detail; Spiderwoman has two selectors in both places whose values must be distinct. Run detail continues to allow aspect edits between scenarios for all heroes. | The developer chose the exception behaviour for both heroes and confirmed editing stays available. |
| D-158 | Use English name `Multiaspect` and Spanish UI name `Multiaspecto`. Adam Warlock's chip is purple (`--aspect-multiaspect`, `#7B1FA2`); Spiderwoman's chip splits both aspect colours diagonally and shows both Spanish labels. | The developer requested both names and colour-coded aspect chips. |
| D-159 | Changing the selected hero during creation resets the player's aspect entries to match the new hero policy. A two-aspect selection is stored in aspect-catalog order. | The developer accepted the recommended creation-state assumption; canonical order keeps stored pairs deterministic. |
| D-160 | Legacy v1 data keeps the stored single aspect for ordinary heroes and Spiderwoman, while Adam Warlock's obsolete single aspect becomes an empty list. A migrated Spiderwoman run with one aspect remains readable as an incomplete legacy pair until the player chooses a second distinct aspect; new creation and aspect edits still require two distinct aspects. | Preserves user data during schema evolution without inventing a deck aspect. |
