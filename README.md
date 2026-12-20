# alony-skills

Alon's agent skills, one folder per skill under `skills/`.

| Skill | What it does |
|---|---|
| [orchestrate-feature-team](skills/orchestrate-feature-team/README.md) | Runs a committed plan with a team of background subagents picked for the plan (or named by you), keeps an execution audit, and shows the run on a live "Team office" page |

## Install

These skills need other skills to work:

| Skill | Needed by | Required? |
|---|---|---|
| [superpowers](https://github.com/obra/superpowers) | orchestrate-feature-team builds on `superpowers:subagent-driven-development` | Required |
| [impeccable](https://github.com/pbakaus/impeccable) | orchestrate-feature-team's Designer makes the mockups you approve before any UI is built, and polishes after | Required when the plan changes UI |

superpowers is a required, known dependency: orchestrate-feature-team stops and asks you to install it if it is missing. It does the same for impeccable when a plan changes UI.

orchestrate-feature-team's Team office script also needs Node 18 or later, the same Node that `npx` uses.

### Claude Code

```sh
# 1. superpowers (a Claude Code plugin)
claude plugin install superpowers@claude-plugins-official

# 2. this repo's skills
npx skills add -g alonn24/alony-skills

# 3. impeccable, for any plan that changes UI
npx skills add -g pbakaus/impeccable
```

Restart Claude Code afterwards so it loads the new skills. Inside a session, `/plugin install superpowers@claude-plugins-official` does the same as step 1.

### Other agents (Codex, Cursor, ...)

```sh
npx skills add -g alonn24/alony-skills
npx skills add -g pbakaus/impeccable   # for plans that change UI
```

### From a local clone

```sh
git clone https://github.com/alonn24/alony-skills.git
npx skills add -g ./alony-skills
# or link one skill by hand:
ln -s "$PWD/alony-skills/skills/orchestrate-feature-team" ~/.claude/skills/
```

Install superpowers (and impeccable, for UI work) as above.

### Check

```sh
claude plugin list | grep superpowers
npx skills list -g | grep -E "orchestrate-feature-team|impeccable"
```

## Repo layout

```
skills/<name>/              one folder per skill: SKILL.md, README.md, assets
PRODUCT.md, DESIGN.md       product and design notes for the Team office page
.impeccable/                design tooling state (not installed)
```

Only `skills/` is installed; everything else is for working on the skills.
