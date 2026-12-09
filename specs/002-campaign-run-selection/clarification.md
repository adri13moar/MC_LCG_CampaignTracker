> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Spec 002: Campaign Run Selection Screen

### 1. Ambiguities

1. [MAJOR] RF-2 — "Each run entry will display start date, player count, hero names, aspects, and difficulty" does not clarify which difficulty: `campaignDifficulty` or `scenarioDifficulty` (both defined in `specs/campaigns/data_spec.md`). They are different fields with potentially different values.

2. [MAJOR] RF-4 — "create a new run with all the same data except the start date" is ambiguous about which data is copied exactly. Is the `endDate` copied? The `status` (should it be `IN_PROGRESS` in the copy)? The players' `currentHp`? The campaign-specific scenario data?

3. [MINOR] RF-6 — "THE SYSTEM will provide a dropdown to select the sort field (player count, date, aspect, hero)" does not clarify which "date" field is used for sorting: `startDate`, `endDate`, or both. It also does not define the default order.

4. [MINOR] RF-7 — "THE SYSTEM will provide a button to toggle between ascending and descending sort order" does not define the default order (ascending or descending?).

5. [MINOR] RF-8 — "IF no runs exist for the campaign, THEN THE SYSTEM will display only the 'new run' button" partially contradicts Spec 003 RV-12, which asks for an "invitation message ('Aún no hay partidas') next to a prominent 'Nueva partida' button". Spec 002 says "only the button", Spec 003 additionally asks for a message.

### 2. Requirement contradictions

1. [MAJOR] RF-4 says that duplication creates a new run "with all the same data except the start date", but the constitution and `specs/campaigns/data_spec.md` define that `status` can be `IN_PROGRESS`, `COMPLETED` or `ABANDONED`. If a `COMPLETED` run is duplicated, does the copy keep that status or is it reset to `IN_PROGRESS`? RF-4 does not clarify it and the contradiction is likely.

2. [MINOR] RF-2 lists the fields to be displayed ("start date, player count, hero names, aspects, and difficulty"), but Spec 003 RV-10 lists slightly different fields: "start date, number of players, difficulty and status". Spec 002 does not mention `status` as a field visible on the card, but Spec 003 does. Inconsistency about which data each card shows.

3. [MINOR] Spec 003 RV-14 says "WHEN a player clicks a run's card, THE SYSTEM SHALL navigate directly to the game flow (continue), without going through an intermediate detail screen." But Spec 002 does not define this navigation behavior when clicking the card. Spec 002 only defines duplicate and delete actions, not what happens when clicking the card itself.

### 3. Uncovered edge cases

1. [MAJOR] The behavior is not defined when storage is full when trying to duplicate (mentioned as an edge case but without a functional requirement handling it). RF-10 says "report the error and allow retrying", but does not define how the error is presented nor which alternatives are offered.

2. [MAJOR] It is not defined what happens when deleting the last run of a campaign. Does it navigate back to campaign selection? Does it stay on the empty screen with the new run button?

3. [MINOR] The loading behavior is not defined while the runs of a campaign are loading.

4. [MINOR] It is not defined whether deleting or duplicating a run affects other screens or open tabs (multi-tab consistency, mentioned in AGENTS.md).

5. [MINOR] RF-5 warns that the delete action "cannot be undone unless a backup exists", but does not define how the existence of a backup is detected nor how the user is informed about it.

### 4. Conflicts with constitution

1. [MAJOR] Constitution rule 5 ("Offline-first persistence. Data lives in IndexedDB.") — RF-9 and RF-10 mention persistence errors ("IF run deletion/duplication fails"), but the spec does not mention the persistence layer, how the runs are stored, nor how synchronization between tabs is handled. The spec treats persistence as a black box without defining its contract.

2. [MINOR] Constitution rule 3 ("Logic separate from UI. Business rules live outside components.") — The spec mixes UI behavior (buttons, dropdowns, modals) with business logic (data duplication, sorting, deletion confirmation). The layers are not explicitly separated.

3. [MINOR] Constitution rule 4 ("Test what matters.") — The spec says "All RF verified with tests or manual demo" without specifying which RFs require automated tests. RF-4 (duplication) and RF-5 (deletion with confirmation) involve persistence logic and should have tests.

---

## 5. Review triage (2026-11-20)

> **Status:** This QA review is historical and non-normative. Later authoritative sources take precedence: `specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`, `specs/004-run-lifecycle-and-backup/spec.md`, `AGENTS.md` and `.specify/memory/constitution.md` v1.0.1. `RESOLVED` means a later contract already answers the item; `OPEN` means it must be decided when this feature is planned. No new rule is introduced by this triage.
>
> **Update (2026-11-20):** every item marked `OPEN` above was decided the same day. See `specs/decisions-2026-11-20.md` (D-03, D-06 to D-11) and this feature's spec. The table is kept as the historical review record.

| Item | Source section | Status | Resolution or next step |
|---|---|---|---|
| 1.1 | §1 #1 | OPEN | Both `campaignDifficulty` and `scenarioDifficulty` are defined; Spec 003 RV-10 shows a single `difficulty` field. Decide which value the run card displays. |
| 1.2 | §1 #2 | RESOLVED | Spec 002 RF-4 now delegates to Spec 004 FR-014–FR-016 (new ID, current start date, all other data deep-copied). |
| 1.3 | §1 #3 | OPEN | The sort field `date` does not say whether it means `startDate` or `endDate`. |
| 1.4 | §1 #4 | OPEN | No default sort direction is defined. |
| 1.5 | §1 #5 | OPEN | Spec 002 RF-8 says "only the new run button"; Spec 003 RV-12 also requires an invitation message. Decide which contract governs. |
| 2.1 | §2 #1 | RESOLVED | Spec 004 preserves the source status on duplication (developer decision 2026-09-20). |
| 2.2 | §2 #2 | RESOLVED | Spec 003 RV-10 defines the key card data, RV-11 the hero and aspect chips, and Spec 004 FR-005 the `Entrar` action. |
| 2.3 | §2 #3 | RESOLVED | Spec 003 RV-14 defines card click as pure navigation into the run view; Spec 002 excludes gameplay. |
| 3.1 | §3 #1 | RESOLVED | Spec 004 FR-017 requires reporting a duplication failure and allowing retry; the concrete error presentation is a UI detail. |
| 3.2 | §3 #2 | OPEN | Behavior after deleting the last run (stay on the empty state or navigate back) is undefined. |
| 3.3 | §3 #3 | OPEN | No loading state is defined in Specs 002 or 003. |
| 3.4 | §3 #4 | RESOLVED | Spec 004 FR-032 and the multi-tab integration scenario define synchronization across open tabs. |
| 3.5 | §3 #5 | OPEN | The warning mentions a backup, but no mechanism to detect backup existence is defined. |
| 4.1 | §4 #1 | RESOLVED | Spec 004 defines the repository, retry and multi-tab contract. The quoted rule number is historical. |
| 4.2 | §4 #2 | RESOLVED | `AGENTS.md` defines feature-based separation of domain logic from UI. |
| 4.3 | §4 #3 | RESOLVED | Spec 004 covers duplication and deletion confirmation in `src/features/run-lifecycle/domain/lifecycle.test.ts` and `src/features/run-lifecycle/ui/run-actions.test.ts`. |
