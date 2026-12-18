# AGENTS.md

## Project

Marvel Champions LCG Campaign Tracker — a web application for recording and managing campaign runs and scenario progress.

## Language

Two languages, two purposes, no overlap.

- **All technical development documents are written in English.** This includes every markdown artefact: `spec.md`, `data_spec.md`, `visual_spec.md`, `clarification.md`, trackers (`clarification-campaigns.md`), plan files, `AGENTS.md`, and the skill definitions and templates under `.agents/skills/` (except vendored third-party skills, which stay in their upstream language).
- **All code is written in English**: identifiers, types, comments, commit messages, test names, and file names.
- **Everything the player reads is written in European Spanish**: UI labels, buttons, validation messages, error text, and the campaign/scenario/card names sourced from `.sources/data/*.json` (those JSON files are transcribed source data, not prose — never translate their values).
- Inside an English document, a Spanish value is only legitimate when it is a preserved data value: a quoted UI label, a card name, a status label, or a campaign/scenario title. Wrap it in quotes or backticks so the language checker can tell it apart from untranslated prose.
- **English is the working language of development.** Reason, plan, and discuss in English; write files, identifiers, and documentation in English.
- **Spanish is reserved for the interface labels and tex.** Do not write Spanish into any file, and do not answer in Spanish.
- `npm run lint:lang` enforces the document rule. Run it before considering a documentation task complete.

### Stack

- TypeScript + Vite (no framework).
- Native CSS with custom properties for theming (no Tailwind, no CSS-in-JS).
- Native IndexedDB for local persistence behind a dedicated data-access layer (no external persistence library).
- JSON for complete data export/import.
- Use modern, stable versions of the selected technologies.
- Install npm dependencies only when strictly necessary.

### Commands

- `npm run dev` — start dev server.
- `npm run build` — type-check + production build (`tsc -b && vite build`).
- `npm run lint` — ESLint.
- `npm run lint:lang` — check that technical documents contain no untranslated Spanish prose.
- `npm run lint:specs` — check campaign/feature specification structure, references and decisions.
- `npm run lint:tokens` — check that runtime CSS uses only declared design tokens.
- `npm run lint:data` — validate the `campaignData.json` source shapes.
- `npm run spec:index` — regenerate the campaign index tables and implementation status.
- `npm run verify:docs` — run every documentation check (`lint:lang`, `lint:specs`, `lint:tokens`, `lint:data`, `spec:index --check`).
- `npm run preview` — preview production build locally.

### Architecture

- Use a feature-based architecture.
- Separate business/domain logic from UI.
- Isolate persistence behind a dedicated data-access layer built on platform APIs.
- Keep the architecture simple and proportional to the project.
- Avoid unnecessary abstractions, dependencies, or over-engineering.
- The application must be responsive and optimized for mobile use.
- Support offline/PWA usage when technically practical.

### SOLID principles

These principles are mandatory for every new or modified module. Apply them proportionally: each abstraction or extension point must serve current code, not hypothetical future code.

- **Single Responsibility (S):** A module has one reason to change. Keep campaign rules in `domain/`, rendering in `ui/`, and storage in `data/`. Do not mix rule evaluation, persistence, message catalogues, and DOM rendering in one module. Split modules that combine these responsibilities.
- **Open/Closed (O):** Shared code must not branch on campaign identifiers or duplicate the list of campaigns. Add or change campaign behavior in that campaign's feature module and register it through the shared campaign registry; shared engines look up the registry entry instead of adding `if` or `switch` arms.
- **Liskov Substitution (L):** Implementations of a shared contract (repository, scenario policy, campaign validator, initializer, section, mutation result) must honour the same return shape and failure semantics. Unknown or unsupported campaign identifiers fail explicitly; never silently substitute another campaign's policy, validator, or behavior.
- **Interface Segregation (I):** Prefer narrow, consumer-specific ports over one shared type that carries every campaign's fields or options. Campaign-specific creation options and state belong to the owning campaign's descriptor; shared inputs keep only common data plus an options bag owned by the campaign descriptor.
- **Dependency Inversion (D):** Domain modules must not import UI modules, persistence implementations, or browser storage APIs; UI and data depend on domain contracts. Static campaign catalogue modules remain data assets and may be imported by domain rules. Browser APIs, storage, clock, randomness, and catalog lookups that vary per test are injected as ports so tests stay deterministic. Campaign domain rules return the next state; the orchestrator or data layer persists it.

Concrete rules derived from these principles:

- A campaign-specific behavior lives under `src/features/campaign-NNN/` and is exposed through the campaign registry; shared features never import campaign internals directly to branch on behavior.
- Campaign-specific state mutations are pure functions returning the next run; never call `repository.put` from a campaign `domain/` module.
- Shared registries and lookup functions cover every active campaign explicitly. A missing entry must be detectable by a test and must fail or return `undefined`, not fall back to another campaign's rules.
- Existing campaigns with the same shared contract must be tested together on the contract's invariants so divergence is caught at test time.
- When a refactor introduces a new shared contract, its tests must cover at least two campaigns plus an unknown campaign identifier.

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
Aspects may change between scenarios in all difficulties (rulebook; confirmed by developer decision 2026-09-18).

Campaign Run statuses:
- `In Progress`
- `Completed`
- `Abandoned`
- `LOST`

