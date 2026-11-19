# Spec NNN — <Menu / Navigation>

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **menu and navigation** features: screen structure, navigation bars,
> drawer, hierarchy, and flow between views. Retains the **5 phases** of
> `common.md` and adds navigation and route vocabulary.
> Does not include menu persistence schema (goes in
> `data-spec-generator/templates/menu.md`) nor menu appearance (goes in
> `visual-spec-generator/templates/menu.md`).

## 1. Context

<What navigation problem does this solve and why is it worth building. One paragraph.>

## 2. Needs

### Users / Actors
<Who uses the navigation.>

### User Stories
- H1: As a <role> I want to navigate to X so that <benefit>.
- H2: As a <role> I want to know where I am in the hierarchy to stay oriented.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)
- FR-1: WHEN <user activates a menu item>, THE SYSTEM SHALL <navigates/shows the view> (expected outcome).
- FR-2: IF <the destination does not exist or is unavailable>, THEN THE SYSTEM SHALL <response>.
- FR-3: WHILE <the view is active>, THE SYSTEM SHALL <highlights the current position>.
- FR-4: THE SYSTEM SHALL <keeps navigation accessible in all states>.

> Navigation notes: define the hierarchy (root → sections → sub-views),
> persistent elements (bottom bar, drawer), and how the current location
> is indicated (breadcrumb, active state). For mobile, prioritize thumbs /
> touch targets.

## 4. Rules and Constraints

### Non-Functional Requirements
<Responsiveness (mobile-first), accessibility, transition performance...>

### Edge Cases
<Deep routes with reload, nonexistent destination, collapsed menu,
navigation during loading/error states...>

### Out of Scope
<What is explicitly NOT done in this iteration.>

## 5. Closure

### Completion Criteria
<E.g.: all FRs with green tests + manual demo of the navigation flow across
different screen sizes.>

### Open Questions
- [NEEDS CLARIFICATION] <question>
