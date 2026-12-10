# Implementation Plan — Spec 015

## 1. Technical approach

### Technical context

- TypeScript + Vite, native DOM, IndexedDB behind the existing repository; no new dependencies.
- Campaign 005 adds optional player fields (`role`, `roleAspects`, `roleUpgradesUsed`) and optional
  run fields (`scenarioDefeats`, `futurePastEncounterDeck`, `futurePastVictoryDisplay`,
  `jubileeState`, `capturedAllies`), so no schema migration or backup version bump is needed.
- Data contracts: `specs/campaigns/005-mutant-genesis/spec.md`, `data_spec.md`,
  `visual_spec.md`, `.sources/data/campaigns/005-mutant-genesis/campaignRoles.json` and
  `campaignData.json`.
- The shared detail already dispatches four campaigns; this feature adds a fifth branch and a
  dedicated section. The shared result policy's strict default already matches 005 (Expert final
  defeat → `LOST`, no Normal final defeat, no retry).

### Constitution check

PASS. New `campaign-005` feature folder; domain rules stay pure; UI persists returned runs through
the existing save path. No runtime dependency, router, second persistence mechanism or schema
change. Tests first. English docs/code, Spanish player text. No generic engine.

1. **Contract data first.** Typed role catalog, scenario definitions, optional field readers and
   import validation come before UI work.
2. **Roles are mandatory and unique.** Scenario 1 success is blocked until every player has a unique
   role; selecting filters the other players' options; changing a role clears upgrades (D-66).
3. **Upgrades are gated and per-scenario.** Scenario N unlocks when N−1's defeat flag is true;
   scenario 1 is unconditional; edits are allowed in `CURRENT`/`SUCCESSFUL`; random selection uses
   an injectable RNG (D-69).
4. **Future Past persists immediately.** Duplicates and invalid cards are rejected on every write;
   the completeness summary warns without blocking saves (D-67).
5. **Jubilee cascade is derived.** Stored `Removed`/`InPlay` values are never overwritten; the UI
   computes effective removed/in-play and locks affected controls; reverting restores stored values
   (D-68).
6. **Independent flags persist.** Scenario defeats, victory display and captured allies are not
   reset on reversion (BR-7, D-71).
7. **One mutation, one save.** The section serializes its mutations and builds each from the latest
   saved run, mirroring features 013/014.
8. **Playability is a set + registry change.** 005 joins the playable set; creation writes no
   campaign fields (D-70).

## 2. File layout

- `src/features/campaign-005/domain/scenarios.ts` — five keys and Spanish labels.
- `src/features/campaign-005/domain/roles.ts` — role catalog transcription, types, role selection,
  aspects and uniqueness.
- `src/features/campaign-005/domain/run-fields.ts` — optional player/run field types, defaults and
  readers.
- `src/features/campaign-005/domain/upgrades.ts` — gating, toggle, random selection and validation.
- `src/features/campaign-005/domain/future-past.ts` — assignments, availability, victory flags and
  completeness.
- `src/features/campaign-005/domain/jubilee.ts` — effective cascade, locks and mutations.
- `src/features/campaign-005/domain/captured-allies.ts` — scenario 2 checkboxes and scenario 3 note.
- `src/features/campaign-005/domain/validation.ts` — import validation.
- `src/features/campaign-005/ui/campaign-005-section.ts` — roles/aspects in player panels;
  upgrades, defeats, Future Past, Jubilee and allies in scenario rows; victory display and
  completeness at run level.
- `src/features/campaign-005/ui/campaign-005.css` — layout using existing tokens.
- `src/features/campaign-run-detail/domain/scenario-definitions.ts` — 005 registry entry.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — 005 hooks, success block and result
  branch.
- `src/features/run-lifecycle/data/backup-codec.ts` — 005 validation.
- `src/features/campaign-run-creation/domain/playable-campaigns.ts` — add 005.
- `src/dev/seed-run.ts`, `src/dev/preview.ts` — three 005 demos.
- `src/main.ts` — 005 stylesheet import.
- Co-located tests plus registry/playable/creation/App/preview updates.

No IndexedDB schema, backup envelope, service worker or creation-form change is planned.

## 3. Sequencing (TDD)

### Block 1 — Contract, roles and import validation

- Test scenario definitions and the role catalog (names, aspects, cards).
- Test role selection, aspects, uniqueness and upgrade reset.
- Test optional readers/defaults and validation; backup round trip.
- Implement the modules, registry and codec.

### Block 2 — Upgrades, Future Past, Jubilee and allies

- Test upgrade gating, editability, uniqueness and random selection.
- Test Future Past uniqueness, availability, victory flags and completeness.
- Test Jubilee cascade, locks and restoration.
- Test captured allies and scenario defeat flags.
- Implement the domain modules.

### Block 3 — Section UI

- Test role/aspects and role success block in player panels.
- Test upgrades per player/scenario, random selection and disabled states.
- Test defeats, Future Past, victory display, Jubilee and allies.
- Test terminal read-only and serialized saves.
- Implement the section and stylesheet.

### Block 4 — Detail integration

- Test entry/render/no mutation, unsupported/inconsistent states, role success block, persistence,
  failed writes and tab sync.
- Test Expert `LOST`, no Normal defeat, terminal read-only and role locking.
- Implement the dispatch, success block and result branch.

### Block 5 — Playability, creation and import

- Test the playable set, availability, canonical creation, empty defaults and App navigation.
- Test duplication and backup preservation; implement the playable set.

### Block 6 — Preview, manual verification and docs

- Test the three 005 seeds and the seeded detail mount.
- Add preview options, record the checklist, update the index and decision log, and run every gate.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-49 | 005 becomes playable. |
| D-51, D-53 | Creation unchanged; fields absent. |
| D-66 | Roles mandatory/unique; scenario 1 success blocked. |
| D-67 | Future Past immediate; completeness warning. |
| D-68 | Jubilee derived cascade; stored values preserved. |
| D-69 | Upgrade gating and injectable random selection. |
| D-70 | Playable set expansion; no campaign fields at creation. |
| D-71 | Independent flags preserved on reversion. |

## 5. Risks and mitigations

- **Role block vs existing runs.** Imported runs without roles cannot advance scenario 1 until roles
  are selected; the UI explains the block. Mitigation: block only while scenario 1 is `CURRENT`;
  terminal/abandoned runs are unaffected.
- **Jubilee cascade complexity.** Mitigation: derive effective values from stored flags and never
  rewrite in-play values; test the 3→4 cascade and both reversal directions.
- **Upgrade gating data.** Mitigation: one gating function used by UI and validation; test each
  scenario boundary.
- **Future Past completeness.** Immediate persistence forbids a save gate; mitigation: warning only,
  uniqueness still enforced.
- **Large UI surface.** Mitigation: keep each control group scoped to the section and reuse the
  queue pattern.

## 6. Verification

- `npm run verify:docs`, `npm run build`, `npm run lint`, `npm run test:ci`.
- Manual browser checks: roles, upgrades, defeats, Future Past, victory display, Jubilee, allies,
  Expert defeat, creation, 360/640/1024, theme.
