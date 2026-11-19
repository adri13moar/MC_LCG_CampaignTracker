# functional-spec-generator — installation

The skill is a self-contained folder with `SKILL.md` (the instructions, with
YAML frontmatter) and a `templates/` folder with the base template (`common.md`)
and the templates derived per feature type (`campaign.md`, `menu.md`,
`options.md`, ...). The content is tool-agnostic; only where it is placed changes.

## Claude Code

It is already installed in this project. To have it in all your projects:

```bash
cp -R .claude/skills/functional-spec-generator ~/.claude/skills/
```

It activates on its own when you ask for a spec, or manually with
`/functional-spec-generator`.

## opencode

Same skill format, different path. It is already linked in this repo
(`.opencode/skill/functional-spec-generator` is a symlink to the canonical folder).
In another project, or if your system does not handle symlinks (Windows without
permissions):

```bash
mkdir -p .opencode/skill && cp -R .claude/skills/functional-spec-generator .opencode/skill/
```

Global instead of per-project: `~/.config/opencode/skill/`.

## Maintenance

`SKILL.md` is the single source of truth: opencode reaches it through the symlink and
the Cursor command references it by path. Edit only that file. If somewhere you have
a copy instead of a link, remember to sync it.
