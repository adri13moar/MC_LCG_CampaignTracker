# Implementation Plan — Spec 034

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, native CSS custom properties, Vitest + jsdom, native `<dialog>`.
Campaign 001 already implements the Expert `Curar` flow through
`src/features/campaign-001/domain/obligations.ts`,
`src/features/campaign-001/ui/decision-controls.ts`,
`src/features/campaign-run-detail/ui/run-detail-screen.ts`,
`src/features/campaign-run-detail/ui/campaign-detail-registry.ts`, and the campaign registry
patterns in `src/features/campaign-registry/domain/`. Its dialog was extracted to the shared
`src/features/campaign-run-detail/ui/heal-dialog.ts`.

### Constitution check

PASS. The design uses a registry of campaign-owned policies (Open/Closed, Liskov substitution
with a uniform result shape), narrow shared ports for randomness and hero lookup (Interface
Segregation/Dependency Inversion), pure campaign domain rules with the host persisting the next
run, no new dependency, and no generic persisted field. Campaign specifications are amended
before each campaign policy is implemented; no campaign rule is invented or copied.

### Shared policy architecture

Do not introduce class inheritance. Use composition through one shared contract:

```ts
// src/features/campaign-run-detail/domain/expert-heal.ts
export interface ExpertHealDeps {
  random(): number;
  heroLookup(heroeId: string): { heroePrintedHp: number } | undefined;
}

export interface ExpertHealSuccess {
  ok: true;
  run: CampaignRun;
  resultText: string; // full European Spanish result line
}

export interface ExpertHealFailure {
  ok: false;
  message: string; // European Spanish mapped failure message
}

export type ExpertHealResult = ExpertHealSuccess | ExpertHealFailure;

export interface ExpertHealPolicy {
  canHeal(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): boolean;
  explanation(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): string;
  heal(run: CampaignRun, playerNumber: number, deps: ExpertHealDeps): ExpertHealResult;
}
```

- Shared code owns the contract type, dialog, control and registry lookup. It contains no
  campaign-identifier branches.
- Each campaign owns its pure rules in `src/features/campaign-NNN/domain/expert-heal.ts`
  (campaign 001 can compose its existing obligation helpers) and a thin UI adapter under
  `src/features/campaign-NNN/ui/expert-heal-policy.ts` that combines those rules with its
  Spanish explanation/result/error text and catalogues, implementing `ExpertHealPolicy`.
- A registry in `src/features/campaign-run-detail/ui/campaign-expert-heal-registry.ts` maps
  every `ActiveCampaignId` to its policy using
  `Readonly<Record<ActiveCampaignId, ExpertHealPolicy>>`. `getCampaignExpertHealPolicy(id)`
  returns `undefined` when `isActiveCampaignId(id)` is false; there is no fallback to `001`.
  Registry tests assert every active id has a defined policy and unknown/inactive ids do not.
- `heal` must be pure: validate eligibility, return a failure without calling `random` when
  unavailable, never mutate the input run, clone only on success, apply only that campaign's
  documented handicap/field changes, return `{ ok: true, run, resultText }`. `canHeal` reuses
  the same eligibility rules as `heal` so button state and confirm-time refusal cannot diverge.

### Shared UI and persistence flow

- Move `heal-dialog.ts` to `src/features/campaign-run-detail/ui/heal-dialog.ts`. Its deps change
  to `{ opener, explanation, confirm }`; `HealConfirmOutcome` becomes
  `{ ok: true; resultText: string } | { ok: false; message: string | null }`. The dialog
  renders `resultText` directly instead of composing the campaign 001 obligation prefix.
  Keep native modal semantics, `Cancelar`, `Curar`, `Cerrar`, pending disable, Escape/cancel
  handling, message/result roles, focus restoration and token styles. Move its tests to the
  shared location and add arbitrary-copy cases using two synthetic policies.
