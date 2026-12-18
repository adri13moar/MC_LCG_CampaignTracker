**English** | [Español](./README.es.md)

# Marvel Champions LCG Campaign Tracker

A local-first, installable offline web app (PWA) for tracking *Marvel Champions: The Card Game* campaign runs from the first scenario to the end. The application interface is in European Spanish. In the UI the app is named `Rastreador de Campañas de Marvel Champions` (manifest short name: `Rastreador MC`).

No account, no server, no telemetry — all data stays in the browser.

## Features

### Campaigns and runs

- 9 campaigns implemented end-to-end: `001`–`008` and `010`, each with its ordered scenarios, dedicated campaign-rule panels and run detail.
- The main menu has the root trail `Inicio` and four entries: `Mis partidas`, `Estadísticas`, `Campañas` and `Copia de seguridad`.

### Creating a run

From `Nueva partida`, a run captures:

- Start date, defaulting to today and editable.
- Player count from 1 to 4 and a name for each player.
- Unique heroes selected from the bundled hero catalog.
- Aspects: `Liderazgo`, `Justicia`, `Protección`, `Agresividad` and `Masacrismo`.
- Campaign difficulty and scenario difficulty (`Normal` or `Experto`).

Creation data is validated before persistence. A run is persisted only when valid; cancelling discards everything.

### Run tracking

- Scenario tracking per campaign, with dedicated campaign-rule panels and run detail.
- In campaigns `001`–`008`, marking a scenario as `Superado` opens a success modal that saves the options and result in one write; campaign `010` keeps its own scenario grid.
- After success, summaries are read-only; the result can be reverted to edit it again.
- Aspects can be changed between scenarios in all difficulties, and the run detail includes optional `Notas de campaña`.
- In Expert runs of campaigns `001`–`008`, confirming a successful scenario records each player's ending HP, shown on the scenario card after success.
- Campaign-specific rules are supported, such as reputation, tokens, attempts or side missions depending on the campaign.

### Run lifecycle and statuses

Runs can be `En curso`, `Completada`, `Abandonada` or `Derrotada`.

- Enter a run, duplicate it, abandon it or delete it.
- Duplicating creates a new run with a new ID and today's start date; all other data, including status, is copied.
- Abandoning and deleting require confirmation; deletion warns that recovery is only possible from a backup.
- Completion and loss are determined automatically by campaign rules. `Derrotada` only exists for campaigns whose rules define a losing state.

### `Mis partidas`

- Lists all runs across campaigns, newest start date first.
- Cards show campaign, status, date, players, heroes, aspects, difficulty and completed/total scenarios.
- Filters behind `Filtros`: `Campaña`, `Jugadores`, `Estado` and `Aspecto`, with `Limpiar filtros` to reset them.

### `Estadísticas`

- Read-only all-history dashboard.
- Global totals: runs by status, campaigns started/completed and completion rate.
- Per-campaign status table; player-count, hero, aspect and difficulty distributions; and the 5 latest runs.
- No filters or charts.

### `Campañas`

- Campaign catalog with cover art and each campaign's run list.

### `Copia de seguridad`

- `Exportar` downloads one JSON file named `marvel-champions-backup-YYYY-MM-DD.json`, using the native save dialog, share sheet or download when available.
- `Importar` validates the backup before modifying local data and shows a preview with counts for `importadas`, `ignoradas` and `descartadas`, followed by `Confirmar importación` and `Cancelar`.
- Import merges by Campaign Run ID: existing local IDs are ignored, local runs absent from the backup remain untouched, and invalid or unknown-campaign runs are discarded.

### Offline use and updates

- Installable via the browser's native install prompt (standalone display).
- Works offline and synchronizes between multiple browser tabs.
- An explicit update prompt reads `Hay una nueva versión disponible. ¿Actualizar ahora?` with `Actualizar` and `Ahora no`.
- The service worker is only registered in production builds (`npm run build` + `npm run preview`, or a deployed static build), not in the dev server.

### Persistence and privacy

