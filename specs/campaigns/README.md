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
listed here. The source folder names differ from the spec folder names for `007` and `101`.

| Campaign ID | Spec folder | Source data folder | Status |
|---|---|---|---|
| `001` | [`001-the-rise-of-red-skull/`](./001-the-rise-of-red-skull/) | `.sources/data/campaigns/001-the-rise-of-red-skull/` | Active |
| `002` | [`002-galaxys-most-wanted/`](./002-galaxys-most-wanted/) | `.sources/data/campaigns/002-galaxys-most-wanted/` | Active |
| `003` | [`003-the-mad-titans-shadow/`](./003-the-mad-titans-shadow/) | `.sources/data/campaigns/003-the-mad-titans-shadow/` | Active |
| `004` | [`004-sinister-motives/`](./004-sinister-motives/) | `.sources/data/campaigns/004-sinister-motives/` | Active |
| `005` | [`005-mutant-genesis/`](./005-mutant-genesis/) | `.sources/data/campaigns/005-mutant-genesis/` | Active |
| `006` | [`006-next-evolution/`](./006-next-evolution/) | `.sources/data/campaigns/006-next-evolution/` | Active |
| `007` | [`007-the-age-of-apocalypse/`](./007-the-age-of-apocalypse/) | `.sources/data/campaigns/007-age-of-apocalypse/` | Active |
| `008` | [`008-agents-of-shield/`](./008-agents-of-shield/) | `.sources/data/campaigns/008-agents-of-shield/` | Active |
| `009` | [`009-civil-war/`](./009-civil-war/) | `.sources/data/campaigns/009-civil-war/` | Out of scope, grouped with `102` |
| `010` | [`010-fear-no-evil/`](./010-fear-no-evil/) | `.sources/data/campaigns/010-fear-no-evil/` | Active |
| `101` | [`101-mojo-mania/`](./101-mojo-mania/) | `.sources/data/campaigns/101-mojomania/` | Blocked by source availability |
| `102` | [`102-synthezoid-smackdown/`](./102-synthezoid-smackdown/) | `.sources/data/campaigns/102-synthezoid-smackdown/` | Out of scope, grouped with `009` |

Keep the existing `OUT OF SCOPE` banners and `[NEEDS CLARIFICATION]` markers in the
out-of-scope campaign specs as historical scope markers unless the developer changes scope.

## Related artifacts

- [`data_spec.md`](./data_spec.md) — common campaign data contract.
- [`visual_spec.md`](./visual_spec.md) — shared visual/theme contract.
- [`clarification.md`](./clarification.md) and [`clarification-campaigns.md`](./clarification-campaigns.md) — QA review history; non-normative unless promoted.
- [`../decisions-2026-11-20.md`](../decisions-2026-11-20.md) — approved developer decisions.
