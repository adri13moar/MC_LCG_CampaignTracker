# Constitution

1. **Stack simplicity.** Use only TypeScript, Vite, and native CSS (CSS custom properties, no framework). No new dependency without justification and approval.
2. **Spec before code.** Every feature starts with a written spec in `specs/`. Code that lacks a spec is not merged.
3. **Logic separate from UI.** Business rules live outside components. Components render state; they don't decide it.
4. **Test what matters.** Business logic and data flows must have tests. Visual components are verified manually.
5. **Offline-first persistence.** Data lives in IndexedDB. No backend calls for core features. Export/import uses JSON.
6. **Language.** The project speaks two languages and never mixes them in the same artefact.
   - **English is mandatory for every technical development document and for all code.**
     Documents: `AGENTS.md`, `docs/`, every `specs/**` file (`spec.md`, `data_spec.md`,
     `visual_spec.md`, `clarification.md`, plan files, trackers such as `pending.md` and
     `clarification-campaigns.md`) and the skill definitions and templates under
     `.agents/skills/`. Code: identifiers, types, comments, commit messages, test names
     and file names. Vendored third-party skills keep their upstream language.
   - **European Spanish is mandatory for everything the player reads**: UI labels, buttons,
     validation and error messages, and the campaign, scenario and card names transcribed
     in `.sources/data/*.json`. Those JSON files are source data, not prose — their values
     are never translated.
   - Inside an English document, a Spanish value is legitimate only as a preserved data
     value (a quoted UI label, card name, status label, or campaign/scenario title) and
     must be wrapped in quotes or backticks so the language checker can distinguish it
     from untranslated prose.
   - **English is the working language of development.** Spanish is reserved for the
     final conversation with the developer.
   - `npm run lint:lang` enforces the document rule; see `AGENTS.md` → `## Language` for
     the operative rules.
