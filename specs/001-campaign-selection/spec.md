# Spec 001 — Campaign Selection Page

This feature's requirements use the `F001-FR-xx` namespace. Older plans and tasks
cite `RF-n`; map them by numeric suffix.

## 1. Context and objective

Marvel Champions LCG has multiple campaigns (expansion boxes and blisters). The user needs a screen to view all available campaigns and choose which one to play. This screen is the main entry point of the application and must display campaigns in a clear and visually appealing way.

## 2. Needs

### Users / actors

- Marvel Champions LCG player who wants to start or continue a campaign.

### User stories

- **H1**: As a player I want to view all available campaigns to choose which one to play.
- **H2**: As a player I want to select a campaign to view its existing runs or start a new one.
- **H3**: As a player I want to easily identify a campaign by its name, image, and description.

## 3. User scenarios and testing

### User Story 1 — Browse the campaigns (Priority: P1)

The player opens the application and sees every predefined campaign as a card.

**Why this priority**: It is the application entry point; without it no campaign can be chosen.

**Independent Test**: Open the app with the static catalog loaded and verify one card per campaign in `campaignId` order.

**Acceptance scenarios**:

1. **Given** the static catalog is available, **When** the screen opens, **Then** every campaign appears once, ordered by `campaignId` ascending (D-01).
2. **Given** a campaign has a cover, **When** its card renders, **Then** the cover, name and optional description are shown.
3. **Given** a campaign has no cover, **When** its card renders, **Then** a placeholder preserves the grid alignment.
4. **Given** the catalog is loading, **When** the screen renders, **Then** skeleton cards are shown (D-03).
5. **Given** the catalog fails to load, **When** the failure is reported, **Then** an error state offers retry.

### User Story 2 — Choose a campaign (Priority: P1)

The player selects a campaign and reaches its run selection screen.

**Why this priority**: Selection is the only navigation action on this screen.

**Independent Test**: Select a card and verify that the run selection for that campaign opens.

**Acceptance scenarios**:

1. **Given** a visible campaign card, **When** the player selects it, **Then** the run selection for that campaign opens (Spec 002).
2. **Given** no campaigns are defined, **When** the screen renders, **Then** an empty-state message explains that there are no campaigns.
3. **Given** the catalog contains campaigns, **When** the player refreshes the app, **Then** campaign selection is shown again; no URL deep link is expected (D-04).

### Edge cases

- No campaigns defined (empty state).
- A campaign image is unavailable (placeholder).
- A campaign has no description or an empty one (name and cover only; D-02).
- The static catalog is loading (skeleton cards; retry error state on failure).
- Small screen: the grid adapts its column count to the device width.

## 4. Functional requirements

- **F001-FR-01**: THE SYSTEM SHALL display all predefined campaigns in a card grid.
- **F001-FR-02**: THE SYSTEM SHALL order campaigns by `campaignId` ascending, using the static identifier defined in `specs/campaigns/data_spec.md` as the release-order key (D-01).
- **F001-FR-03**: Each campaign card SHALL display the campaign name and cover image; the short description is optional static metadata and is omitted when missing or empty (D-02).
- **F001-FR-04**: WHEN the user selects a campaign, THE SYSTEM SHALL navigate to a screen showing the existing runs of that campaign and allowing a new one to be started.
- **F001-FR-05**: IF no campaigns are available, THEN THE SYSTEM SHALL display a message indicating there are no campaigns.
- **F001-FR-06**: IF campaign selection fails, THEN THE SYSTEM SHALL report the error and allow retrying.

### Non-functional requirements

- The interface SHALL be responsive and optimized for mobile use.
- UI text SHALL be in European Spanish.

## 5. Key entities

- **Campaign**: Static campaign definition with `campaignId`, name and optional cover/description.
- **Campaign catalog**: The complete ordered list of static campaign definitions.
- **Campaign card**: The visual representation of one campaign in the grid.

## 6. Success criteria

- F001-FR-01 and F001-FR-02 are verified with automated tests; F001-FR-03…F001-FR-06 are verified by manual demo (D-05).
- The campaign grid shows all defined campaigns.
- Campaign selection opens the run selection screen.

## 7. Assumptions

- Campaign definitions are static and available at application start; no backend is involved.
- The catalog is ordered by `campaignId`, which already encodes release order.
- A missing description is normal and must not hide or degrade the card.

## 8. Dependencies

- Spec 002 (`specs/002-campaign-run-selection/spec.md`) for the destination screen.
- Spec 003 (`specs/003-selection-visual/spec.md`) for the visual contract.
- `specs/campaigns/data_spec.md` for the campaign identifier and catalog rules.

## 9. Out of scope

- User editing, creation, or deletion of campaigns.
- The initial screen from which this screen is accessed (specified separately).
- Campaign runs (specified in another spec).
- Campaign search or filtering.
- URL deep links and in-app routing (a refresh returns to this screen; D-04).

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-01 | Order the grid by `campaignId` ascending. |
| D-02 | The card description is optional; omit it when missing or empty. |
| D-03 | Show skeleton placeholders while the catalog loads. |
| D-04 | No router; a refresh returns to campaign selection. |
| D-05 | Automated tests cover catalog loading and ordering; the grid is verified manually. |
