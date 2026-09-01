# Constitution

1. **Stack simplicity.** Use only React, TypeScript, Vite, and Tailwind. No new dependency without justification and approval.
2. **Spec before code.** Every feature starts with a written spec in `docs/`. Code that lacks a spec is not merged.
3. **Logic separate from UI.** Business rules live outside components. Components render state; they don't decide it.
4. **Test what matters.** Business logic and data flows must have tests. Visual components are verified manually.
5. **Offline-first persistence.** Data lives in IndexedDB. No backend calls for core features. Export/import uses JSON.
6. **English everywhere.** All code, comments, specs, and user-facing messages are written in English.
