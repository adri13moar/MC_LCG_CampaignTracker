# AGENTS.md

## Project

Marvel Champions LCG Campaign Tracker — local-first, offline-capable web app for recording campaign runs and scenario progress.

## Language

- **English:** All chat replies, reasoning, code (identifiers, types, comments, tests, commits, filenames), and technical docs (`AGENTS.md`, `specs/`, `.agents/skills/`).
- **European Spanish:** Player-facing UI labels, buttons, validation/error messages, and card/campaign/scenario names transcribed in `.sources/data/*.json` (never translate those JSON values).
- Inside English docs, wrap legitimate Spanish UI/data values in quotes or backticks so `npm run lint:lang` distinguishes them from untranslated prose.

## Core Principles & On-Demand References

- **Mandatory:** Read and follow `.specify/memory/constitution.md` (architecture fidelity, strict TypeScript, test-first TDD, justified dependencies only, spec before code, proportional SOLID).
- **Domain rules (read only when working on runs, persistence, or backup):** `.specify/memory/domain-rules.md`
- **WSL / Chrome DevTools MCP setup (read only when configuring or running browser MCP):** `.specify/memory/environment-wsl.md`
- **Sources → specs → code:** `.sources/data/campaigns/{NNN}-{name}/` (English PDFs = rule truth; Spanish sheets = conflict reference; `001` English PDF and `005`/`006` sheets are image-only; `010` is low-res) → `specs/campaigns/{NNN}-{name}/spec.md` → `src/features/campaign-NNN/` (`domain/`, `ui/`, `data/`). Never invent or silently reinterpret campaign rules; ask on conflicts.

## Stack & Commands

- **Stack:** TypeScript + Vite (no UI framework), native CSS with custom properties, native IndexedDB, versioned JSON backup/import, Vitest + jsdom (`foo.ts` → `foo.test.ts`).
- **Tests:** Always run `npm run test:ci` for verification (`npm run test` is watch mode and will hang non-interactive agents).
- **Build & lint:** `npm run build` (`tsc -b && vite build`), `npm run lint`.
- **Docs verification:** `npm run verify:docs` (runs `lint:lang`, `lint:specs`, `lint:tokens`, `lint:data`, `spec:index --check`).
- **Other:** `npm run dev`, `npm run preview`, `npm run spec:index`.

## MCP Usage

- **Context7:** Browser platform APIs and approved tooling (`TypeScript`, `Vite`, `Vitest`, `ESLint`) only. Never send `.sources/` rules, `specs/campaigns/` contracts, or user Campaign Run data to remote MCP services.
- **Chrome DevTools MCP:** Local dev server only, with isolated profile and telemetry disabled.

## Branching

- Create one branch per feature from `main` before writing its spec, plan, or code (e.g., `026-solid-architecture`). Do not mix unrelated changes.

## Agent Rules & SDD Phase Routing

| Phase | Command / Skill | Agent |
|---|---|---|
| Brainstorm & specify | `/speckit.specify`, spec-generator skills | `plan` |
| Plan, tasks, consistency | `/speckit.plan`, `/speckit.tasks`, `/speckit.analyze`, `/speckit.converge` | `architect` |
| Implement | `/speckit.implement` | `build` (`@test` → `@make`, `@debugger` on failure; at close: optional `@refactor` → `@reviewer` → `@docs`) |
| Documentation closure | `@docs` (run `npm run verify:docs`) | `build` |

- Customize spec-kit templates only via `.specify/templates/overrides/`; do not edit `.specify/templates/*.md`.
- Use `/speckit.clarify` for ambiguity before planning and `/speckit.analyze` for cross-artifact checks. Use the `clarification` skill only for periodic non-normative QA audits producing `clarification.md`.
- Read only the specs relevant to the current task. Use full autonomy for local, reversible choices; ask before changing business rules, persisted data semantics, architecture, campaign behavior, or dependencies.
- Visual components are verified manually (no snapshot tests). Run required validation commands before declaring work complete.