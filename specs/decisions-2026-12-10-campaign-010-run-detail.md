# Developer Decisions — 2026-12-10 (Feature 018, campaign 010)

This log records the structural decisions approved for the future feature 018, the campaign 010
(Fear No Evil) run detail. They complement the 2026-12-10 campaign resolutions already recorded in
`specs/campaigns/010-fear-no-evil/spec.md` and `data_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-82 | The campaign 010 creation form adds one campaign-specific control, `Modo de selección de villanos`, with the values `ORDER` and `RANDOM`. The value is stored on the run and is immutable after creation. Other campaigns keep the campaign-agnostic form unchanged. | FR-1 requires the choice at creation and FR-13 makes it immutable. A single declared field is the smallest change that preserves the generic form for every other campaign. |
| D-83 | Campaign 010 gets a dedicated non-linear detail screen, reusing the shared header, summary, player/HP/aspect, notes, repository, retry and tab-sync patterns. The shared sequential `CURRENT`/`SUCCESSFUL` model is not used for its scenario progression. | 010 scenarios are attempted in any order and can be simultaneously in progress; forcing the one-`CURRENT` invariant would break the shared detail screen and misrepresent the campaign. |

## Implementation notes for the next session

- Authoritative progress: `scenarios[]` with `isCompleted` and `attemptState`
  (`NONE`/`ATTEMPT_1`/`ATTEMPT_2`/`FAILED`); inherited `status`/`endingHp` stay unused.
- The dedicated screen must expose: villain assignment (order/random/manual), the scenario
  randomizer, attempt editing, the Kingpin lock/defeat and re-lock, the Mary checkboxes, removed
  cards, and the Expert failure message/advance.
- Creation initializes all five scenarios with `NONE`/`null`/`false` and stores the mode. No
  campaign-specific initialization exists today; feature 018 must add it.
- Completion is derived: all five scenarios completed or failed and `kingpin.isDefeated`; the
  approved re-lock rule applies on retry as well as on `isCompleted` revert.
- Removed cards: trimmed, non-empty, unique by `(type, name)`, at most 100 characters.
- The progress message uses the Spanish scenario name.
- Campaign 010 is the last active campaign without implementation after 008.

## Suggested feature shape

Feature 018 (`018-campaign-010-run-detail`): domain (scenario attempts, villains, randomizer,
Kingpin, Mary, removed cards), creation mode field and initializer, dedicated detail screen, backup
validation, playable set, preview demos, and the usual gates. Build it fresh rather than as an
increment of the shared screen.
