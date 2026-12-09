> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Spec 001: Campaign Selection Page

### 1. Ambiguities

1. [MAJOR] RF-1 — "THE SYSTEM will display all predefined campaigns" is ambiguous: it does not define where the predefined campaigns come from (static files in the source code? IndexedDB? imported JSON?). Without this definition, the implementation may vary significantly.

2. [MAJOR] RF-2 — "THE SYSTEM will order campaigns by release date chronologically" assumes that a `releaseDate` field exists in the data model, but `specs/campaigns/data_spec.md` does not define such a field. It is not clarified whether it is ascending (oldest first) or descending (newest first).

3. [MINOR] RF-3 — "Each campaign card will display name, image, and description" does not specify where the description comes from nor its maximum length. It also does not define what to do if the description is empty.

4. [MINOR] RF-6 — "IF campaign selection fails, THEN THE SYSTEM will report the error and allow retrying" is vague: what kind of failure is contemplated? If the campaigns are static data loaded from the bundle, the error scenarios are limited. If they are persistent data in IndexedDB, it should reference the persistence layer.

5. [MINOR] Section "Completion criteria" — "Campaign grid visible with all 9 predefined campaigns" explicitly declares 9 campaigns, but the `specs/campaigns/` directory contains 10 folders (001-010 plus 101-Mojo Mania). Numerical inconsistency.

### 2. Requirement contradictions

1. [MAJOR] RF-1 says "display **all** predefined campaigns", but Spec 003 RV-2 defines that the run selection screen is themed with the campaign's `visual_spec.md`. If a campaign has no `visual_spec.md`, RV-3 applies neutral tokens. However, Spec 001 does not mention any visual distinction between campaigns with and without `visual_spec.md` on the selection screen itself. There could be confusion about whether campaign selection must be neutral for all of them (as Spec 003 RV-1 says) or whether certain campaigns could have a different visual treatment already on this screen.

2. [MINOR] Spec 001 RF-4 says "navigate to a screen showing the existing runs" and Spec 003 RV-14 says "WHEN a player clicks a run's card, THE SYSTEM SHALL navigate directly to the game flow (continue), without going through an intermediate detail screen." The latter is about run selection, not campaign selection, but the wording of RV-14 could be interpreted as clicking anything navigating directly to the game, which contradicts the run selection flow defined in Spec 002.

### 3. Uncovered edge cases

1. [MAJOR] The behavior is not defined when a campaign is only partially defined (for example, it has a name but is missing the image or the description). Is it shown incomplete or is it omitted?

2. [MAJOR] The responsive strategy for the grid is not defined: how many columns at each breakpoint? Spec 003 RV-4 and the "Non-functional requirements" section of Spec 003 do define it (1 col <640px, 2 col 640-1023px, 4 col ≥1024px), but Spec 001 does not mention it, creating a non-explicit dependency.

3. [MINOR] The loading/spinner behavior is not defined while the campaigns are loading. If the loading is not instantaneous, the user would see an empty screen.

4. [MINOR] It is not defined what happens if the user navigates to the campaign selection screen with a direct URL (deep link) or refreshes the page. Is the state restored?

### 4. Conflicts with constitution

1. [MAJOR] Constitution rule 5 ("Offline-first persistence. Data lives in IndexedDB. No backend calls for core features.") — RF-6 mentions "if campaign selection fails" as a retryable error. If the campaigns are static data from the bundle, there is no persistence nor backend that can fail. If they are IndexedDB data, the spec does not mention the persistence layer nor how they are loaded. There is an ambiguity about the origin of the data that violates the principle of clarity about persistence.

2. [MINOR] Constitution rule 3 ("Logic separate from UI. Business rules live outside components.") — The spec describes only UI behavior (screen, grid, cards). There is no mention of separate business logic. This could be acceptable if the spec is purely presentational, but it should be explicitly stated that the campaign loading and sorting are handled in a separate layer.

3. [MINOR] Constitution rule 4 ("Test what matters. Business logic and data flows must have tests.") — The spec says "All RF verified with tests or manual demo" without specifying which RFs require automated tests versus manual verification. Given that RF-1 and RF-2 involve loading and data sorting logic, they should have tests.

---

## 5. Review triage (2026-11-20)

> **Status:** This QA review is historical and non-normative. Later authoritative sources take precedence: `specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`, `specs/004-run-lifecycle-and-backup/spec.md`, `AGENTS.md` and `.specify/memory/constitution.md` v1.0.1. `RESOLVED` means a later contract already answers the item; `OPEN` means it must be decided when this feature is planned. No new rule is introduced by this triage.
>
> **Update (2026-11-20):** every item marked `OPEN` above was decided the same day. See `specs/decisions-2026-11-20.md` (D-01 to D-05) and this feature's spec. The table is kept as the historical review record.

| Item | Source section | Status | Resolution or next step |
|---|---|---|---|
| 1.1 | §1 #1 | RESOLVED | Campaign definitions are static JSON transcriptions under `.sources/data/campaigns/` (`specs/campaigns/data_spec.md:10`); only campaign runs are persisted (Spec 004). |
| 1.2 | §1 #2 | OPEN | No `releaseDate` field exists in `specs/campaigns/data_spec.md` or the campaign JSON. Decide the ordering key and direction before planning. |
| 1.3 | §1 #3 | OPEN | No campaign `description` field is defined in the data contract. Decide its source, maximum length and empty-value behavior. |
| 1.4 | §1 #4 | RESOLVED | A static catalog load failure maps to the retryable error state in Spec 003 RV-7. |
| 1.5 | §1 #5 | RESOLVED | The completion criterion now says "all defined campaigns"; 12 campaign folders exist as of 2026-11-20. |
| 2.1 | §2 #1 | RESOLVED | Spec 003 §1 and RV-1/RV-2 define neutral campaign selection and campaign-themed run selection. |
| 2.2 | §2 #2 | RESOLVED | RV-14 applies to run cards; Spec 002 RF-4 defines navigation to the run list. The scopes no longer overlap. |
| 3.1 | §3 #1 | OPEN | RV-5 covers a missing cover with a placeholder; an incomplete or empty description remains covered by item 1.3. |
| 3.2 | §3 #2 | RESOLVED | Spec 003 §4 defines 1/2/4 columns at <640/640-1023/≥1024px. |
| 3.3 | §3 #3 | OPEN | No loading state is defined in Specs 001 or 003; decide spinner/skeleton behavior. |
| 3.4 | §3 #4 | OPEN | No routing or state-restoration contract exists for direct URLs or refresh. |
| 4.1 | §4 #1 | RESOLVED | Campaign data is static and run persistence is defined in Spec 004. The quoted rule number is historical. |
| 4.2 | §4 #2 | RESOLVED | `AGENTS.md` defines feature-based separation of domain logic from UI; Spec 001 is presentational. |
| 4.3 | §4 #3 | OPEN | Automated versus manual verification for sorting and loading is deferred to the plan and tasks of this feature. |
