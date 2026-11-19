# Spec NNN — <Feature Name>

> **Common** base template for the `functional-spec-generator` skill.
> Specifies the **WHAT / WHY** of a feature (not data, which goes in
> `data-spec-generator`, nor aesthetics, which goes in
> `visual-spec-generator`). Derived templates (`campaign.md`, `menu.md`,
> `options.md`, ...) extend this **5-phase** structure with content
> specific to their feature type.

## 1. Context

<What problem does this solve and why is it worth building. One paragraph.>

## 2. Needs

### Users / Actors
<Who uses this.>

### User Stories
- H1: As a <role> I want to <action> so that <benefit>.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)
- FR-1: WHEN <trigger>, THE SYSTEM SHALL <response> (expected outcome).
- FR-2: IF <undesired condition>, THEN THE SYSTEM SHALL <response>.
- FR-3: WHILE <state>, THE SYSTEM SHALL <response>.
- FR-4: THE SYSTEM SHALL <permanent behavior>.

## 4. Rules and Constraints

### Non-Functional Requirements
<Only those that apply: performance, security, platforms, language...>

### Edge Cases
<Empty, duplicate, corrupted data, limits, concurrency...>

### Out of Scope
<What is explicitly NOT done in this iteration.>

## 5. Closure

### Completion Criteria
<E.g.: all FRs with green tests + manual demo of the main flow.>

### Open Questions
- [NEEDS CLARIFICATION] <question>
