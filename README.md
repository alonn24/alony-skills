# alony-skills

Alon's agent skills, one folder per skill under `skills/`.

![Team office: a live view of an agent team running a plan](docs/team-office.png)

| Skill | What it does |
|---|---|
| [orchestrate-feature-team](skills/orchestrate-feature-team/SKILL.md) | Runs a committed plan with a team of background subagents, keeps an execution audit, and ships a live "Team office" page |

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

## orchestrate-feature-team

Runs a committed plan with a team of background subagents (engineer, QA, reviewer, designer). The orchestrator briefs, verifies, records and reports. It does not write product code.

**Triggers:** "create teammates", "you are the orchestrator", "execution audit", or asking to run a plan with a team of subagents.

**Builds on** `superpowers:subagent-driven-development`, with these differences:

- Product and UX decisions go to you as a question with 2-4 options. Technical choices are ruled on and logged.
- Roles persist across rounds: the engineer and QA are resumed, not respawned.
- The plan is committed first, and the build waits for your explicit "go".
- Git stays conservative: no push, merge or force-push unless you ask, and teammates stage explicit paths only.

**Flow:** engineer → reviewer (read-only) → engineer fixes → designer pass 1 → fixes → polish rounds → designer pass 2 → QA once, last → final verification → report.

**Audit:** a `<plan>.audit.md` file next to the plan holds the rules in force, the timeline, the pending list and a handoff log. After every return the orchestrator re-runs the cheap gates (git log/status, type check, unit suite, line caps) and keeps three separate lists: *Verified by me*, *Reported only*, *Not run by anyone*.

### Team office

A live page that shows the team at work: pixel-art teammates at desks, who is waiting on whom, the current bottleneck, a Kanban board and a timeline.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. Click a desk for its mission log and messages. This is the screenshot at the top of this page.

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](docs/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA.

![Timeline view: per-teammate time bars and rework loops](docs/team-timeline.png)

Open `skills/orchestrate-feature-team/assets/team-view.html` directly to see the built-in sample data.

To watch a real run, serve a folder that holds both the page and the run's state file, then point the page at the file:

```sh
python3 -m http.server
# open http://localhost:8000/team-view.html?src=path/to/plan.team.json
```

The page re-reads the file every 2 seconds and re-renders when it changes. The state file looks like [`assets/team.example.json`](skills/orchestrate-feature-team/assets/team.example.json):

| Key | Contents |
|---|---|
| `feature`, `plan`, `startedAt`, `updatedAt` | Run header |
| `agents[]` | `id`, `role`, `status` (`working` / `waiting` / `done`), `since`, `waitingOn`, `mission`, `queue`, `history` of `[status, from, to]`, `log` of `[time, text]` |
| `missions[]` | `id`, `title`, `owner`, `state` (`queued` / `working` / `waiting` / `done`), `since` |
| `messages[]` | `[time, from, to, text]` |

All times are ISO 8601.

## Repo layout

```
skills/orchestrate-feature-team/
  SKILL.md                  the skill
  assets/team-view.html     Team office page (one static file, no build)
  assets/team.example.json  sample team state for trying the live view
docs/team-*.png             screenshots used above
PRODUCT.md, DESIGN.md       product and design notes for the Team office page
.impeccable/                design tooling state (not installed)
```

Only `skills/` is installed; everything else is for working on the skills.
