# Spec 002 — Campaign Run Selection Screen

## Context and objective

After selecting a campaign from the campaign grid (Spec 001), the user needs a screen to view all existing runs of that campaign, start a new one, or manage existing ones (duplicate, delete). This screen is the bridge between campaign selection and gameplay.

## Users / actors

- Marvel Champions LCG player who wants to view, start, duplicate, or delete a campaign run.

## User stories

- H1: As a player I want to see all existing runs of a campaign to choose which one to continue.
- H2: As a player I want to start a new run for a campaign.
- H3: As a player I want to duplicate an existing run to replay the same campaign setup.
- H4: As a player I want to delete a run I no longer need.
- H5: As a player I want to sort runs by different criteria to find the one I'm looking for.

## Functional requirements (acceptance criteria in EARS)

- RF-1: THE SYSTEM will display all runs belonging to the selected campaign in a list.
- RF-2: Each run entry will display start date, player count, hero names, aspects, and difficulty.
- RF-3: THE SYSTEM will provide a button to start a new run for the current campaign.
- RF-4: WHEN the user clicks "duplicate run", THE SYSTEM will create a new run following the duplication rules defined in Spec 004 (new run ID, start date set to today, all other data deep-copied verbatim including scenario progress and status).
- RF-5: WHEN the user clicks "delete run", THE SYSTEM will ask for confirmation and warn that the action cannot be undone unless a backup exists.
- RF-6: THE SYSTEM will provide a dropdown to select the sort field (player count, date, aspect, hero).
- RF-7: THE SYSTEM will provide a button to toggle between ascending and descending sort order.
- RF-8: IF no runs exist for the campaign, THEN THE SYSTEM will display only the "new run" button.
- RF-9: IF run deletion fails, THEN THE SYSTEM will report the error and allow retrying.
- RF-10: IF run duplication fails, THEN THE SYSTEM will report the error and allow retrying.

## Non-functional requirements

- The interface must be responsive and optimized for mobile use.
- UI text will be in European Spanish.

## Edge cases

- A run has no heroes or aspects yet (newly created, not yet started).
- All runs are deleted (empty state).
- Attempting to duplicate when storage is full.

## Out of scope

- Run creation flow (to be specified in another spec).
- Run detail/gameplay screen (to be specified in another spec).
- Campaign selection (Spec 001).
- Editing run data (players, heroes, aspects).

## Completion criteria

- All RF verified with tests or manual demo.
- Run list visible for a campaign with at least one run.
- Duplicate and delete actions work as specified.
- Sort functionality works with all fields and both directions.

## Open questions

- (None)
