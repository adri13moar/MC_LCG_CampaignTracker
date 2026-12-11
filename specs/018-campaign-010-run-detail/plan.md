# Implementation Plan — Spec 018

## 1. Technical approach

- Optional 010 fields; no schema/backup change.
- Dedicated non-linear path inside the shared detail shell: header, summary, player HP/aspects,
  notes and tab sync remain; the sequential scenario list and result controls are not rendered.
- `campaign-010` domain: catalog, fields, villain assignment/randomizer, attempts, Kingpin, Mary,
  removed cards, creation and validation.
- The creation form gains a 010-only `villainMode` control stored on the run (D-82).
- A villain is required before completing a scenario (D-84); attempts and the randomizer use the
  campaign pool.
- Playability, backup, registry, preview and gates follow the established pattern.

## 2. File layout

- `src/features/campaign-010/domain/catalogs.ts` — five scenarios, five villains, Kingpin label.
- `src/features/campaign-010/domain/run-fields.ts` — types/readers/defaults.
- `src/features/campaign-010/domain/state.ts` — assign/suggest/randomize villain, attempts,
  completion, scenario randomizer.
- `src/features/campaign-010/domain/kingpin.ts` — lock, defeat, status and re-lock.
- `src/features/campaign-010/domain/extras.ts` — Mary flags and removed cards.
- `src/features/campaign-010/domain/creation.ts` — initial run fields.
- `src/features/campaign-010/domain/validation.ts` — import validation.
- `src/features/campaign-010/ui/campaign-010-section.ts` and `.css`.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — 010 render branch.
- `run-lifecycle` creation input/initializer, backup codec, playable set, registry, seeds/preview.

## 3. Sequencing (TDD)

1. Catalog, fields, villains/attempts/randomizer, Kingpin, extras, validation.
2. Creation mode field and initializer.
3. Section UI and shared-shell branch.
4. Playability, creation, import round trip.
5. Preview, browser, docs and gates.

## 4. Decisions applied

| ID | Effect |
|---|---|
| D-82 | 010-only villain mode at creation. |
| D-83 | Dedicated non-linear path. |
| D-84 | Villain required before completion only. |
| D-87 | Villain draw before the first attempt; freeze afterwards. |
| D-88 | Expert failure: message and `FAILED`, no extra advance. |
| D-89 | Terminal runs stay read-only; attempts are edited after `Reabrir`. |

## 5. Risks and mitigations

- **Non-linear UI:** skipping the shared scenario list must not break the shared lifecycle actions;
  test terminal/abandon behaviour.
- **Villain uniqueness/order:** one owner for the free pool; test ORDER suggestions, last-two and
  forced-last.
- **Kingpin re-lock:** centralize the lock check after every scenario mutation.
- **Creation field:** keep every other campaign's form unchanged.

## 6. Verification

All gates plus a browser pass for villain mode, assignment, randomizer, attempts, Kingpin, Mary,
removed cards, creation and responsive layout.
