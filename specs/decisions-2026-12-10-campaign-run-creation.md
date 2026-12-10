# Developer Decisions — 2026-12-10 (Feature 012)

This log records the decisions that define feature 012, the campaign run creation flow. They
are incorporated into `specs/012-campaign-run-creation/spec.md` and apply the creation contract
of feature 004 and the run identifier contract of `specs/campaigns/data_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-48 | New runs use the canonical `RunId` format `{campaignId}-{heroeId}-{aspectId}-{NNN}` with a persistent per-combination counter. The counter survives deletions, never decreases, advances to the highest canonical identifier imported, and is not included in backups. Existing identifiers are not migrated. | The shared data contract already mandates the readable format and a never-resetting sequence, while the current code injects arbitrary identifiers. A persistent counter keeps deletion from reusing a number and makes backup merges safe. Keeping existing identifiers avoids rewriting stored data and merge keys. |
| D-49 | Creation is offered only for campaigns with ordered scenario definitions and a run detail view, currently `001` and `004`. Every other active campaign shows a disabled `Nueva partida` and the message `La creación de partidas para esta campaña aún no está disponible.` | Creating a run that cannot open its detail would produce a dead end. A disabled action with an explanation is honest and keeps the feature proportional while the remaining campaigns are implemented. |
| D-50 | After a successful creation, the new run's detail opens instead of returning to the run list. | Creation is a commitment to play. Opening the detail confirms persistence visually and removes an unnecessary navigation step. |
| D-51 | The creation form contains only the start date, player count, both difficulties and the roster (name, hero and aspect). Notes and an initial HP input are absent; `EXPERT` current HP is initialized from the hero catalog's printed HP. | Notes belong to the run detail and are optional. The shared contract already derives the first-scenario HP from the catalog, so asking for it would duplicate a rule and add a failure mode. |
| D-52 | Duplication uses the same canonical identifier generator and counter as creation. | A duplicate is also a new run. Leaving it on arbitrary identifiers would keep half of the contract violated and produce mixed formats in the same store. |
| D-53 | Validation runs on submit, then live for fields that already failed. `Crear partida` stays enabled until a save is in flight. | This keeps the form permissive while editing, guarantees every problem is visible at once, and avoids a disabled action that hides why it is unavailable. |
