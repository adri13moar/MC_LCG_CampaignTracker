# Manual verification checklist — Run lifecycle and backup

Scope: SC-007 (mobile responsive checklist) and SC-008 (manual demo scenarios).
Automated tests cover domain, persistence, schema evolution, backup and tab sync;
this checklist covers visual and interaction details that need a human judge.

## Mobile viewport (360 px wide)

- [ ] The run list shows campaign name, status badge (`En curso`, `Completada`, `Abandonada`, `Derrotada`), start date and player count without horizontal scrolling.
- [ ] The creation form stacks player sections vertically; every input and button has a touch target of at least 44 × 44 px.
- [ ] The status selector offers only `Abandonar` and the reversion to `En curso`; `Completada` and `Derrotada` never appear as manual options.
- [ ] Confirmation dialogs for `Abandonar` and deletion remain fully visible and scrollable on a small viewport.
- [ ] Export and import result messages are readable and include imported, ignored and discarded counts.

## Manual demo scenarios

- [ ] Create a run with 1 player, a past start date and `NORMAL` difficulty; confirm it is persisted immediately and starts as `En curso`.
- [ ] Cancel a creation flow and verify no run appears in the list.
- [ ] Enter a completed run and verify the view is read-only; reverting to `En curso` re-enables interaction.
- [ ] Duplicate a run and verify a new ID, today's start date and preserved status and player data.
- [ ] Abandon a run with confirmation, then cancel a second abandonment and verify no change.
- [ ] Delete a run after the backup-only recovery warning and verify it disappears.
- [ ] Export all runs, import the same file again and verify zero imported runs.
- [ ] Open two tabs, mutate a run in one tab and verify the other tab reflects the change without a manual reload.
