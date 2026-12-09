# Spec NNN — <Feature Name>

> **Common** base template for the `functional-spec-generator` skill.
> Specifies the **WHAT / WHY** of a feature (not data, which goes in
> `data-spec-generator`, nor aesthetics, which goes in
> `visual-spec-generator`). Derived templates (`campaign.md`, `menu.md`,
> `options.md`, ...) extend this **ten-section** structure with content
> specific to their feature type.

## 1. Context and objective

<What problem does this solve, why is it worth building, and which existing features or contracts does it reuse. One paragraph.>

## 2. Needs

### Users / actors

<Who uses this.>

### User stories

- US1 (P1): As a <role> I want to <action> so that <benefit>.
- US2 (P2): As a <role> I want to <action> so that <benefit>.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — <Title> (Priority: P1)

<Given <context>, when <action>, then <expected outcome>. Repeat per acceptance scenario.>

### User Story 2 — <Title> (Priority: P2)

<Given <context>, when <action>, then <expected outcome>.>

### Edge cases

<Empty, duplicate, corrupted data, limits, concurrency, failure states...>

## 4. Functional requirements *(mandatory)*

- FNNN-FR-001: WHEN <trigger>, THE SYSTEM SHALL <response> (expected outcome).
- FNNN-FR-002: IF <undesired condition>, THEN THE SYSTEM SHALL <response>.
- FNNN-FR-003: WHILE <state>, THE SYSTEM SHALL <response>.
- FNNN-FR-004: THE SYSTEM SHALL <permanent behavior>.

### Non-functional requirements

<Only those that apply: performance, security, platforms, language...>

## 5. Key entities

<Entities the feature reads or writes, their optional fields, ownership and defaults.>

## 6. Success criteria *(mandatory)*

<Measurable outcomes: all FRs with green tests, manual demo of the main flow...>

## 7. Assumptions

<Reasonable defaults applied because the input was silent.>

## 8. Dependencies

<Related features, campaign contracts, platform APIs or source data.>

## 9. Out of scope

<What is explicitly NOT done in this iteration.>

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-NN | <Decision and its effect.> |
