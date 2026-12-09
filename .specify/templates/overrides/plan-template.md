# Implementation Plan — Spec NNN

<!-- Canonical project shape: preserve the six numbered headings. The upstream
     "Technical Context" and "Constitution Check" belong in section 1 as
     subsections, and section 6 is optional for small features. -->

## 1. Technical approach

### Technical context

[Runtime, language, dependencies, storage, testing and the constraints that shape the design. Mark unresolved points as `NEEDS CLARIFICATION`.]

### Constitution check

[Gate result against `.specify/memory/constitution.md`: architecture fidelity, strict typing, test-first evidence, justified dependencies, specification before code and language discipline. State `PASS`, or list the exception approved and recorded in the spec.]

1. [Ordered design decision and the requirement it satisfies.]
2. [Ordered design decision and the requirement it satisfies.]

## 2. File layout

- `path/to/file.ts` — [responsibility.]
- `path/to/file.test.ts` — [behavior covered.]

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the implementation. Tasks are tracked in `tasks.md`.

### Block 1 — [Theme]

- Test [behavior].
- Implement [module].

### Block 2 — [Theme]

- Test [behavior].
- Implement [module].

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-NN | [Decision and its effect.] |

## 5. Risks and mitigations

- **[Risk].** [Mitigation and the invariant that keeps it safe.]

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new suites and the affected existing ones.
- [Manual browser checks required by `tasks.md`.]
