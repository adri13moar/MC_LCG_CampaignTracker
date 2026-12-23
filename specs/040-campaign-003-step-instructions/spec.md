# Spec 040 — Campaign 003 Step-1 Instructions

**Feature Branch**: `040-campaign-003-step-instructions`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "40"

This feature's requirements use the `F040-FR-xxx` namespace. It reuses the shared step-1 building blocks of the scenario success modal (`src/features/campaign-run-detail/ui/scenario-option-groups.ts`) and the campaign 003 contract (`specs/campaigns/003-the-mad-titans-shadow/spec.md`, FR-15–FR-19); it adds the campaign 003 scenario instruction copy for the campaign-log flags of scenarios 1–4.

<!-- Canonical project shape: preserve the ten numbered headings. The upstream
     spec-kit section names map onto them: "User Scenarios & Testing" is
     section 3, "Functional Requirements" is 4, "Key Entities" is 5,
     "Success Criteria" is 6 and "Assumptions" is 7. -->

## 1. Context and objective

The campaign 003 contract (`specs/campaigns/003-the-mad-titans-shadow/spec.md`, FR-15–FR-19) already defines, for scenarios 1–4, a helper paragraph for the campaign-log flags shown in the scenario success modal: the modal step 1 renders the campaign-log fieldset (`[data-role="campaign-003-flags"]`, legend `Registro de campaña`) with one checkbox per campaign-log flag, but nothing tells the player what each flag means. The printed tabletop log is the only place where that meaning is written out.

The objective is to render, for scenarios 1–4 only, that helper inside the campaign-log fieldset and immediately after its legend, reusing the shared step-1 building blocks (`scenarioInstruction` from `src/features/campaign-run-detail/ui/scenario-option-groups.ts`). Scenario 5 has no campaign-log flags and keeps the fieldset without any instruction. The copy is static and is taken verbatim from the campaign 003 contract.

The exact contract texts are:

- Scenario 1: "Marca «Cosmo añadido a la reserva» si se derrotó el plan secundario «Asegurar la plataforma de aterrizaje». Marca «Violación de seguridad añadida a la reserva» si se completó la etapa 1B de «Ataque a Sapiencial»."
- Scenario 2: "Marca «Shawarma añadido a la reserva» si se derrotó el plan secundario «Salvar el local de shawarmas»; «Cisne Negro añadido a la reserva», si «Cisne Negro» no está en la zona de victoria; y «Torre de los Vengadores dañada», si la Torre tiene el rasgo Dañado."
- Scenario 3: "Marca «Calambrazo añadido a la reserva» si «Protocolos de defensa» no está en la zona de victoria. Marca «Las Gemas del Infinito 1B completado» si se completó la etapa 1B de «Las Gemas del Infinito»."
- Scenario 4: "Marca «Piedra de las nornas añadida a la reserva» si se derrotó el plan secundario «En busca de las piedras de las nornas». Marca «Odín añadido a la reserva» si «Recuperar la armadura de Odín» está en la zona de victoria."

## Clarifications

### Session 2026-12-22

- Q: For a scenario without campaign-log flags (Scenario 5), does the step-1 option group render a campaign-log fieldset ([data-role="campaign-003-flags"]) with its legend but without any instruction, or is the fieldset omitted entirely? → A: The fieldset is kept (with legend) but contains no `p[data-role="scenario-instruction"]`.
- Q: For scenarios 1–4, does the step-1 helper paragraph render for a scenario's option group regardless of that scenario's CURRENT status (static copy tied to the scenario having campaign-log flags), or only when the scenario is CURRENT? → A: Render only when the scenario is CURRENT.

## 2. Needs

### Users / actors

- Campaign Tracker player editing campaign 003 scenario options in the scenario success modal, who needs to know what each campaign-log checkbox records before recording a scenario result.
- Campaign 003 player cross-referencing the printed tabletop log, who needs the in-modal explanation to match the printed wording.

### User stories

- **US1 (P1)**: As a campaign 003 player in the scenario success modal, I want the campaign-log fieldset to include an explanatory helper for each campaign-log flag, so that each checkbox meaning is visible without external reference.
- **US2 (P2)**: As a campaign 003 player, I want scenarios without campaign-log flags to render no helper, so that the modal stays clean.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Campaign 003 step-1 flag instructions (Priority: P1)

**Why this priority**: Without the helper, the player cannot tell what each campaign-log checkbox records, and the only written explanation is the printed tabletop log.

**Independent Test**: Render a campaign 003 run with scenarios 1–4 `CURRENT` in the scenario success modal step 1; assert each campaign-log fieldset contains a `p[data-role="scenario-instruction"]` immediately after its `legend`, with the exact contract text for that scenario; assert scenario 5 contains no such paragraph.

**Acceptance scenarios**:

1. **Given** a campaign 003 run where Scenario 1 is `CURRENT`, **When** the scenario success modal opens on step 1, **Then** the campaign-log fieldset (`[data-role="campaign-003-flags"]`) contains a `p[data-role="scenario-instruction"]` immediately after its `legend`, with the Scenario 1 contract text.
2. **Given** a campaign 003 run where Scenarios 1–4 are `CURRENT`, **When** the scenario success modal step 1 renders, **Then** each of Scenarios 1–4 shows its own contract text in its campaign-log fieldset, and Scenario 5 shows none.
3. **Given** a campaign 003 run where a scenario's campaign-log flags are all unchecked, **When** the modal opens, **Then** the instruction text is unchanged (the copy is static and independent of the checkbox values).
4. **Given** a campaign 003 run where a scenario's campaign-log flags are all checked, **When** the modal opens, **Then** the instruction text is unchanged.
5. **Given** a campaign 003 run where Scenario 5 is `CURRENT`, **When** the scenario success modal opens, **Then** no element with `data-role="scenario-instruction"` is rendered for Scenario 5, while the shared Expert ending-HP helper (feature 030) still applies where the scenario rules define it.

