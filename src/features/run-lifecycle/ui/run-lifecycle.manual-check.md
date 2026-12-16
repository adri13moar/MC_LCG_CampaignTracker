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

## Copia de seguridad view

- [ ] The main menu shows `Copia de seguridad` as its fourth entry after `Campañas`; activating it opens the view with heading `Copia de seguridad`, trail `Inicio › Copia de seguridad`, focus at the start of the content, and an `Inicio` trail level that returns to the main menu.
- [ ] `Exportar` downloads `marvel-champions-backup-YYYY-MM-DD.json` using today's local calendar date, leaves the view open, and shows `Se ha exportado una copia de seguridad con N partida(s).` with the number of exported runs.
- [ ] Exporting with no persisted runs still downloads a valid file with an empty `runs` array and shows `Se ha exportado una copia de seguridad con 0 partida(s).`.
- [ ] When the browser supports the native save dialog, `Exportar` opens it with suggested filename `marvel-champions-backup-YYYY-MM-DD.json` and JSON type; choosing a path and a different file name writes the backup there and shows the export success message.
- [ ] Cancelling the native save dialog aborts the export silently: no share sheet or download starts and neither success nor error feedback is shown.
- [ ] On mobile browsers without the save dialog, `Exportar` opens the native share sheet with the JSON file, offering installed targets such as Google Drive, OneDrive or the device files app; sharing to a target shows the export success message.
- [ ] Cancelling the share sheet aborts the export silently: no download starts and neither success nor error feedback is shown.
- [ ] When neither the save dialog nor file sharing is available, or a native mechanism fails to open for a non-cancellation reason, export falls back to a standard download with the suggested filename.
- [ ] A write failure after choosing the save destination, or a final delivery failure, shows `No se ha podido exportar la copia de seguridad.` with no success message.
- [ ] `Importar` opens a single-file chooser filtered to JSON files; selecting a valid backup with new, existing, invalid and unknown-campaign runs shows a preview reading `Partidas importadas: X, ignoradas: Y, descartadas: Z.` with the `importadas`, `ignoradas` and `descartadas` terms and the `Confirmar importación` and `Cancelar` actions, without changing local data yet.
- [ ] `Cancelar` dismisses the preview with no completion message and leaves local runs and the ID counter unchanged.
- [ ] Navigating back from the view with a pending preview discards it; reopening the view and local storage show no changes.
- [ ] `Confirmar importación` persists only new runs, leaves existing local runs untouched, updates the ID counter and replaces the preview with `Importación completada: X importadas, Y ignoradas y Z descartadas.` using the confirmation-time counts.
- [ ] Selecting the same backup again after importing previews zero imports, counts every valid run as ignored, and confirmation writes nothing.
- [ ] Selecting a malformed file rejects it without a preview or local changes and shows the exact message: `El archivo de copia de seguridad no contiene JSON válido.`, `El archivo no es una copia de seguridad de Marvel Champions.`, `La versión del archivo de copia de seguridad no es compatible.` or `La estructura del archivo de copia de seguridad no es válida.`.
- [ ] A file that cannot be read shows `No se ha podido leer el archivo de copia de seguridad.`; a failed export shows `No se ha podido exportar la copia de seguridad.` with no success message; a persistence failure while confirming shows `No se ha podido completar la importación.`, keeps the preview for retry and creates no duplicates when confirming again.
- [ ] Selecting the same file a second time after a preview, cancellation or error opens a fresh preview or error; a slower earlier file selection never replaces a newer selection's preview or message.
- [ ] Export and import messages appear in the persistent live status region and remain visible until the next action or navigation.
- [ ] At 320 CSS px width the view, preview, actions and messages render without horizontal scrolling and every action has a touch target of at least 44 × 44 CSS px.
- [ ] Keyboard and screen-reader pass: the `Copia de seguridad` entry, `Exportar`, `Importar`, `Confirmar importación`, `Cancelar` and the `Inicio` trail level are reachable and operable with Enter or Space and a visible focus indicator; the trail and live feedback messages are announced.