- Runs are stored locally in native IndexedDB behind a dedicated data-access layer.
- Changes persist immediately; there is no global Save button.
- Persistence failures are explicit and transient failures are retried automatically. Data is never reported as saved when persistence has failed.
- Clearing browser site data deletes runs — export a backup first.

## Supported campaigns

| ID | Campaign | Spanish title shown on screen |
|---|---|---|
| `001` | The Rise of Red Skull | `La Tiranía de Cráneo Rojo` |
| `002` | Galaxy's Most Wanted | `Los Más Buscados de la Galaxia` |
| `003` | The Mad Titan's Shadow | `La Sombra del Titán Loco` |
| `004` | Sinister Motives | `Motivos Siniestros` |
| `005` | Mutant Genesis | `Génesis Mutante` |
| `006` | Next Evolution | `Próxima Evolución` |
| `007` | The Age of Apocalypse | `La Era de Apocalipsis` |
| `008` | Agents of S.H.I.E.L.D. | `Agentes de S.H.I.E.L.D.` |
| `010` | Fear No Evil | `No temeré ningún mal` |

Not implemented:

- `009` Civil War — out of scope, grouped with `102`.
- `101` Mojo Mania — blocked by source availability.
- `102` Synthezoid Smackdown — out of scope, grouped with `009`.

## Tech stack

- TypeScript (strict) + Vite 7, no UI framework.
- Native CSS with custom properties and shared campaign theme tokens.
- Native IndexedDB behind a dedicated data-access layer.
- PWA with a web app manifest and a service worker.
- Vitest + jsdom for tests, ESLint for linting.
- Zero runtime dependencies (only dev dependencies).

## Getting started

### Requirements

- Node.js `^20.19.0 || >=22.12.0`
- npm

### Run locally

```bash
npm install
npm run dev
```

For PWA and offline behavior, use a production build:

```bash
npm run build
npm run preview
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Vitest in watch mode |
| `npm run test:ci` | Single Vitest run |
| `npm run lint` | ESLint |
| `npm run lint:lang` | Check technical docs contain no untranslated Spanish prose |
| `npm run lint:specs` | Check spec structure, references and decisions |
| `npm run lint:tokens` | Check runtime CSS uses only declared design tokens |
| `npm run lint:data` | Validate campaign and player source data shapes |
| `npm run spec:index` | Regenerate campaign index tables |
| `npm run verify:docs` | Run all documentation checks (`lint:lang`, `lint:specs`, `lint:tokens`, `lint:data`, `spec:index --check`) |

## Deployment

`npm run build` produces a static site in `dist/` that can be deployed to any static host at the site root (`/`). No hosted demo is configured in this repository yet.

## Project structure

- `src/features/` — feature-based modules (shared screens such as `main-menu`, `my-runs`, `statistics`, `run-lifecycle`, and one module per implemented campaign, `campaign-001` … `campaign-008` and `campaign-010`, registered through `campaign-registry`)
- `src/pwa/` — manifest data, service-worker registration and update banner
- `public/` — icons, campaign covers and the service worker script
- `specs/` — feature specs and campaign specifications/contracts (index in [`specs/README.md`](./specs/README.md))
- `.sources/data/` — transcribed campaign, hero and aspect source data
- `scripts/` — documentation and data validation scripts
- [`AGENTS.md`](./AGENTS.md) and [`.specify/memory/constitution.md`](./.specify/memory/constitution.md) — development rules and spec-first/TDD workflow

## Development workflow

- Specification-first: every feature and campaign behavior has an accepted spec under `specs/`.
- Test-driven: Vitest tests live next to the source as `foo.test.ts`.
- Technical documents and code are in English; player-facing text is European Spanish.
- Validation before completing work: `npm run build`, `npm run lint`, `npm run test:ci`, `npm run verify:docs`.
- Architecture follows the project constitution: feature-based, SOLID, strict TypeScript, no runtime dependencies.

## Disclaimer

Unofficial fan-made project, not affiliated with or endorsed by Fantasy Flight Games, Marvel, or their licensors. Marvel Champions: The Card Game and related marks belong to their respective owners.
