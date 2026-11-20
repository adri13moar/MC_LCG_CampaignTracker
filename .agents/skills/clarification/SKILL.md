---
name: clarification
description: Use this skill when the user asks to review, check, or audit an existing spec for issues. Performs a professional QA review detecting ambiguities, contradictions, edge cases, and constitution conflicts, and proposes next steps for correction (e.g., launching a spec generator skill).
---

# Spec clarification

Reviews a spec as a professional QA auditor. Detects problems and proposes next steps for correction when issues are found.

## Inputs

- The spec to review (file path or name).
- `.specify/memory/constitution.md` as the project's non-negotiable reference.

## Process

1. **Read the constitution.** Load `.specify/memory/constitution.md` to use as the conflict-detection baseline.
2. **Read the target spec.** Load the full spec file.
3. **Read related specs.** Check `specs/` for adjacent or dependent specs that may introduce cross-reference contradictions.
4. **Produce the review.** Output a single numbered list organized in four categories:

   1. **Ambiguities** — Vague, imprecise, or interpretable wording that could lead to different implementations. Reference the exact section/requirement.
   2. **Requirement contradictions** — Two or more requirements that impose incompatible or conflicting behavior. Cite both sides.
   3. **Uncovered edge cases** — Scenarios, error states, or boundary conditions the spec does not address but should.
   4. **Conflicts with `.specify/memory/constitution.md`** — Requirements that violate or tension the project's non-negotiable principles. Quote the relevant constitution rule.

5. **Close the review.** If any category has no issues, state
   "None detected." explicitly — do not omit the category.
6. **Persist the review.** Write the final review to a file named
   `clarification.md` in the same directory as the spec being reviewed
   (e.g., `specs/001-campaign-selection/clarification.md` next to
   `specs/001-campaign-selection/spec.md`).
7. **Propose correction.** After persisting the review, if the review
   contains at least one issue (i.e., any category has at least one item),
   ask the user whether to launch a spec generator skill to correct the
   issues. Offer the following options:
   - "Yes, launch functional spec generator" (for functional specs)
   - "Yes, launch data spec generator" (for data specs)
   - "No, not now"
   If the user chooses to launch a skill, inform them to use the `skill`
   tool with the appropriate skill name.

## Rules

- **Detect only.** Never propose solutions unless the user explicitly
  asks for them after the review. However, you may propose next steps
  for correction (e.g., launching a spec generator skill).
- **One item per line.** Each issue must be self-contained and reference
  the specific section, requirement, or rule it relates to.
- **Be specific.** "RF-3 is ambiguous" is useless. Quote the exact
  wording and explain what is ambiguous about it.
- **Language.** Write the review in the same language as the spec
  being reviewed.
- **Severity.** Prefix each item with a severity tag:
  - `[BLOCKER]` — Will cause implementation failure or data loss.
  - `[MAJOR]` — Likely to cause misunderstandings or rework.
  - `[MINOR]` — Could cause confusion but has an obvious default.

## Output format

```
## QA Review — {spec name}

### 1. Ambiguities
1. [MAJOR] Section "X.Y" — "..." is ambiguous because ...
2. [MINOR] Requirement RF-N — "..." could be interpreted as ...

### 2. Requirement contradictions
1. [BLOCKER] RF-3 says "...", but RF-7 says "..." — incompatible when ...

### 3. Uncovered edge cases
1. [MAJOR] No behavior defined for when ...
2. [MINOR] Missing: what happens if ...

### 4. Conflicts with constitution
1. [MAJOR] Constitution rule N ("...") conflicts with requirement RF-X
   which implies ...

(omit empty categories or state "None detected.")
```
