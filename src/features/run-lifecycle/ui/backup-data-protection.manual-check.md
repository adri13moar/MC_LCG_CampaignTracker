# Manual verification checklist — Data loss prevention (Spec 038)

Scope: the manual checks required by spec 038 (`F038-FR-005`, `F038-FR-013`, SC-007):
status-block layout at 320 CSS px, heading and field semantics, focus and trail behavior on
view entry, a real-browser storage upgrade from schema version 4, and the three protection
states rendered in the browser. Automated suites cover the DOM contract, request policy,
metadata persistence, migration preservation, backup isolation and export/cancel/failure flows.

## Environment

- Fresh local Vite dev server at `http://127.0.0.1:5201` driven through Chrome DevTools MCP
  with the configured headless Chrome for Testing profile. The port `5199` dev server was
  serving stale modules and was not used.
- Each check used a fresh isolated browser context: a first-run context for the empty-store
  flow, a context seeded with a raw storage version 4 database for the upgrade, and separate
  contexts whose Storage API shape was overridden before the application loaded for the
  granted and unavailable states.

## Status block layout and wrapping (320 CSS px)

- [x] At 320 CSS px viewport width the view renders with no horizontal scrolling:
  `document.documentElement.scrollWidth` was `312` and `clientWidth`/`innerWidth` were `320`,
  with `scrollbar-gutter: stable`.
- [x] The `[data-role="backup-status"]` section is a flex column, `x = 16`, width `280`, height
  `151.77` at 320 CSS px, with `border-radius: 8px` and `background-color: rgb(248, 249, 250)`;
  the two field paragraphs wrap the long protection message inside the block.
- [x] With an import preview open at 320 CSS px, `scrollWidth` stayed `312`, the preview
  measured `x = 16`, width `280`, and the direct-child order was actions, status block, hidden
  file input, preview, feedback (indices `1, 2, 3, 4, 5`).
- [x] The status block contains the `h2` `Protección de los datos` and the two field paragraphs
  `[data-field="storage-protection"]` and `[data-field="last-export"]`; its heading computed
  `font-size: 18px` and zero margin.

## Heading, field semantics and screen reader

- [x] The accessibility snapshot exposes `heading "Copia de seguridad" level="1"` and
  `heading "Protección de los datos" level="2"` as static content, followed by the protection
  message and `Última copia de seguridad: nunca` text nodes.
- [x] The status block has no `role="status"`, `role="alert"` or `aria-live` attribute, and
  neither field carries live-region semantics. The only live regions remain the trail
  announcement and the existing `backup-feedback` status paragraph.
- [x] The status block is non-interactive static content; the only controls in the view remain
  `Exportar` and `Importar` (plus the preview actions while a preview is open).

## Focus and trail on view entry

- [x] Activating `Copia de seguridad` from the main menu keeps the trail reading `Inicio`
  followed by the current page `Copia de seguridad` (`aria-current="page"` on the current
  level), and moves focus to the `main` `[data-role="view-content"]` element.
- [x] Opening the view with runs present resolves the protection field asynchronously without
  disturbing focus, the trail or the actions; the status block is inserted before the field
  resolves and the view remains operable.

## Real-browser storage upgrade version 4 → 5

- [x] A raw version 4 database was seeded with two runs (`001-SMPP-LEADERSHIP-001` in
  progress, `001-SMPP-LEADERSHIP-002` completed) and run ID counters
  `001-SMPP-LEADERSHIP: 4` and `002-CAPP-JUSTICE: 2` before the application loaded.
- [x] Opening `Copia de seguridad` upgraded the database in place from version `4` to `5`.
  Both runs and both counters were read back unchanged, the existing `runs` indexes
  `campaignId` and `status` were intact, and the store list became `app-metadata`,
  `run-id-counters`, `runs`. The `app-metadata` store had no record before the backup view
  opened; the open recorded the persistence attempt.

## Real-browser protection states

- [x] Fresh context with zero runs: Chrome reported a secure context with `persisted()` and
  `persist()` available and `navigator.storage.persisted() === false`. Opening `Copia de
  seguridad` showed `El navegador puede borrar los datos si falta espacio en el dispositivo.`,
  `Última copia de seguridad: nunca`, created the version 5 database and left `app-metadata`
  empty because zero runs trigger no request.
- [x] Importing one run in that context issued the automatic persistence request once: the
  feedback read `Importación completada: 1 importadas, 0 ignoradas y 0 descartadas.`, the
  stored `app-metadata` record became `{ "key": "app", "persistenceRequested": true }`, and
  the browser still reported `persisted() === false`, so the visible protection message
  stayed the not-granted text. Reopening the view issued zero further `persist()` calls
  (verified by wrapping `StorageManager.prototype.persist`) and kept the not-granted message.
- [x] With `StorageManager.prototype.persisted` resolving `true` before load (the headless
  Chrome profile declines persistence on its own, so the browser-reported granted result was
  supplied through the same platform API), the view showed `El navegador ha aceptado proteger
  los datos frente al borrado automático.` and no request was issued.
- [x] With the `StorageManager.prototype.persist` method absent before load, the view showed
  `Este navegador no permite solicitar protección adicional.` with no error feedback.
- [x] In all three states the protection message rendered without replacing or blocking the
  heading, trail, actions or last-backup field.

## Notes

- The headless Chrome profile reports `persisted() === false` and returns `false` from
  `persist()`, so the granted state was verified with an API override in the real browser
  while the state-to-message rendering and request gate were observed end to end. Automated
  suites cover each forced outcome deterministically.
- In the headless Chrome profile the native save picker is available and cancelling it
  aborts silently (no feedback, no last-backup update). In browsers or contexts where
  `window.showSaveFilePicker` is unavailable, the standard download fallback shows
  `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` instead of the
  confirmed export message and does not update the last-backup date, because the browser's
  own download dialog cannot report save or cancel (D-188).
