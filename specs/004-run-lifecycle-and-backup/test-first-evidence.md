# Test-First Evidence — 004 Run Lifecycle and Backup

This record preserves the RED/GREEN verification sequence required by
Constitution III. Both phases ran in the same working session and their commits
were later squashed into `6fb8bc8`, so the sequence is recorded here rather than
in two separate commits.

## RED phase — before production modules existed

Command: `npm run test:ci`

```text
Test Files  9 failed (9)
Tests       no tests
```

All nine test files failed during import/collection because the production
modules under `src/features/run-lifecycle/` did not exist yet. The RED suite
contained 74 tests across those nine files.

## GREEN phase — after the minimal implementation

Command: `npm run test:ci`

```text
Test Files  9 passed (9)
Tests       74 passed (74)
```

Final verification after the remediation commits (`87bfe94` and `3617555`)
reproduced the same 74/74 result. `npm run build`, `npm run lint` and
`npm run lint:lang` also passed.

## Scope

The automated evidence covers domain rules, the repository seam, schema
evolution, the backup roundtrip and tab synchronization. Visual and interaction
checks are recorded separately in
`src/features/run-lifecycle/ui/run-lifecycle.manual-check.md`.
