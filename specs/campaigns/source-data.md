# Campaign Source Data Shapes

`.sources/data/campaigns/{NNN}-{name}/campaignData.json` is the versioned
transcription of the campaign sheet. It is a **static source input**, not persisted
user data: Campaign Runs never store a copy of it, and the application must not
write to `.sources/`.

Campaign specifications treat the fields below as authoritative for campaign and
scenario names, ordering and side composition. The three shapes are intentionally
different because the physical campaigns are different; do not normalise them.

## Shape 1 — `scenarioList`

Used by `001`, `002`, `003`, `004`, `005`, `006`, `007`, `008` and `101`.

```json
{
  "campaignEnglishName": "Campaign name",
  "campaignSpanishName": "Nombre de la campaña",
  "campaignId": "001",
  "scenarioData": [
    {
      "scenarioNumber": 1,
      "scenarioEnglishName": "Scenario name",
      "scenarioSpanishName": "Nombre del escenario",
      "requiredModularSets": ["Set A"],
      "recommendedModularSets": ["Set B"]
    }
  ]
}
```

- `scenarioData` is non-empty and ordered by `scenarioNumber`.
- `scenarioNumber` values are unique positive integers.
- `requiredModularSets` and `recommendedModularSets` are arrays of strings; either
  may be empty.
- `101` additionally carries optional `mainSchemeEnglishName`,
  `mainSchemeSpanishName` and `modularSetCount`. `modularSetCount` is a string
  because the sheet uses values such as `1 + 1(P)`.

## Shape 2 — `twoSided`

Used by `009` and `102`.

```json
{
  "campaignEnglishName": "Campaign name",
  "campaignSpanishName": "Nombre de la campaña",
  "campaignId": "009",
  "registration": {
    "sideEnglishName": "Registration",
    "sideSpanishName": "Registro",
    "scenarios": [
      {
        "leaderEnglishName": "Leader name",
        "leaderSpanishName": "Nombre del líder",
        "mainSchemes": [
          { "schemeEnglishName": "Scheme name", "schemeSpanishName": "Nombre del plan" }
        ],
        "modularSets": ["Set A"]
      }
    ]
  },
  "resistance": {
    "sideEnglishName": "Resistance",
    "sideSpanishName": "Resistencia",
    "scenarios": []
  }
}
```

Each side object contains:

- `sideEnglishName` / `sideSpanishName`: non-empty strings.
- `scenarios`: non-empty array of preconstructed leader scenarios. Each scenario
  contains:
  - `leaderEnglishName` / `leaderSpanishName`: non-empty strings.
  - `mainSchemes`: non-empty array of `{ schemeEnglishName, schemeSpanishName }`.
  - `modularSets`: array of strings.

`009` has two scenarios per side; `102` has one. Each scenario is one leader with
its own main schemes and modular sets. The two sides are the campaign's mutually
exclusive paths. A Campaign Run records the chosen side and must not merge the
two side objects.

## Shape 3 — `nonLinear`

Used by `010`.

```json
{
  "campaignEnglishName": "Campaign name",
  "campaignSpanishName": "Nombre de la campaña",
  "campaignId": "010",
  "mainSchemes": [
    { "schemeNumber": 205, "schemeEnglishName": "...", "schemeSpanishName": "..." }
  ],
  "villains": [
    { "villainEnglishName": "...", "villainSpanishName": "..." }
  ],
  "kingpin": { "scenarioEnglishName": "...", "scenarioSpanishName": "..." }
}
```

- `mainSchemes` and `villains` are non-empty arrays; scheme numbers are unique.
- `kingpin` is the final scenario descriptor, not a scenario inside `scenarioData`.

## Validation

`npm run lint:data` checks every folder in `.sources/data/campaigns/` against these
three shapes and cross-checks the campaign metadata with
`specs/campaigns/campaign-index.json`. A folder that matches no shape, or matches
more than one, is an error.

## Auxiliary catalogs and display labels

Campaign folders also contain auxiliary catalogs transcribed from the printed
cards (`modularSetsData.json`, `rescuedAlliesData.json`, `marketCardsData.json`,
`campaignRoles.json`, `playerCardsData.json`, ...). Their values may not appear in
the rulebook or sheet text at all, because they are printed only on card faces;
treat the card faces as their source. The 003 `rescuedAlliesData.json` and 007
`playerCardsData.json` entries were confirmed this way.

Set names use the application's title-case display convention. The PDF text
layer contains prose casing, not printed card-title casing, so do not "correct"
these values from rulebook prose. Exact card-title casing is pending card scans.

`requiredModularSets` and `recommendedModularSets` are editorial campaign-mode
lists maintained by the developer. They are intentionally not derived from the
rulebook's standalone "can be removed" sentences.

## Cover artwork

Each campaign input folder also contains the localized box-cover images
`cover_en.webp` and `cover_es.webp`, alongside the rulebooks and campaign sheets.
They are versioned source inputs, not user data. The application currently
publishes the Spanish cover (`cover_es.webp`) to
`public/campaigns/{id}/cover.webp` for the nine active catalog campaigns
(`001`–`008` and `010`); the remaining campaigns' covers are not shipped yet.