- Add `src/features/campaign-run-detail/ui/expert-heal-control.ts`:
  - `appendExpertHealControl(entry, run, player, readOnly, handlers)` returns immediately when
    `run.campaignDifficulty !== 'EXPERT'`; looks up the policy for `run.campaignId`; returns
    without rendering when no policy exists.
  - Renders one shared panel and `[data-action="heal"]` button labelled `Curar`. Disabled when
    `readOnly || !policy.canHeal(run, player.playerNumber, deps)`.
  - On click opens the shared dialog with the policy's Spanish explanation; confirm re-reads
    `handlers.getCurrentRun?.() ?? run`, invokes `policy.heal` on that latest run with injected
    `{ random: handlers.random, heroLookup: getHeroByHeroeId }`, awaits
    `handlers.apply(outcome.run)`, returns `{ ok: true, resultText }` only after a true save,
    and returns `{ ok: false, message: null }` on false save (existing screen error handling
    already notified/rendered). Domain failure returns `{ ok: false, message }`.
  - Handlers give the screen's `getCurrentRun`, `random`, and `apply` (the existing `persist`
    promise), so no campaign extension receives persistence logic.
- Wire `appendExpertHealControl` from `run-detail-screen.ts` after
  `activeSection?.appendPlayerControls?.(...)` for every campaign. This avoids duplicating the
  button inside campaign sections and covers campaign 010's inline-HP/custom section layout.
- Campaign 001 migration:
  - Keep `canHeal` and `addRandomObligation` in `obligations.ts` unchanged.
  - Add `campaign-001/ui/expert-heal-policy.ts` implementing the shared policy: same
    eligibility, explanation, failure message mapping and `Obligación añadida: {label}`
    result text.
  - Remove the `Curar` button, `openHealDialog` call, random and `getCurrentRun` usage from
    `campaign-001/ui/decision-controls.ts`; keep the campaign 001 obligation list and limit
    message panel. Restore `DecisionHandlers` to `apply`/`notify` for the remaining campaign
    001 controls and remove the obsolete campaign-local heal dialog module/test.
  - Update campaign 001 UI tests/helpers to query the shared heal button in the player entry,
    keeping every behavior assertion (visibility, disabled states, limit, dialog text, random
    selection, HP restore, success modal prefill, save failure, latest-run re-read).
- Styling: move/reuse the existing `[data-action="heal"]` and `[data-role="heal-dialog"]`
  token rules in `run-detail.css`; add shared panel layout for `[data-role="expert-heal-panel"]`
  so the button has identical appearance on every campaign player card. No hardcoded colors.

### Per-campaign rule specification

For every active campaign except 001 (001 rules already exist), first update its
`specs/campaigns/<campaign>/spec.md` and `specs/campaigns/<campaign>/data_spec.md` from its
sources in `.sources/data/campaigns/` (or developer clarification) before writing its policy.
Each amendment must record:

| Required item | Content |
|---|---|
| Eligibility | Run status, scenario/step conditions, difficulty, player/HP/catalog prerequisites and any terminal behavior. |
| Handicap rule | Which handicap is applied on `Curar`, whether random/manual, selection pool/order, limits/duplicates, stacking and effect on the run. |
| Persisted data | Exact fields read/written, additive optional fields, defaults, reversion behavior, duplication/export/import impact and whether a migration/backup-version decision is required. |
| Copy | Required European Spanish explanation, result text and error messages, quoted as values. |
| Sources | Rulebook/campaign-sheet/JSON citations and any developer decision for ambiguity or conflict. |

If a campaign's sources or current specs do not establish its Expert healing rule, ask the
developer before coding that campaign. Never reuse campaign 001's obligation rule as a
placeholder or default for another campaign.

## 2. File layout

Existing files to change:

- `src/features/campaign-001/ui/decision-controls.ts` and its tests — remove heal button/dialog
  wiring; keep obligations list/limit panel.
- `src/features/campaign-run-detail/ui/heal-dialog.ts` and `heal-dialog.test.ts` — moved from
  the removed campaign-001 dialog module and generalized.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — append shared heal control and
  pass latest-run/save/random handlers.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — simplify campaign 001
  handlers after heal moves out.
- `src/features/campaign-run-detail/ui/run-detail.css` — shared panel/button/dialog styles.
- `src/features/campaign-001/ui/campaign-001-ui.test.ts` and related run-detail tests — update
  selectors and shared-flow integration.
