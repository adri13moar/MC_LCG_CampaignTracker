# Spec NNN — <Options / Settings>

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **options and settings** features: settings screens, user
> preferences, toggles, selects, and their persistence. Retains the
> **5 phases** of `common.md` and adds preferences and settings vocabulary.
> Does not include settings persistence schema (goes in
> `data-spec-generator/templates/options.md`) nor their appearance (goes in
> `visual-spec-generator/templates/options.md`).

## 1. Context

<What configuration problem does this solve and why is it worth building. One paragraph.>

## 2. Needs

### Users / Actors
<Who uses the settings.>

### User Stories
- H1: As a <role> I want to change a setting so that <benefit>.
- H2: As a <role> I want my configuration to be remembered so I don't repeat it.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)
- FR-1: WHEN <user changes a setting>, THE SYSTEM SHALL <persists and applies the value> (expected outcome).
- FR-2: IF <the entered value is invalid or out of range>, THEN THE SYSTEM SHALL <response>.
- FR-3: WHILE <the configuration is not saved>, THE SYSTEM SHALL <state>.
- FR-4: THE SYSTEM SHALL <loads saved configuration on startup>.

> Settings notes: distinguish between settings that are persisted
> immediately and those that require apply/confirm. Define defaults, and
> the scope of each setting (per user, per profile/run, or global). Do not
> invent defaults: mark as a question if they are not defined.

## 4. Rules and Constraints

### Non-Functional Requirements
<Local persistence (IndexedDB), cross-tab sync, control accessibility...>

### Edge Cases
<Empty or out-of-range values, interdependent settings, reset to defaults,
persistence failure...>

### Out of Scope
<What is explicitly NOT done in this iteration.>

## 5. Closure

### Completion Criteria
<E.g.: all FRs with green tests + manual demo of the settings flow.>

### Open Questions
- [NEEDS CLARIFICATION] <question>
