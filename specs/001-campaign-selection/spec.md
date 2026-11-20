# Spec 001 — Campaign Selection Page

## Context and objective

Marvel Champions LCG has multiple campaigns (expansion boxes and blisters). The user needs a screen to view all available campaigns and choose which one to play. This screen is the main entry point of the application and must display campaigns in a clear and visually appealing way.

## Users / actors

- Marvel Champions LCG player who wants to start or continue a campaign.

## User stories

- H1: As a player I want to view all available campaigns to choose which one to play.
- H2: As a player I want to select a campaign to view its existing runs or start a new one.
- H3: As a player I want to easily identify a campaign by its name, image, and description.

## Functional requirements (acceptance criteria in EARS)

- RF-1: THE SYSTEM will display all predefined campaigns in a card grid.
- RF-2: THE SYSTEM will order campaigns by `campaignId` ascending, using the
  static identifier defined in `specs/campaigns/data_spec.md` as the release-order
  key (D-01).
- RF-3: Each campaign card will display the campaign name and cover image; the
  short description is optional static metadata and is omitted when missing or
  empty (D-02).
- RF-4: WHEN the user selects a campaign, THE SYSTEM will navigate to a screen showing the existing runs of that campaign and allowing a new one to be started.
- RF-5: IF no campaigns are available, THEN THE SYSTEM will display a message indicating there are no campaigns.
- RF-6: IF campaign selection fails, THEN THE SYSTEM will report the error and allow retrying.

## Non-functional requirements

- The interface must be responsive and optimized for mobile use.
- UI text will be in European Spanish.

## Edge cases

- No campaigns defined (empty state).
- A campaign image is unavailable (should show a placeholder).
- A campaign has no description or an empty one (the card shows name and cover only).
- The static catalog is loading (placeholder cards; retry error state on failure).
- Small screen: the grid must adapt the number of columns based on device width.

## Out of scope

- User editing, creation, or deletion of campaigns.
- Initial screen from which this screen is accessed (to be specified separately).
- Campaign runs (to be specified in another spec).
- Campaign search or filtering.
- URL deep links and in-app routing (a refresh returns to this screen; D-04).

## Completion criteria

- RF-1 and RF-2 verified with automated tests; RF-3–RF-6 verified by manual demo (D-05).
- Campaign grid visible with all defined campaigns.
- Campaign selection navigates to the run screen.

## Open questions

- (None)
