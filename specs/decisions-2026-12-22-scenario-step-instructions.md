# Developer Decisions — 2026-12-22 (Campaign 001 step-1 instructions)

This log records the decision that adds explanations to step 1 of the scenario success modal for
campaign 001. It is incorporated into `specs/campaigns/001-the-rise-of-red-skull/spec.md`
(C001-FR-49–54) and `visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-193 | Step 1 of the campaign 001 scenario success modal renders a visible heading plus a short Spanish helper paragraph (`data-role="scenario-instruction"`) for every control group, labels each per-player group as `J{number} — {hero}`, and adds an Expert ending-HP helper (`data-role="ending-hp-instruction"`). Copy is static and derived only from rules the campaign spec already defines. | Players could not tell what the step-1 controls meant (unlabeled weapon, hero-mode, engaged and removed-ally checkbox groups). The instruction explains the meaning of each choice without restating bookkeeping the app already records. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