Newly created runs start as `In Progress`. Duplicated runs preserve the source run's status and all other data; only the ID and start date change (developer decision 2026-09-20).
`Completed` is determined automatically according to campaign-specific rules.
`Abandoned` is an explicit user action.
`LOST` is determined automatically according to campaign-specific rules (only campaigns whose rules define a losing campaign state).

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
- Preserve user data during schema evolution through versioned IndexedDB upgrade transactions.

### Backup and import

- Export contains all persisted user data.
- Backup files use a versioned JSON format independent from the internal storage schema.
- Import is non-destructive and merges data by Campaign Run ID.
- Existing local Campaign Run IDs are ignored during import.
- New Campaign Run IDs are imported.
- Local runs not present in the import remain untouched.
- Import must validate the backup before modifying local data.

### MCP usage

- Use Context7 only for current documentation of browser platform APIs and approved development tooling (`TypeScript`, `Vite`, `Vitest`, `ESLint`). Never send campaign rule text from `.sources/`, campaign contracts from `specs/campaigns/`, or Campaign Run user data to remote MCP services.
- Use Chrome DevTools MCP only against the local development server for verification of persistence, offline/PWA behavior, service worker caching and multi-tab synchronization. Its isolated profile and disabled telemetry, CrUX trace submission and npm update checks must remain configured.
- When the host provides no system Node.js or Chrome (for example WSL), `.opencode/opencode.jsonc` expects a user-space layout under `$HOME/.local`: Node.js LTS linked into `~/.local/bin`, Chrome for Testing at `~/.local/chrome-for-testing/chrome-linux64/chrome`, and the `libnss3`, `libnspr4`, and `libasound2t64` libraries extracted under `~/.local/chromedeps`. The configuration passes `--headless`, `--executablePath`, and `LD_LIBRARY_PATH` for that layout.

### Sources and specifications

- `.sources/data/campaigns/{NNN}-{name}/` holds the versioned campaign inputs: the JSON transcriptions used by the implementation **and** the PDFs/images they are derived from (English rulebooks and campaign logs, Spanish campaign sheets). Treat the English PDFs as the citable source of truth for campaign rules, and the Spanish sheets as the authoritative physical reference for rule conflicts. The `001` English rulebook and the `005`/`006` campaign sheets are image-only; the `010` sheet is a low-resolution thumbnail.
- The original external `.sources/campaigns/` publication tree (whose filenames may use the publication slug) is not part of this repository. `data_spec.md` source lines cite the in-repo copies and keep the publication filename in parentheses.
- `specs/campaigns/` contains the extracted campaign specifications (`{NNN}-{name}/spec.md`) derived from those sources.
- `specs/` is created per-feature as part of the "spec before code" workflow.
- Campaign-specific specifications define structure, interactions, scenario data, and campaign-specific rules.
- Maintain the relationship: `.sources (sheets) → specs (extracted rules) → implementation`.
- Never invent or silently reinterpret campaign rules.
- If `.sources` and specifications conflict or contain an ambiguity, ask the developer.
- The developer has final authority unless explicit autonomy has been granted.

### Testing

- Framework: Vitest + jsdom.
- `npm run test` — watch mode during development.
- `npm run test:ci` — single run for CI/verification.
- Test business logic and the data-access layer with unit tests.
- Integration tests for critical flows (campaign run creation, persistence, schema evolution, import/export, multi-tab synchronization).
- Visual components are verified manually, not with snapshot tests.
- Co-locate test files next to their source: `foo.ts` → `foo.test.ts`.

### Branching

- Every feature implementation gets its own branch created from `main` before writing the feature spec, plan, or code.
- Name the branch after the feature spec, for example `026-solid-architecture`.
- Keep one feature per branch; do not mix unrelated refactors, fixes, or documentation changes.
- Merge or delete the branch according to the repository workflow once the feature is complete and its validation commands pass.

### Agent rules

**SDD phase ↔ agent.** `/speckit.*` commands run in the current agent, so select the right one:

| Phase | Command or skill | Agent |
|---|---|---|
| Brainstorm and specify | `/speckit.specify`, spec-generator skills | `plan` |
| Plan, tasks, consistency | `/speckit.plan`, `/speckit.tasks`, `/speckit.analyze`, `/speckit.converge` | `architect` |
| Implement | `/speckit.implement` | `build`, delegating to `@test` → `@make` → `@refactor` → `@reviewer` → `@docs` |
| Documentation closure | `@docs` | `build` |

- Read and follow `.specify/memory/constitution.md` — non-negotiable project principles.
- Customize spec-kit templates through `.specify/templates/overrides/`; `.specify/templates/*.md` are managed by Specify and must not be edited.
- Subagents follow the `## Language` rule above: files in English, Spanish only for player-facing text. A subagent that writes Spanish prose into `specs/` or `docs/` fails `npm run lint:lang`.
- Read and follow the `## Language` section above — English documents and code, Spanish only for the user-visible layer and the final report.
- Use full autonomy for local, reversible implementation decisions.
- Ask before changing business rules, persisted data semantics, architecture, campaign behavior, or adding significant dependencies.
- Read only the specifications relevant to the current task.
- Use `/speckit.clarify` for unresolved ambiguity in the active spec before planning, and `/speckit.analyze` for cross-artifact consistency checks. Use the `clarification` skill only for periodic non-normative QA audits that produce `clarification.md`; do not run overlapping audits on the same spec in one session.
- Check existing code and conventions before introducing new patterns.
- Keep changes focused and avoid unrelated modifications.
- Prefer simple, maintainable, reversible solutions.
- Run the project's configured validation commands before considering a task complete.
