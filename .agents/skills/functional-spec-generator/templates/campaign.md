<!-- spec-meta
{"campaignId":"NNN","document":"spec"}
-->

# Spec NNN — <Campaign Feature>

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for campaign documents: campaign selection, campaign run
> creation and management, scenario flow, etc. Keeps the five-section
> campaign-document contract enforced by `lint:specs` and adds domain
> vocabulary and constraints for campaigns.
> Campaign data schemas and persistence rules go in
> `data-spec-generator/templates/campaign.md`; aesthetics go in
> `visual-spec-generator/templates/campaign.md`.

## 1. Context

<What campaign management problem does this solve and why is it worth building.
One paragraph. Reference the affected campaign(s) if applicable.>

## 2. Needs

### Users / Actors
<Who uses this. In the campaign domain these typically include: players (1–4),
the group playing the Campaign Run, and the system that enforces campaign rules.>

### User Stories
- H1: As a <role> I want to <campaign action> so that <benefit>.
- H2: As a player I want to record a scenario result to advance the campaign.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)
- FR-1: WHEN <campaign event>, THE SYSTEM SHALL <response> (expected outcome).
- FR-2: IF <undesired condition (e.g. player out of range 1–4)>, THEN THE SYSTEM SHALL <response>.
- FR-3: WHILE <Campaign Run state (In Progress / Completed / Abandoned)>, THE SYSTEM SHALL <response>.
- FR-4: THE SYSTEM SHALL <permanent campaign behavior>.

> Campaign rules note: if a rule depends on difficulty (Normal vs. Expert)
> or on the content of a specific physical sheet, do not invent it here:
> mark it and ask, or refer to the campaign's data spec.

## 4. Rules and Constraints

### Non-Functional Requirements
<Only those that apply: performance, security, platforms, language...>

### Edge Cases
<Empty, players out of range, Campaign Run duplicates, corrupted data,
concurrency between tabs/windows...>

### Out of Scope
<What is explicitly NOT done in this iteration.>

## 5. Closure

### Completion Criteria
<E.g.: all FRs with green tests + manual demo of the main campaign flow.>

### Open Questions
- [NEEDS CLARIFICATION] <question>
