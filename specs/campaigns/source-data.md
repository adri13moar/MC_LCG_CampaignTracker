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
  "registration": { "sideEnglishName": "...", "sideSpanishName": "...", "leaders": [], "mainSchemes": [], "modularSets": [] },
  "resistance": { "sideEnglishName": "...", "sideSpanishName": "...", "leaders": [], "mainSchemes": [], "modularSets": [] }
}
```

Each side object contains:

- `sideEnglishName` / `sideSpanishName`: non-empty strings.
- `leaders`: non-empty array of `{ leaderEnglishName, leaderSpanishName }`.
- `mainSchemes`: non-empty array of `{ schemeEnglishName, schemeSpanishName }`.
- `modularSets`: array of strings.

The two sides are the campaign's mutually exclusive paths. A Campaign Run records
the chosen side and must not merge the two side objects.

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
