# Spec NNN — <Menu / Navigation>

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **menu and navigation** features: screen structure, navigation bars,
> drawer, hierarchy, and flow between views. Retains the **ten sections** of
> `common.md` and adds navigation and route vocabulary.
> Does not include menu persistence schema (goes in
> `data-spec-generator/templates/menu.md`) nor menu appearance (goes in
> `visual-spec-generator/templates/menu.md`).

## 1. Context and objective

<What navigation problem does this solve and why is it worth building. One paragraph.>

## 2. Needs

### Users / actors

<Who uses the navigation.>

### User stories

- US1 (P1): As a <role> I want to navigate to X so that <benefit>.
- US2 (P2): As a <role> I want to know where I am in the hierarchy to stay oriented.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — <Title> (Priority: P1)

<Given <context>, when <action>, then <expected outcome>.>

### User Story 2 — <Title> (Priority: P2)

<Given <context>, when <action>, then <expected outcome>.>

### Edge cases

<Deep routes with reload, nonexistent destination, collapsed menu, navigation during loading/error states...>

## 4. Functional requirements *(mandatory)*

- FNNN-FR-001: WHEN <user activates a menu item>, THE SYSTEM SHALL <navigate/show the view> (expected outcome).
- FNNN-FR-002: IF <the destination does not exist or is unavailable>, THEN THE SYSTEM SHALL <response>.
- FNNN-FR-003: WHILE <the view is active>, THE SYSTEM SHALL <highlight the current position>.
- FNNN-FR-004: THE SYSTEM SHALL <keep navigation accessible in all states>.

> Navigation notes: define the hierarchy (root → sections → sub-views),
> persistent elements (bottom bar, drawer), and how the current location
> is indicated (breadcrumb, active state). For mobile, prioritize thumbs /
> touch targets.

### Non-functional requirements

<Responsiveness (mobile-first), accessibility, transition performance...>

## 5. Key entities

<Views, destinations and the state that identifies the current position.>

## 6. Success criteria *(mandatory)*

<All FRs with green tests and a manual demo of the navigation flow across screen sizes.>

## 7. Assumptions

<Reasonable defaults applied because the input was silent.>

## 8. Dependencies

<Routing or screen infrastructure the navigation builds on.>

## 9. Out of scope

<What is explicitly NOT done in this iteration.>

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-NN | <Decision and its effect.> |
