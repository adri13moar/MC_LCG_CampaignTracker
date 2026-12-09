---
name: data-spec-generator
description: Use this skill when the user asks to create, draft, or review a data specification (data spec: schema + UI mapping + business rules). It runs a requirements interview and produces a data_spec.md, choosing the template that matches the feature type.
---

# Data spec generator

Turns a description of what gets persisted (physical sheet, notes, configuration,
etc.) into an agreed **data** specification: the contract of what is persisted and
how it is displayed. This skill is NOT for functional/UI specs (that is
`functional-spec-generator`) nor for aesthetics (that is `visual-spec-generator`).

> They all share a template approach: `templates/common.md` base + templates derived
> per feature type (`campaign.md`, `menu.md`, `options.md`, ...).
> The content of each template varies (schema + UI mapping + rules in this skill,
> EARS in `functional-spec-generator`, tokens in `visual-spec-generator`).

## Templates

- `templates/common.md` — generic base (TS schema + UI mapping + business rules).
- `templates/campaign.md` — for campaign models (extends
  `specs/campaigns/data_spec.md`, uses campaign prefixes).
- `templates/menu.md` — for menu/navigation data.
- `templates/options.md` — for options/configuration data.

If the feature type has no template of its own, use `common.md`. If the type is new
and recurring, consider adding a new derived template.

Documents under `specs/campaigns/<NNN>-<name>/` must keep the `spec-meta`
comment block from the campaign template with the real three-digit campaign id.
Feature data specs under `specs/NNN-<feature>/` do not carry `spec-meta`.

## Process

1. **Read the context.** `.specify/memory/constitution.md` if it exists, and the previous specs
   in `specs/` to respect conventions and the pattern. If there is an empty previous
   spec that is the destination, use it.
2. **Look for a clarification.** Check whether a `clarification.md` exists in the
   destination directory of the spec (next to `data_spec.md`, or in the parent
   directory if the spec does not exist yet). If it exists, extract the questions
   needed from the 4 review categories:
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
   Focus on: what is persisted, which fields are per-user vs. global, limit values,
   uniqueness/validation rules, and associated UI components.
   Do not invent source rules: if in doubt, ask. Do not propose
   technical solutions; redirect to WHAT if the user asks "how would you do it?".
4. **Choose the template** according to the feature type (see the "Templates" section).
5. **Choose the location.** Follow the project's `specs/` convention
   (e.g. `specs/campaigns/{NNN}-{name}/data_spec.md` for campaigns; use the
   equivalent pattern for other types). Use the next free three-digit number.
6. **Draft** it using the chosen template, **skipping no phase**
   (1. Context → 2. Needs → 3. Requirements → 4. Rules and limits →
   5. Closure). "Requirements" holds the schema, the UI mapping and its tables;
   every field mapped to its UI component.
7. **Flag what you do not know** as `[NEEDS CLARIFICATION: concrete question]`.
   Never fill a gap by inventing it if the rule is not in the source.
8. **Request explicit approval** when finished. Do not move on to the plan or write
   code until you have it.

## Rules

- Technical keys, types and schema names go **in English**. Labels,
  instructions and user-facing localisations go **in European Spanish**.
- Always **separate** the 5 phases of the template; within "Requirements",
  the schema (data) and the UI mapping (component per field); business
  and limit rules in phase 4; criteria and open questions in phase 5.
- Normalised UI mapping tables: `Technical Key | Type | Description | UI Label (ES) | UI Component`.
- Calculated/derived or read-only fields are marked as such in their description.
- Uniqueness, validation and independent-persistence rules go in
  "Business Logic & Business Rules", numbered and verifiable.
- Data depending on a shared domain (e.g. a common base schema) is
  delegated to that schema, not repeated in every feature.
- Writing language: English for identifiers and structure; the document itself in
  English, with source values quoted in their original language when they are
  user-facing data.

## Reviewing an existing spec

If the user asks for a review instead of a new spec:

1. **Check existence.** If a spec already exists at the destination,
   warn the user and ask whether to rewrite or edit it.
2. **Delegate the deep review** to the `clarification` skill. That skill
   detects ambiguities, contradictions, edge cases and conflicts with the
   constitution, and produces a `clarification.md` next to the spec.
3. **Contribute domain context.** If the review is of a data spec,
   you can add specific observations: fields with no UI mapping,
   discrepancies between schema and source, ambiguous or non-verifiable
   business rules, deviations from the common pattern.
