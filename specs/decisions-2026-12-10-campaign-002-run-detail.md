# Developer Decisions — 2026-12-10 (Feature 013)

This log records the decisions that define feature 013, the campaign 002 run detail and
campaign rules. They are incorporated into `specs/013-campaign-002-run-detail/spec.md` and
apply the campaign 002 contract of `specs/campaigns/002-galaxys-most-wanted/` and the shared
detail patterns of features 005, 010 and 011.

| ID | Decision | Rationale |
|---|---|---|
| D-54 | Campaign 002 ships as one feature covering the run detail, its campaign rules and its playable creation. | The units, Headhunter, artifact, Power Gem and defeat rules mount directly on the detail, and creation must open a complete screen (D-49, D-51). Splitting the feature would leave an unreachable or incomplete run state. |
| D-55 | Only `scenario5` offers a defeat action. An Expert defeat sets the run to `LOST`; a Normal defeat leaves a retryable `FAILED` scenario and keeps the run `IN_PROGRESS`. | Campaign 002 defines a defeat rule only for the Expert final scenario (`002 FR-19a`), and the established 001/004 screens follow the same shape. The Normal failure uses the common retry rule. |
| D-56 | Scenario reversion is implemented in this feature because the units, Headhunter, evasion and Power Gem rules depend on it. The feature reuses the campaign 001 two-action pattern: `Reabrir escenario` for the last `SUCCESSFUL` scenario (data preserved) and `Revertir a pendiente` for any `SUCCESSFUL` scenario (destructive reset with confirmation, because it can drive available units negative). | `002 FR-7` and `002 FR-22` distinguish `SUCCESSFUL → PENDING` (reset) from `SUCCESSFUL → CURRENT` (preserve), so both paths must exist. The confirmation protects spent units; the last-successful guard preserves the one-`CURRENT` invariant. |
| D-57 | Campaign 002 is added to the playable set in this feature, and its creation defaults are initialized by the domain without changing the creation form. | Feature 012 gates creation on a working detail (D-49) and deliberately keeps campaign fields out of the form (D-51). Expanding the set and initializing defaults is the smallest change that makes 002 reachable. |
| D-58 | Market card costs and artifact eligibility come from the transcribed `marketCardsData.json` and `galacticArtifactsData.json`; the feature applies the existing campaign 002 theme tokens without a visual redesign. | The transcribed datasets are the developer-confirmed source of truth (2026-09-20), and the campaign 002 visual specification already exists. Duplicating values or restyling the campaign would add drift and out-of-scope work. |
| D-59 | Creating a 002 run writes only the common fields and the scenario statuses. Campaign 002 defaults are exposed by the domain readers, so a created run behaves exactly like an imported or older run that omits those fields. | This reuses the campaign 004 pattern, keeps one default definition instead of duplicating values into persistence, and honours the existing rule that missing campaign fields are read as defaults without migration (`F013-FR-070`). |
| D-60 | A `hasPowerGemControl` value that names a hero absent from the current players is normalized to `null` when the run is read. The normalized value is persisted with the next campaign 002 mutation rather than on load. | Opening a terminal or read-only run must not trigger a write, and a load-time save could fail on quota or offline and surface a misleading error just for opening a screen. The visible result is identical because the control already shows no selection. |

## Clarification items resolved during specification

| Item | Resolution |
|---|---|
| Reversion versus the units guard | The automatic `SUCCESSFUL → PENDING` cascade is exempt from the manual reduction guard. Negative available units stay visible and block further purchases until the player removes market cards (`F013-FR-033`). |
| Power Gem state after `FAILED` | The dropdown stays disabled and preserves the stored hero name. Retrying `FAILED → CURRENT` re-enables it with the preserved value (`F013-FR-052`). |
