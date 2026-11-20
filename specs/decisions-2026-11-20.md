# Developer Decisions — 2026-11-20 (Features 001–003)

This log closes every item marked `OPEN` in the historical QA triages of
`specs/001-campaign-selection/clarification.md`,
`specs/002-campaign-run-selection/clarification.md` and
`specs/003-selection-visual/clarification.md`. Each decision is recorded here and
reflected in the corresponding functional or visual spec. No campaign-specific rule
and no new dependency is introduced.

| ID | Triage items | Decision | Rationale |
|---|---|---|---|
| D-01 | 001 §1.2 | Order the campaign grid by `campaignId` ascending. | `campaignId` is static, assigned when a campaign is defined, and encodes release order; no `releaseDate` field exists in the data contract. |
| D-02 | 001 §1.3, §3.1 | The card description is optional static UI metadata (European Spanish, maximum 160 characters). When missing or empty it is omitted; the campaign is never hidden. | Avoids inventing content in the external `.sources` data while preserving the card layout. |
| D-03 | 001 §3.3, 002 §3.3, 003 §3.3 | Show skeleton placeholders while the campaign catalog or the run list loads; keep the existing retry error states. | Gives a single loading behavior for all three screens without an unspecified spinner design. |
| D-04 | 001 §3.4 | No router is introduced: a refresh returns to campaign selection and URL deep links are out of scope. | Navigation state is ephemeral; all user data already persists in IndexedDB. |
| D-05 | 001 §4.3 | Automated tests cover catalog loading and ordering; the responsive grid is verified by manual demo. | Tests target logic and data flows; visual layout is verified manually. |
| D-06 | 002 §1.1 | The run card displays `campaignDifficulty`, the immutable campaign-level value. | `scenarioDifficulty` belongs to scenario gameplay and is not part of common run data. |
| D-07 | 002 §1.3 | The sort field `date` means `startDate`. | `endDate` is null until a run finishes and cannot order active runs. |
| D-08 | 002 §1.4 | Default sort direction is descending by the selected field. | The most recently started run is the likely one to continue. |
| D-09 | 002 §1.5 | The empty state shows both the invitation message and the `Nueva partida` button, as defined by Spec 003 RV-12. | The visual contract is more specific than Spec 002 RF-8. |
| D-10 | 002 §3.2 | After deleting the last run, the screen stays on run selection and shows the empty state. | Avoids an implicit navigation rule; the empty state is already defined. |
| D-11 | 002 §3.5 | No runtime detection of backup existence is performed; the generic deletion warning is kept as written. | Detection would require a new mechanism outside the current scope. |
| D-12 | 003 §1.3 | An aspect chip is a colored pill bearing the Spanish aspect name; players without an assigned aspect show no chip. | Uses the official aspect colors already defined in RV-11 without inventing a placeholder label. |
| D-13 | 003 §1.4, §2.1 | Only the `Entrar` button navigates; the card body and the duplicate/delete buttons never do. | Removes the nested-click ambiguity while keeping the "direct to game" entry behavior. |
| D-14 | 003 §1.5 | Visible text meets WCAG 2.1 AA: 4.5:1 for normal text and 3:1 for large text. | Replaces the subjective "sufficient contrast" criterion with a measurable one. |
| D-15 | 003 §2.2 | Sort controls appear in a toolbar above the single-column run list, using the base theme `select` and `btn` components. | Keeps the visual spec aligned with Spec 002 RF-6/RF-7 without new components. |
| D-16 | 003 §3.2 | When a campaign has no `visual_spec.md`, the watermark is omitted and only neutral tokens apply. | A campaign without a visual identity has no signature to display. |
| D-17 | 003 §3.4 | Many runs are shown with simple vertical scroll; no pagination or infinite loading. | Proportional to the expected number of runs per campaign. |
| D-18 | 003 §3.5 | Under `prefers-reduced-motion`, entrance and transition animations are disabled; instant focus and state changes remain. | Defines the previously vague "essential transitions". |
