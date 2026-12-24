# Developer Decisions — 2026-12-24 (Feature 046)

This log records the decisions that define feature 046, the three-step scenario run flow rendered from
the rulebook instruction data and piloted on campaign 001. They are incorporated into
`specs/046-scenario-run-flow/spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-202 | `Iniciar escenario` on `CURRENT` rows opens a three-step wizard (`Preparación` → `Victoria` → `Elecciones de jugadores`); empty steps auto-skip; the last rendered step's primary action is `Superado`; `Atrás` preserves the draft; `Cancelar` and Escape discard; one save on `Superado`. | The developer asked for the current two-step victory flow to become a three-step scenario run flow entered at scenario start, with a single in-memory draft and one write. |
| D-203 | `Preparación` is read-only with computed values; reopening restarts scenario-local randomness while prior persisted choices stay fixed. | Setup instructions are tabletop actions; only outcomes chosen or granted at the end of a previous scenario persist and must remain deterministic on retries. |
| D-204 | Non-success scenario cards render nothing; `SUCCESSFUL` cards show recorded step-2/3 values plus short derived consequence lines. | Instructions belong to the run flow; cards summarize the scenario outcome and its conditional rewards and punishments only once successful. |
| D-205 | App-side per-campaign presentation layer validated 1:1 against immutable verbatim source; standardized Spanish and English copy with glossary and banned variants; `.sources` never edited. | The rulebooks disagree in wording across campaigns; a standardized copy layer fixes consistency while keeping verbatim transcripts as immutable provenance. |
| D-206 | Mixed-difficulty instructions split into two presentation instructions (`normal` and `expert`); `expertOnly` steps visible only in Expert; `{per-player}` and `{set-icon}` rendered, never raw. | Players should see one readable instruction for their difficulty and computed totals instead of raw source tokens. |
| D-207 | Allowed bindings: `perPlayerTotal`, `counter`, `checkbox`, `playerPicker`, `playerChoice`, `poolAddition`, `derivedValue`, `recorded`, `prose`; reuse existing mutations; no runtime natural-language inference; persisted fields remain scenario fields. | Automation must be explicit and reviewable; inferred rules are unsafe and persisted semantics stay compatible with existing runs. |
| D-208 | Migration scope: shared runtime plus campaign 001 pilot; remove campaign 001 static instruction copy and reward catalogue; other campaigns unchanged; campaign 008/010 campaign-start flow deferred. | Campaign 001 proves the runtime end to end without a 496-instruction big-bang rewrite; special campaign-start flows follow in their own feature. |
| D-209 | `Fallido` unchanged (Expert final scenario, `LOST`); persistence failure keeps existing error behavior. | Defeat handling and save-error behavior are already contracted and must not regress. |
| D-210 | Automated validation (coverage/order, glossary, banned variants, raw tokens, bindings, difficulty variants) with explicit failure for unmapped or placeholder data; direct typed JSON import and `scenarioNumber` registry keying including campaign 010 mapping 205–210. | Fail-fast validation keeps copy and bindings aligned with the immutable source, and the registry shape supports all campaigns without shared-module branches. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
feature implementation and documentation amendments.
