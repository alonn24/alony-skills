# alony-skills

Alon's agent skills, one folder per skill under `skills/`.

| Skill | What it does |
|---|---|
| [orchestrate-feature-team](skills/orchestrate-feature-team/README.md) | Runs a committed plan with a team of background subagents you describe, keeps an execution audit, and shows the run on a live "Team office" page |

## Install

With the [skills CLI](https://github.com/vercel-labs/skills):

```sh
# from GitHub
npx skills add alonn24/alony-skills

# or from a local clone
npx skills add ./alony-skills
```

Manual install for Claude Code: link or copy a skill folder into `~/.claude/skills/`:

```sh
git clone https://github.com/alonn24/alony-skills.git
ln -s "$PWD/alony-skills/skills/orchestrate-feature-team" ~/.claude/skills/
```

## Repo layout

```
skills/<name>/              one folder per skill: SKILL.md, README.md, assets
PRODUCT.md, DESIGN.md       product and design notes for the Team office page
.impeccable/                design tooling state (not installed)
```

Only `skills/` is installed; everything else is for working on the skills.
