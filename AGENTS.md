# AGENTS.md

## Project

Marvel Champions LCG Campaign Tracker — a web application for recording and managing campaign runs and scenario progress.

### Stack

- TypeScript + React + Vite.
- Tailwind CSS for UI. [PLANNED — not yet installed]
- React Hook Form for forms. [PLANNED — not yet installed]
- Dexie for local IndexedDB persistence. [PLANNED — not yet installed]
- JSON for complete data export/import.
- Use modern, stable versions of the selected technologies.
- Install npm dependencies only when strictly necessary.

### Commands

- `npm run dev` — start dev server.
- `npm run build` — type-check + production build (`tsc -b && vite build`).
- `npm run lint` — ESLint.
- `npm run preview` — preview production build locally.

### Architecture

- Use a feature-based architecture.
- Separate business/domain logic from UI.
- Isolate persistence behind a dedicated Dexie/data-access layer.
- Keep the architecture simple and proportional to the project.
- Avoid unnecessary abstractions, dependencies, or over-engineering.
- The application must be responsive and optimized for mobile use.
- Support offline/PWA usage when technically practical.

### Domain

- `Campaign` is a static campaign definition containing its story and scenarios.
- `Scenario` is a static scenario definition belonging to a Campaign.
- `Campaign Run` is a user's concrete playthrough of a Campaign.
- A Campaign can have unlimited Campaign Runs.
- A Campaign Run belongs to exactly one Campaign.
- Campaign and Scenario definitions are static; user data is stored in Campaign Runs.
- Scenario data and behavior are campaign-specific and must not be generalized without explicit requirements.

### Campaign Run

Common Campaign Run data is limited to:
- Identification.
- Status.
- Dates.
- Players.
- Campaign difficulty.

Player count is 1–4 and cannot be changed after creation.
Player names are entered for each new Campaign Run.
Players keep the same hero throughout the Campaign Run.
As currently defined, aspects may change between scenarios in Normal difficulty but not in Expert difficulty.

Campaign Run statuses:
- `In Progress`
- `Completed`
- `Abandoned`

New runs start as `In Progress`.
`Completed` is determined automatically according to campaign-specific rules.
`Abandoned` is an explicit user action.

### Creation and management

- A Campaign Run is persisted only after all required creation data has been completed and validated.
- Creation can be cancelled at any time without creating a persistent run.
- Start date defaults to the current date but is editable.
- Existing runs can be continued, duplicated, abandoned, or deleted.
- Duplicating creates a new independent run with a new ID and the current date as its start date.
- Deletion requires confirmation and warns that recovery is only possible from a backup.

### Persistence

- Persist user changes immediately; do not rely on a generic Save button.
- Handle persistence failures explicitly and retry transient failures automatically.
- Never report data as saved when persistence has failed.
- Support synchronization between multiple browser tabs/windows using appropriate modern browser mechanisms.
- Preserve user data during schema evolution through Dexie migrations.

### Backup and import

- Export contains all persisted user data.
- Backup files use a versioned JSON format independent from Dexie's internal schema.
- Import is non-destructive and merges data by Campaign Run ID.
- Existing local Campaign Run IDs are ignored during import.
- New Campaign Run IDs are imported.
- Local runs not present in the import remain untouched.
- Import must validate the backup before modifying local data.

### Sources and specifications

- `.sources/campaigns/` holds Spanish-language campaign sheet PDFs and images (the physical sheets) — treat these as the source of truth for campaign rules.
- `specs/campaigns/` contains the extracted campaign specifications (`{NNN}-{name}/spec.md`) derived from those sheets.
- `specs/` is created per-feature as part of the "spec before code" workflow.
- Campaign-specific specifications define structure, interactions, scenario data, and campaign-specific rules.
- Maintain the relationship: `.sources (sheets) → specs (extracted rules) → implementation`.
- Never invent or silently reinterpret campaign rules.
- If `.sources` and specifications conflict or contain an ambiguity, ask the developer.
- The developer has final authority unless explicit autonomy has been granted.

### Testing

- Framework: Vitest + React Testing Library.
- `npm run test` — watch mode during development.
- `npm run test:ci` — single run for CI/verification.
- Test business logic and data-access (Dexie) layer with unit tests.
- Integration tests for critical flows (campaign run creation, persistence, import/export).
- Visual components are verified manually, not with snapshot tests.
- Co-locate test files next to their source: `foo.ts` → `foo.test.ts`.

### Agent rules

- Read and follow `docs/constitution.md` — non-negotiable project principles.
- Use full autonomy for local, reversible implementation decisions.
- Ask before changing business rules, persisted data semantics, architecture, campaign behavior, or adding significant dependencies.
- Read only the specifications relevant to the current task.
- Check existing code and conventions before introducing new patterns.
- Keep changes focused and avoid unrelated modifications.
- Prefer simple, maintainable, reversible solutions.
- Run the project's configured validation commands before considering a task complete.
