# Campaign Specification Layers

This directory contains shared campaign contracts and per-campaign specifications. It is the campaign-content tree described in [`../README.md`](../README.md).

## Layer precedence

| Artifact | Authority | Must not decide |
|---|---|---|
| `spec.md` | Observable behavior, user stories, EARS requirements, edge cases, scope | Exact persistence shape, visual styling |
| `data_spec.md` | Data shape, validation, persistent business rules, field-to-UI mapping | General narrative flow, tokens/style |
| `visual_spec.md` | Tokens, components, appearance, visual states | Domain rules, persistence |

## Cross-layer rule

When a rule touches multiple layers:

- `spec.md` defines the observable behavior.
- `data_spec.md` defines representation and validation for persisted or editable data.
- `visual_spec.md` reflects states already defined by the other layers; it does not create domain behavior.

Plans and tasks must cite the authoritative artifact(s) and avoid duplicating new normative text across layers. If artifacts conflict or are ambiguous, ask the developer; the developer has final authority.

## Campaign folder map

This is the canonical index from campaign ID to specification folder and transcribed source
data. It is non-normative: campaign rules come from `.sources/` and the per-campaign specs
listed here. The table is generated from [`campaign-index.json`](./campaign-index.json);
run `npm run spec:index` after editing the manifest.

<!-- BEGIN GENERATED: campaign-map -->
| Campaign ID | Spec folder | Source data folder | Status | Implementation |
|---|---|---|---|---|
| `001` | [`001-the-rise-of-red-skull/`](./001-the-rise-of-red-skull/) | `.sources/data/campaigns/001-the-rise-of-red-skull/` | Active | Complete (`005-campaign-run-detail`, `006-campaign-001-decisions`) |
| `002` | [`002-galaxys-most-wanted/`](./002-galaxys-most-wanted/) | `.sources/data/campaigns/002-galaxys-most-wanted/` | Active | Complete (`013-campaign-002-run-detail`) |
| `003` | [`003-the-mad-titans-shadow/`](./003-the-mad-titans-shadow/) | `.sources/data/campaigns/003-the-mad-titans-shadow/` | Active | Complete (`014-campaign-003-run-detail`) |
| `004` | [`004-sinister-motives/`](./004-sinister-motives/) | `.sources/data/campaigns/004-sinister-motives/` | Active | Complete (`009-campaign-004-shield-tech`, `010-campaign-004-run-detail`, `011-campaign-004-reputation`) |
| `005` | [`005-mutant-genesis/`](./005-mutant-genesis/) | `.sources/data/campaigns/005-mutant-genesis/` | Active | Complete (`015-campaign-005-run-detail`) |
| `006` | [`006-next-evolution/`](./006-next-evolution/) | `.sources/data/campaigns/006-next-evolution/` | Active | Complete (`016-campaign-006-run-detail`) |
| `007` | [`007-age-of-apocalypse/`](./007-age-of-apocalypse/) | `.sources/data/campaigns/007-age-of-apocalypse/` | Active | Not implemented |
| `008` | [`008-agents-of-shield/`](./008-agents-of-shield/) | `.sources/data/campaigns/008-agents-of-shield/` | Active | Complete (`017-campaign-008-run-detail`) |
| `009` | [`009-civil-war/`](./009-civil-war/) | `.sources/data/campaigns/009-civil-war/` | Out of scope, grouped with `102` | Not implemented |
| `010` | [`010-fear-no-evil/`](./010-fear-no-evil/) | `.sources/data/campaigns/010-fear-no-evil/` | Active | Complete (`018-campaign-010-run-detail`) |
| `101` | [`101-mojomania/`](./101-mojomania/) | `.sources/data/campaigns/101-mojomania/` | Blocked by source availability | Not implemented |
| `102` | [`102-synthezoid-smackdown/`](./102-synthezoid-smackdown/) | `.sources/data/campaigns/102-synthezoid-smackdown/` | Out of scope, grouped with `009` | Not implemented |
<!-- END GENERATED: campaign-map -->

## Implementation coverage

This table is generated from [`campaign-index.json`](./campaign-index.json). It records what
is implemented and what verification remains. It does not define campaign rules.

<!-- BEGIN GENERATED: implementation-coverage -->
| Campaign | Implementation | Implemented by | Pending verification |
|---|---|---|---|
| `001` | Complete (`005-campaign-run-detail`, `006-campaign-001-decisions`) | `005-campaign-run-detail`, `006-campaign-001-decisions` | 005 T015/T025 manual visual checks; 006 T036/T038 manual visual checks |
| `002` | Complete (`013-campaign-002-run-detail`) | `013-campaign-002-run-detail` | 013 T057 manual visual and accessibility checks |
| `003` | Complete (`014-campaign-003-run-detail`) | `014-campaign-003-run-detail` | 014 T039 manual visual and accessibility checks |
| `004` | Complete (`009-campaign-004-shield-tech`, `010-campaign-004-run-detail`, `011-campaign-004-reputation`) | `009-campaign-004-shield-tech`, `010-campaign-004-run-detail`, `011-campaign-004-reputation` | — |
| `005` | Complete (`015-campaign-005-run-detail`) | `015-campaign-005-run-detail` | 015 T039 manual visual and accessibility checks |
| `006` | Complete (`016-campaign-006-run-detail`) | `016-campaign-006-run-detail` | 016 T030 manual visual and accessibility checks |
| `007` | Not implemented | — | — |
| `008` | Complete (`017-campaign-008-run-detail`) | `017-campaign-008-run-detail` | 017 T030 manual visual and accessibility checks |
| `009` | Not implemented | — | — |
| `010` | Complete (`018-campaign-010-run-detail`) | `018-campaign-010-run-detail` | 018 T023 manual visual and accessibility checks |
| `101` | Not implemented | — | — |
| `102` | Not implemented | — | — |
<!-- END GENERATED: implementation-coverage -->

Keep the existing `OUT OF SCOPE` banners and `[NEEDS CLARIFICATION]` markers in the
out-of-scope campaign specs as historical scope markers unless the developer changes scope.

## Related artifacts

- [`data_spec.md`](./data_spec.md) — common campaign data contract.
- [`visual_spec.md`](./visual_spec.md) — shared visual/theme contract.
- [`source-data.md`](./source-data.md) — validated `campaignData.json` source shapes.
- [`clarification.md`](./clarification.md) and [`clarification-campaigns.md`](./clarification-campaigns.md) — QA review history; non-normative unless promoted.
- [`../decisions-2026-11-20.md`](../decisions-2026-11-20.md) — approved developer decisions.
- [`../decisions-2026-11-23.md`](../decisions-2026-11-23.md) — approved developer decisions for features 005–007.
