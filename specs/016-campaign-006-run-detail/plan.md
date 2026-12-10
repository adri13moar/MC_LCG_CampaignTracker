# Implementation Plan — Spec 016

## 1. Technical approach

- Additive optional 006 run fields; no schema or backup version change.
- `campaign-006` domain modules: catalogs, marauders, side schemes, morlocks/Hope, reversion and
  validation.
- Run-level section for the three Marauder dropdowns, reset, randomizer, Morlocks, Hope damage and
  the six side-scheme rows; scenario rows get the reversion actions.
- Scenario 1 success is hard-blocked until three unique Marauders and `savedMorlocks` 1–4 exist.
- Side schemes are a fixed six-row tuple read as defaults; locks are applied only by explicit
  reversion actions.
- Shared result policy strict default already matches 006 (Expert final `LOST`, no Normal defeat,
  no retry).
- Playability, creation, backup, registry and preview follow the established pattern.

## 2. File layout

- `src/features/campaign-006/domain/catalogs.ts` — scenarios, Marauders and side-scheme labels.
- `src/features/campaign-006/domain/run-fields.ts` — types and default readers.
- `src/features/campaign-006/domain/marauders.ts` — slots, reset and injectable randomizer.
- `src/features/campaign-006/domain/side-schemes.ts` — assignment, achievement, locks and reset.
- `src/features/campaign-006/domain/morlocks.ts` — saved Morlocks and Hope damage.
- `src/features/campaign-006/domain/reversion.ts` — reopen/reset with field resets and locks.
- `src/features/campaign-006/domain/validation.ts` — import validation.
- `src/features/campaign-006/ui/campaign-006-section.ts` and `.css`.
- Screen, registry, backup codec, playable set, seeds/preview and tests.

## 3. Sequencing (TDD)

1. Catalog, fields, validation and backup.
2. Marauders, side schemes, Morlocks/Hope and reversion.
3. Run-level section UI.
4. Detail integration and success block.
5. Playability, creation and import.
6. Preview, manual verification and docs.

## 4. Decisions applied

| ID | Effect |
|---|---|
| D-72 | Immediate persistence; scenario 1 success hard-blocked. |
| D-73 | Six side schemes read as defaults; fixed tuple. |
| D-74 | Explicit reversion actions with locks/resets. |
| D-75 | Injectable randomizer; reset on reversion. |
| D-49, D-51, D-53 | Playability and unchanged creation. |

## 5. Risks and mitigations

- Side-scheme locks and reset semantics are the most complex part; derive from the assigned
  scenario and test both revert directions.
- The scenario 1 block must not prevent opening or editing imported runs; it only disables the
  success action.
- The randomizer must be deterministic in tests and reset on both scenario 1 and 2 reverts.

## 6. Verification

`test:ci`, `build`, `lint`, `verify:docs` and a browser pass for the block, Marauders, randomizer,
side schemes, Hope, Expert defeat, 360/640/1024 and theme.
