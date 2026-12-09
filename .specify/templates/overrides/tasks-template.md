# TDD Tasks — Spec NNN

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

<!-- Canonical project shape: blocks replace the upstream Setup / Foundational /
     User Story phases. Order blocks by dependency and risk, name each block
     after the slice it delivers, and finish with one verification block. -->

## Block 1 — [Theme] (FNNN-FR-001–FNNN-FR-008)

- [ ] T001 `[R]` Test [behavior] in `path/to/file.test.ts`.
- [ ] T002 `[G]` Implement [module] in `path/to/file.ts`.
- [ ] T003 `[R]` Test [behavior] in `path/to/other.test.ts`.
- [ ] T004 `[G]` Implement [module] in `path/to/other.ts`.
- [ ] T005 `[V]` Run the affected suites and confirm no regression.

## Block 2 — [Theme] (FNNN-FR-009–FNNN-FR-016)

- [ ] T006 `[R]` Test [behavior].
- [ ] T007 `[G]` Implement [module].

## Block N — Validation and documentation (FNNN-FR-0NN–FNNN-FR-0NN)

- [ ] TNNN `[V]` Update `specs/README.md` and the decision log, and run `npm run spec:index`.
- [ ] TNNN `[V]` Run `npm run verify:docs`.
- [ ] TNNN `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no runtime dependency, router or second persistence mechanism was introduced.