### User Story 2 — Scenarios without campaign-log flags (Priority: P2)

**Why this priority**: Scenarios without campaign-log flags must not gain a misleading instruction.

**Independent Test**: Inspect the campaign-log fieldset of a scenario without campaign-log flags (Scenario 5) in a campaign 003 run.

**Acceptance scenarios**:

1. **Given** a campaign 003 run where Scenario 5 is `CURRENT`, **When** the scenario success modal opens on step 1, **Then** the campaign-log fieldset for Scenario 5 contains no `p[data-role="scenario-instruction"]`.
2. **Given** any campaign 003 scenario without campaign-log flags, **When** the modal opens, **Then** no `data-role="scenario-instruction"` element is rendered for that scenario.

## 4. Functional requirements *(mandatory)*

- **F040-FR-001**: WHEN Scenario N (1–4) is `CURRENT` in the scenario success modal, THEN the modal SHALL render, inside the campaign-log fieldset and immediately after its legend, a helper paragraph (`data-role="scenario-instruction"`) with the exact contract text for Scenario N.
- **F040-FR-002**: THE SYSTEM SHALL use, for each of Scenarios 1–4, the exact Spanish text defined by the campaign 003 contract (FR-15–FR-18), and SHALL NOT rephrase, translate or extend it.
- **F040-FR-003**: WHEN Scenario 5 (or any scenario without campaign-log flags) is `CURRENT` in the scenario success modal, THEN the modal SHALL NOT render any element with `data-role="scenario-instruction"`.
- **F040-FR-004**: The scenario instruction copy SHALL be static: it SHALL be rendered regardless of the current checkbox values for the scenario's campaign-log flags, and SHALL NOT change flag semantics, persistence, reversion or the shared modal building blocks.
- **F040-FR-005**: The scenario instruction SHALL be a child of the campaign-log fieldset and SHALL be placed immediately after its `legend` element.

## 5. Key entities

- **Campaign-003 flags fieldset**: `fieldset[data-role="campaign-003-flags"]` with legend `Registro de campaña` in the scenario success modal step 1; it contains the campaign-log flag checkboxes (fields such as `hasCosmoBeenAdded`, `hasSecurityBreachBeenAdded`, `hasShawarmaBeenAdded`, `hasBlackSwanBeenAdded`, `isAvengersTowerDamaged`, `hasZapBeenAdded`, `isInfinityGauntlet1BCompleted`, `hasNornStoneBeenAdded`, `hasOdinBeenAdded`).
- **Scenario instruction**: `p[data-role="scenario-instruction"]` inside the campaign-log fieldset, immediately after its `legend`; it shows the exact static Spanish contract text for the scenario.
- **Campaign-003 flag**: one checkbox for a narrative flag of Scenarios 1–4, editable only while the scenario is `CURRENT` in an `IN_PROGRESS` run; its meaning is what the scenario instruction explains.

## 6. Success criteria

- SC-001: For each campaign 003 scenario 1–4 that is `CURRENT`, the step-1 modal's campaign-log fieldset contains exactly one `p[data-role="scenario-instruction"]` immediately after its `legend`, with the exact contract text for that scenario; Scenario 5 contains none.
- SC-002: The scenario instruction text equals the contract text exactly for all four scenarios 1–4.
- SC-003: The scenario instruction does not depend on the current checkbox values (all unchecked, all checked or reversion changes) and does not alter existing modal behavior (flag editability, single-write persistence, save-error handling).
- SC-004: The rest of the campaign 003 modal behavior (step transitions, footer controls, shared Expert ending-HP helper) is unchanged.

## 7. Assumptions

- The instruction copy is taken verbatim from the campaign 003 contract (FR-15–FR-18); the campaign rulebook Spanish names are used as given.
- The instruction appears whenever the scenario is `CURRENT` in the modal step 1, regardless of the current flag values.
- The shared step-1 building blocks (`scenarioInstruction` and the fieldset/legend construction) from `src/features/campaign-run-detail/ui/scenario-option-groups.ts` are reused; the feature adds campaign 003 copy only.
- Other campaigns and campaign 010 are out of scope.

## 8. Dependencies

- Campaign 003 contract: `specs/campaigns/003-the-mad-titans-shadow/spec.md` (FR-15–FR-19).
- Shared scenario success modal: `specs/029-scenario-success-modal/spec.md`.
- Shared Expert ending HP helper: `specs/030-expert-ending-hp-modal/spec.md`.
- Shared step-1 building blocks: `src/features/campaign-run-detail/ui/scenario-option-groups.ts`.
- Campaign 003 flag definitions: `src/features/campaign-003/domain/flags.ts`.

## 9. Out of scope

- Other campaigns (001–008 except 003) and campaign 010.
- Changes to the shared modal building blocks, flag semantics, persistence, reversion or editability rules.
- New UI controls; moving the instructions outside the campaign-log fieldset.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-194 | The campaign 003 scenario instruction copy SHALL be taken verbatim from the campaign 003 contract and SHALL NOT introduce a rule beyond the "Scenario Rewards" table. |
