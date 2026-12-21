# Developer Decisions — 2026-12-21 (Feature 036)

This log records the decisions that define feature 036, centring native modal dialogs and scoping them to the active campaign theme. They are incorporated into `specs/036-dialog-theme-centering/spec.md` and its implementation plan.

| ID | Decision | Rationale |
|---|---|---|
| D-179 | Restore modal dialog centring at the base layer in `src/index.css` with a `dialog:modal` rule (`position: fixed; inset: 0; margin: auto`) instead of repeating `margin: auto` in each dialog stylesheet. | The universal `* { margin: 0 }` reset defeats the user-agent centring of every native modal dialog; one base rule covers the three existing dialogs and future ones, while the heal dialog's existing margin declaration stays harmless. |
| D-180 | Open all body-appended native modal dialogs through a shared `openThemedDialog(dialog, campaignId)` helper that applies the existing campaign theme contract to the dialog element itself before appending it to `document.body` and opening it; active campaigns use their own palette and unknown or retired identifiers resolve neutral. | The dialogs live outside the themed screen subtree, so they resolved base `:root` tokens instead of the campaign palette; scoping the dialog element itself lets its surfaces, text, status colours, display font and `::backdrop` follow the campaign through the existing theme contract without campaign-specific branches. |
