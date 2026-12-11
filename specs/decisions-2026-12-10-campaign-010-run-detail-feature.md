# Developer Decisions — 2026-12-10 (Feature 018)

This log records the decisions that define feature 018, the campaign 010 run detail.

| ID | Decision | Rationale |
|---|---|---|
| D-84 | A scenario requires an assigned villain before it can be marked completed, matching the campaign data contract. Attempts and the scenario randomizer use the campaign pool (`not completed` and `not failed`) without a villain gate. | The 010 data contract explicitly requires a villain for completion only and defines the randomizer pool without a villain filter. Requiring one for attempts would override the campaign contract. |
| D-87 | `Sortear Villano` assigns a free villain to an unassigned scenario before its first attempt. The villain freezes when `attemptState` leaves `NONE`. This supersedes the 2026-12-10 bullet that made randomization retry-only. | The retry-only bullet conflicted with FR-12, the UI mapping and FR-4: a retry draw could not change a frozen villain. The developer confirmed the draw-before-attempt reading on 2026-12-11. |
| D-88 | Marking a scenario `FAILED` in Expert records `FAILED` and shows the localized progress message. No additional automatic `attemptState` advance is applied. | FR-10's `ATTEMPT_1` → `ATTEMPT_2` example cannot apply after the value is already `FAILED`; the developer confirmed the message-only behaviour on 2026-12-11. |
| D-89 | Campaign 010 keeps the shared terminal lifecycle: a completed, abandoned or lost run opens read-only and attempts are edited after `Reabrir`. The campaign data spec's "editable after the campaign ends" is read as "after reopening". | F004-FR-008 and F005 make terminal runs read-only except for lifecycle actions, and feature 018 FR-015 reuses those contracts. Campaign 003 needed an explicit override (D-63) for after-the-fact edits; 010 declares none. |

D-82 and D-83 are recorded in `specs/decisions-2026-12-10-campaign-010-run-detail.md` and are applied
by this feature.
