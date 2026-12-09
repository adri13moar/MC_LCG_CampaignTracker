---
name: functional-spec-generator
description: Use this skill when the user asks to create, draft, or review a functional specification (WHAT / WHY). It runs a requirements interview and produces a spec.md, choosing the template that matches the feature type.
---

# Functional spec generator

Turns a vague idea into an agreed specification. The spec is the
contract: if something is not in here, it is not implemented.

> This skill is for **functional** specs. **Data** specs (schemas,
> UI mapping, business rules) go in `data-spec-generator`, and **visual**
> ones (identity, tokens, appearance) in `visual-spec-generator`. They all share the
> template approach: `templates/common.md` base + templates derived per feature
> type (`campaign.md`, `menu.md`, `options.md`, ...).

## Process

1. **Read the context.** `.specify/memory/constitution.md` if it exists, and the previous specs
   in `specs/` to respect conventions and not contradict what is already agreed.
2. **Look for a clarification.** Check whether a `clarification.md` exists in the
   spec's destination directory (next to `spec.md`, or in the parent directory
   if the spec does not exist yet). If it exists, extract the questions needed
   from the 4 review categories:
   - Ambiguities → questions to resolve the concrete ambiguity.
   - Contradictions → questions to choose between incompatible alternatives.
   - Edge cases → questions to define uncovered behaviour.
   - Conflicts with the constitution → questions to resolve the tension.
3. **Interview the user.** If a clarification exists:
   - First ask **all** questions derived from the clarification
     (no limit), **ONE at a TIME**, waiting for an answer before the next.
   - Then, if relevant standard questions remain that the clarification does not
     cover, add them (6 extra at most).
   If there is NO clarification:
   - Ask the current standard questions, **ONE at a TIME**, 6 at most.
   Focus on edge cases, error behaviour, and what is out of scope.
   Do not propose technical solutions: if the user asks "how would you do it?",
   redirect to WHAT.
4. **Choose the template according to the feature type.** `templates/` holds the
   `common.md` base and the derived ones (`campaign.md`, `menu.md`, `options.md`, ...).
   Use `common.md` if the type has no template of its own; if it does, start from the
   derived one (which already extends the base). If the type is new and recurring, consider
   adding a new derived template. Campaign documents under
   `specs/campaigns/<NNN>-<name>/` use `campaign.md` and must keep its `spec-meta`
   block with the real three-digit campaign id; feature specs under
   `specs/NNN-<feature>/` never include `spec-meta`.
5. **Choose the number.** Look at `specs/` and use the next free
   three-digit number: `specs/NNN-<name-in-kebab-case>/spec.md`.
6. **Draft** it using the chosen template and **preserve its headings**: feature
   specs use the ten sections of `common.md` (Context and objective → Needs →
   User scenarios and testing → Functional requirements → Key entities → Success
   criteria → Assumptions → Dependencies → Out of scope → Developer decisions);
   campaign documents keep the five sections and the `spec-meta` block of
   `campaign.md`. Acceptance criteria **always in EARS notation**, numbered
   as FR-1, FR-2, … Every requirement must be verifiable: if you cannot think of
   how to check it, it is badly written.
7. **Flag what you do not know** as `[NEEDS CLARIFICATION: concrete question]`.
   Never fill a gap by inventing: a visible gap is information,
   a silent assumption is debt.
8. **Request explicit approval** when finished. Do not move on to the plan or write
   code until you have it.

## Rules

- The spec describes **WHAT** and **WHY**. Including stack, architecture,
  file names, data schemas, algorithms or function signatures is forbidden:
  that goes in the plan.
- **Always** include the "Out of Scope" section. It is what stops the
  feature from growing on its own.
- One requirement, one sentence. If you need an "and" to join two behaviours,
  they are two requirements.
- No unmeasurable adjectives: "fast", "intuitive", "robust" are not
  requirements. Write the threshold or do not write it.
- Language: English (see `AGENTS.md` → `## Language` and `.specify/memory/constitution.md`).

## EARS notation

Five patterns. Pick the matching one, do not mix them:

| Pattern | Form | When |
|---|---|---|
| Ubiquitous | THE SYSTEM SHALL \<response\> | always true |
| Event-driven | WHEN \<trigger\>, THE SYSTEM SHALL \<response\> | responds to something |
| State-driven | WHILE \<state\>, THE SYSTEM SHALL \<response\> | during a condition |
| Optional | WHERE \<feature\>, THE SYSTEM SHALL \<response\> | only if present |
| Unwanted | IF \<condition\>, THEN THE SYSTEM SHALL \<response\> | errors and edge cases |

Well-written example:

> FR-4: IF the name already exists (comparison ignoring case and
> leading/trailing whitespace), THEN THE SYSTEM SHALL not create a duplicate and
> SHALL report the conflict (exit 1).

Badly written, for contrast:

> ~~FR-4: The system must handle duplicates well and be fast.~~
> No EARS pattern, no verifiable criterion, two ideas in one sentence and an
> unmeasurable adjective.

## Reviewing an existing spec

If the user asks for a review instead of a new spec:

1. **Check existence.** If a spec already exists at the destination,
   warn the user and ask whether to rewrite or edit it.
2. **Delegate the deep review** to the `clarification` skill. That skill
   detects ambiguities, contradictions, edge cases and conflicts with the
   constitution, and produces a `clarification.md` next to the spec.
3. **Contribute domain context.** If the review is of a functional spec,
   you can add specific observations about EARS (non-verifiable requirements,
   mixed patterns, unmeasurable adjectives). If it is a data
   spec, about fields with no UI mapping or non-verifiable rules.
