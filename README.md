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

# 2. this repo, as a plugin: the skills and the Team office banner
claude plugin marketplace add alonn24/alony-skills
claude plugin install alony-skills@alony-skills

# 3. impeccable, for any plan that changes UI
npx skills add -g pbakaus/impeccable
```

Restart Claude Code afterwards. Inside a session, `/plugin install alony-skills --marketplace alonn24/alony-skills` does the same as step 2. If you installed the skill with `npx` or a link before, remove that copy so you don't have it twice: `npx skills remove -g orchestrate-feature-team`, or delete the link.

Once this session is running a Team office, a banner above the prompt shows the feature name, an **Office** button that opens the page, and a **Team Status** button that lists the members on a task. It needs macOS or Linux and a Claude Code version that supports mods.

### Other agents (Codex, Cursor, ...)

```sh
npx skills add -g alonn24/alony-skills
npx skills add -g pbakaus/impeccable   # for plans that change UI
```

### From a local clone

This installs the skills only, without the banner.

```sh
git clone https://github.com/alonn24/alony-skills.git
npx skills add -g ./alony-skills
# or link one skill by hand: into .agents, then from .claude
ln -s "$PWD/alony-skills/skills/orchestrate-feature-team" ~/.agents/skills/
ln -s ../../.agents/skills/orchestrate-feature-team ~/.claude/skills/
```

Install superpowers (and impeccable, for UI work) as above.

### Check

```sh
claude plugin list | grep -E "superpowers|alony-skills"
npx skills list -g | grep -E "orchestrate-feature-team|impeccable"
```

## Repo layout

```
skills/<name>/              one folder per skill: SKILL.md, README.md, assets
hooks/, types/              the Team office banner (a Claude Code mod) and its test
.claude-plugin/             plugin and marketplace manifests
PRODUCT.md, DESIGN.md       product and design notes for the Team office page
.impeccable/                design tooling state (not installed)
```

`npx skills add` installs only `skills/`. The Claude Code plugin also loads `hooks/`. Everything else is for working on the skills.
