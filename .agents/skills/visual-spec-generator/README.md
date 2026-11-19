# visual-spec-generator — installation

The skill is a self-contained folder with `SKILL.md` (the instructions, with
YAML frontmatter) and a `templates/` folder with the base template (`common.md`)
and derived templates per feature type (`campaign.md`, `menu.md`, `options.md`,
...). The content is tool-agnostic; only the placement path changes.

## Claude Code

Already installed in this project. To have it in all your projects:

```bash
cp -R .claude/skills/visual-spec-generator ~/.claude/skills/
```

It activates automatically when you ask for a visual spec, or manually with
`/visual-spec-generator`.

## opencode

Same skill format, different path. Already linked in this repo
(`.opencode/skill/visual-spec-generator` is a symlink to the canonical folder).
In another project, or if your system doesn't handle symlinks (Windows without
permissions):

```bash
mkdir -p .opencode/skill && cp -R .claude/skills/visual-spec-generator .opencode/skill/
```

Global instead of per-project: `~/.config/opencode/skill/`.

## Maintenance

`SKILL.md` is the single source of truth: opencode reaches it via symlink and
the Cursor command references it by path. Edit only that file. If you have a
copy instead of a link somewhere, remember to sync it.
