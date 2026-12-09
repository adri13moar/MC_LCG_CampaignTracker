---
name: visual-spec-generator
description: Use this skill when the user asks to create, draft, or review a visual/aesthetic specification (identity, palette, typography, design tokens, component appearance). It runs a requirements interview and produces a visual_spec.md, choosing the template that matches the feature type.
---

# Visual spec generator

Turns the visual identity of a feature or domain (physical sheet, artwork,
branding, theme) into an agreed **visual** specification: palette,
typography, design tokens and component appearance. This skill is NOT for
functional specs (that is `functional-spec-generator`) nor for data (that is
`data-spec-generator`).

> They all share a template approach: `templates/common.md` base + templates
> derived per feature type (`campaign.md`, `menu.md`, `options.md`, ...).
> This skill specifies **look & feel** (aesthetics and design tokens);
> functionality goes in EARS and data in TypeScript schemas in the other skills.

## Templates

- `templates/common.md` — generic base (mood, palette, typography, tokens, wireframes).
- `templates/campaign.md` — for a campaign's visual identity (physical sheet as source).
- `templates/menu.md` — for menu/navigation appearance.
- `templates/options.md` — for options/configuration appearance.

If the feature type has no template of its own, use `common.md`. If the type is
new and recurring, consider adding a new derived template.

Documents under `specs/campaigns/<NNN>-<name>/` must keep the `spec-meta`
comment block from the campaign template with the real three-digit campaign id.
Feature visual specs under `specs/NNN-<feature>/` do not carry `spec-meta`.

## Input sources

For each feature this skill reads (whichever apply to that type):

1. **Identity source** — for campaigns, the physical sheet in `.sources/campaigns/NNN-name/`
   (PDFs, images); for other types, whichever artwork/branding/reference is given.
   This is the primary source of identity: dominant colours, artwork, theme.
2. **Data spec** — `specs/campaigns/NNN-name/data_spec.md` or the equivalent for the
   feature type. To learn which UI components exist and need visual specification.
3. **Shared theme** — `specs/campaigns/visual_spec.md`. Base tokens for the whole
   project that this spec extends/overrides.
4. **Constitution** — `.specify/memory/constitution.md`. Stack, constraints, conventions.
5. **Frontend design** — `.agents/skills/frontend-design/SKILL.md`. General
   design guidelines for the project.
6. **Previous visual specs** — if one already exists (for review/update).

## Process

1. **Read the context.** All files listed in "Input sources".
   Identify the source's colour palette, the feature's mood/tone, and the
   UI components from the data spec.
2. **Look for a clarification.** Check whether a `clarification.md` exists in the
   spec's destination directory (next to `visual_spec.md`, or in the parent
   directory if the spec does not exist yet). If it exists, extract the questions
   needed from the 4 review categories:
   - Ambiguities → questions to resolve the concrete ambiguity.
   - Contradictions → questions to choose between incompatible alternatives.
   - Edge cases → questions to define uncovered behaviour.
   - Conflicts with the constitution → questions to resolve the tension.
3. **Interview the user.** If a clarification exists:
   - First ask **all** questions derived from the clarification
     (no limit), **ONE at a TIME**, waiting for an answer before the next.
   - Then, if relevant standard questions remain that the clarification does not
     cover, add them (6 extra at most).
   If there is NO clarification:
   - Ask the current standard questions, **ONE at a TIME**, 6 at most.
   Focus on: dominant vs. accent colours, artwork/iconography, important
   screens, exclusive visual elements, contrast preferences.
   Do not propose technical solutions: if the user asks "how would you do it",
   redirect to LOOK & FEEL.
4. **Choose the template** according to the feature type (see the "Templates" section).
5. **Choose the location.** Follow the project's `specs/` convention
   (e.g. `specs/campaigns/NNN-name/visual_spec.md` for campaigns; equivalent
   pattern for other types).
6. **Draft** it using the chosen template, **skipping no phase**
   (1. Context → 2. Visual identity → 3. Design tokens → 4. Layout and
   components → 5. Closure). Tokens must be a `:root` block of CSS custom
   properties that can be copied directly.
7. **Flag what you do not know** as `[NEEDS CLARIFICATION: concrete question]`.
   Never invent colours without a source reference: an invented colour breaks
   visual coherence.
8. **Request explicit approval** when finished. Do not move on to the plan or write
   code until you have it.

## Rules

- **Palette:** 4–6 colours with concrete hex values, each with an assigned use
  (primary, secondary, accent, background, text, success/error). Extract from the
  source; if the source does not have enough, ask the user.
- **Typography:** define display + body + utility with a real family (Google Fonts
  or system font), weight, and size scale. Typography reflects the feature's mood.
- **Tokens:** ALWAYS as `:root` blocks of CSS custom properties
  (`--{feature}-*`), referenced with `var(--...)` in the rest of the spec.
  Include the relevant tokens: colours, typography, radii and shadows.
- **Shared base:** do not duplicate tokens already defined in
  `specs/campaigns/visual_spec.md`; this spec only extends/overrides them.
- **Components:** ALWAYS consult the data spec to learn which components
  exist and specify their appearance (colours, borders, shadows, states).
- **Visual states:** every relevant component must specify at least
  `default`, `hover` and the thematic state (e.g. `completed`, `active`,
  `disabled`).
- **Wireframes:** use ASCII for the conceptual layout of key screens.
  Do not produce visual mockups; the wireframe communicates structure and layout.
- **Labels:** in European Spanish. Identifiers and technical keys in English.
- **Accessibility:** document the minimum WCAG AA contrast for text. If a colour
  from the source does not comply, propose an alternative and mark it as
  `[NEEDS CLARIFICATION]`.
- **Do not duplicate** information from the data spec: only reference it
  (`→ see data spec, section X`).

## Reviewing an existing spec

If the user asks for a review instead of a new spec:

1. **Check existence.** If a spec already exists at the destination,
   warn the user and ask whether to rewrite or edit it.
2. **Delegate the deep review** to the `clarification` skill. That skill
   detects ambiguities, contradictions, edge cases and conflicts with the
   constitution, and produces a `clarification.md` next to the spec.
3. **Contribute domain context.** If the review is of a visual spec,
   you can add specific observations: colours with no source reference,
   data spec components with no visual specification, incomplete tokens or
   tokens not mapped to `var(--...)`, insufficient contrast or accessibility
   problems.
