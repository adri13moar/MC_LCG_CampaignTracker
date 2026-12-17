# Developer Decisions — 2026-12-17 (Feature 030)

This log records the decisions that define feature 030, moving Expert ending HP entry from the
hero panel into the scenario success modal and keeping the hero-panel HP read-only. They are
incorporated into `specs/030-expert-ending-hp-modal/spec.md` and amend the shared campaign
contract and affected run-detail feature specifications.

| ID | Decision | Rationale |
|---|---|---|
| D-150 | For Expert runs of campaigns 001–008, the hero panel's `HP actual` becomes read-only text showing the carried HP next to the read-only printed HP; no editable HP input remains in the player panel. | The developer asked for the hero-status HP to be non-editable. HP belongs to the scenario result flow, not to free inline editing. |
| D-151 | The shared scenario success modal renders a `HP al final` fieldset in Expert runs of campaigns 001–008 with one numeric input per player. Inputs are prefilled from the scenario's preserved `endingHp` when a successful scenario was reverted to `CURRENT`, otherwise from the carried `currentHp` (printed HP fallback). Confirming validates integers (showing `Los puntos de vida no son válidos.` inside the modal for empty/non-integer input), clamps values to 0..printed HP, writes the ending HP and scenario result in one persistence operation, and initializes the next scenario's carried HP. | The developer asked the success modal to ask about HP. Prefilling from carried/preserved values keeps existing Expert carry-over and reversion prefill behavior while making the modal the single recording point. |
| D-152 | Scenario cards keep the compact `HP al final: J1 10, J2 9` text, rendering one entry per player in ascending player-number order for Expert `SUCCESSFUL` scenarios with stored `endingHp`; it is omitted for Normal runs and non-successful scenarios. | The developer asked for the scenario card to show each player's ending HP in Expert. The existing compact format is already established in tests and summaries. |
| D-153 | Campaign 010 keeps its existing editable Expert HP input, its own scenario grid and `scenario-completed` checkbox, with no success modal and no ending HP capture. The difference is declared through an explicit run-detail extension capability rather than branching on the campaign identifier in shared code. | The developer chose to leave campaign 010 unchanged. Its non-linear model does not use `endingHp`, and SOLID rules forbid shared code branching on campaign ids. |
| D-154 | No persisted shapes, IndexedDB schema version or backup format change. Existing reversion, retry, campaign 001 obligation HP restoration and campaign post-success flows keep their semantics; the obligation restoration now influences the modal prefill because the modal reads carried HP. | Keeping stored `currentHp`/`endingHp` and the existing domain capture path avoids data migration and preserves legacy runs. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
feature implementation and documentation amendments.
