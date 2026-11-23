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

## Scope status

- **Active:** `001-the-rise-of-red-skull`, `002-galaxys-most-wanted`, `003-the-mad-titans-shadow`, `004-sinister-motives`, `005-mutant-genesis`, `006-next-evolution`, `007-the-age-of-apocalypse`, `008-agents-of-shield`, `010-fear-no-evil`.
- **Out of scope, grouped for later implementation:** `009-civil-war` + `102-synthezoid-smackdown`. Keep their existing `OUT OF SCOPE` banners and `[NEEDS CLARIFICATION]` markers as historical scope markers unless the developer changes scope.
- **Blocked by source availability:** `101-mojo-mania`.

## Related artifacts

- [`data_spec.md`](./data_spec.md) — common campaign data contract.
- [`visual_spec.md`](./visual_spec.md) — shared visual/theme contract.
- [`clarification.md`](./clarification.md) and [`clarification-campaigns.md`](./clarification-campaigns.md) — QA review history; non-normative unless promoted.
- [`../decisions-2026-11-20.md`](../decisions-2026-11-20.md) — approved developer decisions.
