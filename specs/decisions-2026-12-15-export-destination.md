# Developer Decisions — 2026-12-15 (Feature 025 export destination)

This log records the decisions that extend feature 025's export flow with native browser
destination choices. They amend the export requirements of `specs/025-import-export/spec.md`
and are reflected in its plan and tasks.

| ID | Decision | Rationale |
|---|---|---|
| D-116 | When the browser provides a native save file picker (`showSaveFilePicker`), `Exportar` opens it with the suggested backup filename and JSON type so the player can choose the path and file name. Confirming writes the JSON file there; cancelling aborts the export without fallback, success message or error message. | On Chromium desktop this is the only way to let the player pick the folder and file name in the browser UI, while respecting an explicit cancellation. |
| D-117 | When the save file picker is unavailable and the browser supports sharing files through the Web Share API (`navigator.canShare({ files })` and `navigator.share`), `Exportar` opens the native share sheet with the backup JSON file so the player can choose an installed target such as Google Drive, OneDrive or the device files app. Cancelling the share sheet aborts without fallback or feedback; when neither native mechanism is available, the existing download fallback is kept. | Mobile browsers do not expose the save file picker, and the OS share sheet is the platform-standard route to cloud drives and local files without adding cloud provider SDKs or dependencies. |