- Campaign UI tests and registry tests for campaigns 002–010.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md`, `data_spec.md`, `visual_spec.md`;
  `specs/006-campaign-001-decisions/spec.md`; `specs/033-expert-heal-obligation/spec.md` —
  cross-reference shared feature 034 and updated button/dialog ownership.
- `specs/campaigns/002-galaxys-most-wanted/` through `specs/campaigns/010-fear-no-evil/`
  `spec.md` and `data_spec.md` — each campaign's Expert healing handicap specification.
- `specs/campaigns/data_spec.md` — shared Expert heal policy/persistence statement.
- `specs/README.md` — feature/decision-log index.
- `specs/034-expert-heal-policy/spec.md`, `plan.md`, `tasks.md` — update as decisions land.

New planned files (patterns, one per campaign):

- `src/features/campaign-run-detail/domain/expert-heal.ts` — shared contract types.
- `src/features/campaign-run-detail/ui/campaign-expert-heal-registry.ts` and
  `campaign-expert-heal-registry.test.ts` — active-campaign policy map and completeness/unknown
  tests.
- `src/features/campaign-run-detail/ui/expert-heal-control.ts` and
  `expert-heal-control.test.ts` — shared button/dialog wiring with synthetic policies.
- `src/features/campaign-run-detail/ui/heal-dialog.ts` and `heal-dialog.test.ts` — moved generic
  native dialog.
- `src/features/campaign-001/ui/expert-heal-policy.ts` and its tests — campaign 001 adapter.
- `src/features/campaign-NNN/domain/expert-heal.ts` and `src/features/campaign-NNN/ui/expert-heal-policy.ts`
  for each active campaign (`002`, `003`, `004`, `005`, `006`, `007`, `008`, `010`), plus
  campaign-specific run-field/validation/backup updates only if that campaign's spec requires
  persisted field changes.
- `src/features/campaign-run-detail/ui/expert-heal-contract.test.ts` — shared invariant suite
  over every active campaign policy and unknown ids.

## 3. Sequencing (TDD)

1. **Shared contract and dialog.**
   - Write failing `heal-dialog` tests for arbitrary explanation/result text, pending, cancel,
     Escape, domain failure `message`, host failure `message: null`, retry and focus. Move the
     module to the shared campaign-run-detail UI and implement until green.
   - Write failing contract/control tests using two synthetic policies plus an unknown campaign
     id; cover expert visibility, disabled eligibility, Normal suppression, terminal readOnly,
     latest-run re-derivation, one save, save failure, domain failure and no random call on
     refusal. Add the shared contract types/control/registry skeleton and implement until green.
   - Update the registry to the full `Record<ActiveCampaignId, ExpertHealPolicy>` only as
     policies land; keep a failing completeness test until every active campaign exists.
2. **Campaign 001 migration parity.**
   - Update campaign 001 UI test expectations from the old in-panel button to the shared
     control; add/extend policy adapter tests for eligibility, random selection, limit, HP
     restoration, exact copy and failure mapping.
   - Implement `campaign-001/ui/expert-heal-policy.ts`, register it, remove old heal button and
     dialog from campaign 001 controls, run all campaign 001/run-detail tests; no behavior
     change.
3. **Per-campaign rule specification and policy (repeat for 002, 003, 004, 005, 006, 007, 008,
   010 in that order).**
   - Read the campaign's `.sources` and current specs; clarify ambiguities with the developer;
     amend that campaign's `spec.md` and `data_spec.md` with the table items above (and any
     developer decision for persisted fields).
   - Write failing pure domain tests for eligibility/handicap selection/limits/field changes/
     non-mutation/no-random-on-refusal, plus an integration test through the shared player-card
     button using a realistic run for that campaign.
   - Implement its pure rules, Spanish policy adapter, registry entry and any documented
     persisted-field support; run its suite and the shared contract suite.
4. **Shared contract coverage and documentation closure.**
   - Add/maintain the cross-campaign contract suite: loops every active campaign policy with
     representative fixtures and asserts uniform result shape, eligibility/refusal behavior,
     non-mutation, random isolation and explanation text; assert unknown/inactive ids return
     `undefined`.
   - Update all affected specs, data/visual contracts, README indexes and task checkboxes;
     remove any stale campaign 001-local heal code/CSS/tests; record manual verification of the
     shared `Curar` button, dialog, result, disabled states and 360 px layout on campaign 001
     plus at least one other campaign.
5. **Final verification:** run `npm run test:ci`, `npm run build`, `npm run lint`,
   `npm run verify:docs`, then `@reviewer` over the final diff.

## 4. Decisions applied

- **D-165**: Shared pure `ExpertHealPolicy` contract + registry for every active campaign;
  composition instead of inheritance; unknown/inactive ids return no policy and never fall back.
- **D-166**: One shared `Curar` button style, native confirmation/result dialog and
  persistence/focus lifecycle across campaigns; campaign policy supplies eligibility, handicap
  mutation and Spanish copy.
- **D-167**: Each campaign's `spec.md`/`data_spec.md` specifies its Expert healing handicaps and
  persisted fields before/with its policy; no generic handicap field; persisted formats stay
  unchanged unless documented with migration/backup decisions.
- **D-168**: Preserve campaign 001's obligation/HP behavior as the first policy; shared
  contract tests cover all active campaigns plus an unknown identifier.
- **D-169**: Campaign 002 persists per-scenario `healedPlayers` and counts each marker as 1
  spent unit in `unitsSpent`/`availableUnits`.
- **D-170**: Campaigns 003–007 persist per-scenario `healedPlayers` usage and keep their
  tabletop costs in Spanish copy only.
- **D-171**: Campaigns 008 and 010 persist an optional per-player `heroeRec` asked once per
  run on first `Curar` use and heal damage equal to REC clamped to printed HP.
- **D-172**: Campaign 008 also lets the player choose a Board Member and increments the
  active scenario's `remainingSecrets` row (Scenarios 2–4), with the maximum extended to 3 in
  Expert and 4 in Normal.
- **D-173**: Campaigns 002–008 share the campaign 001 eligibility pattern; campaign 010 has no
  scenario gate.

## 5. Risks and mitigations

- **Unknown campaign rules**: campaign 002–008/010 healing handicaps are not yet documented in
  the repository. Mitigate by stopping at specification for each campaign, consulting
  `.sources` and asking the developer when ambiguous; never copy campaign 001 rules or invent
  defaults.
- **Persisted-data gaps**: new handicap fields could break backup/import/migration. Mitigate
  with per-campaign `data_spec.md` field definitions, optional additive defaults, validation and
  explicit versioned migration/backup decisions before code; run backup/import tests.
- **Registry drift**: a new active campaign without a policy could silently lose healing.
  Mitigate with `Record<ActiveCampaignId, ExpertHealPolicy>` compile-time completeness,
  registry tests for every active id, and `undefined` for unknown ids with no fallback.
- **Duplicated heal UI during migration**: leaving campaign 001's dialog/button in place would
  duplicate controls and stale CSS. Mitigate by moving/removing campaign-local code and tests
  and asserting no old selectors remain.
- **Multi-tab stale state**: dialog can outlive a re-render. Mitigate by re-reading
  `getCurrentRun` at confirm and re-validating policy on the latest run; test with a tab-sync
  update while the dialog is open.
- **Campaign 010 layout**: inline HP/custom section differs from other campaigns. Mitigate by
  wiring the shared control in the shared player entry and adding a campaign 010 UI test.
- **Copy/language leakage**: campaign-specific Spanish text inside shared modules would blur
  campaign ownership and `lint:lang`. Mitigate by keeping copy in campaign UI policy adapters
  and quoted as data in English docs; run `verify:docs`.
- **Scope creep**: implementing all campaigns can expand beyond one session. Mitigate with one
  explicit block per campaign and clear source definitions; do not add dependencies or
  abstractions for hypothetical campaigns.

## 6. Verification

- Automated: `npm run test:ci`, `npm run build`, `npm run lint`, `npm run verify:docs`.
- Required test coverage:
  - shared dialog generic copy/result/focus/cancel/Escape/pending/save failure;
  - shared control with two synthetic campaigns + unknown id, Normal, terminal, limit/disabled;
  - registry completeness for every active id and no fallback for unknown/inactive ids;
  - campaign 001 parity (existing obligations/HP/copy/limits);
  - per-campaign policy tests for every active campaign (`002`–`008`, `010`) plus contract
    invariants across all policies;
  - persisted-field/backup/import tests wherever a campaign's rule adds fields.
- Manual: preview each campaign's Expert player card (at least campaign 001 and one other
  campaign in the verification session) to check `Curar` enabled/disabled, confirmation/result
  dialog, cancellation/Escape, saved HP/handicap state and 360 px responsive layout.
