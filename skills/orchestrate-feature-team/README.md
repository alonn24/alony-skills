# orchestrate-feature-team

Runs a committed plan with a team of background subagents. The orchestrator briefs, verifies, records and reports. It does not write product code.

![Team office: a live view of an agent team running a plan](images/team-office.png)

**Requires** [superpowers](https://github.com/obra/superpowers); [impeccable](https://github.com/pbakaus/impeccable) is optional, for UI polish. See the [install guide](../../README.md#install).

**Triggers:** "create teammates", "you are the orchestrator", "execution audit", or asking to run a plan with a team of subagents.

**Builds on** `superpowers:subagent-driven-development`, with these differences:

- Product and UX decisions go to you as a question with 2-4 options. Technical choices are ruled on and logged.
- Roles persist across rounds: the engineer and QA are resumed, not respawned.
- The plan is committed first, and the build waits for your explicit "go".
- Git stays conservative: no push, merge or force-push unless you ask, and teammates stage explicit paths only.

**Flow:** engineer → reviewer (read-only) → engineer fixes → designer pass 1 → fixes → polish rounds → designer pass 2 → QA once, last → final verification → report.

**Audit:** a `<plan>.audit.md` file next to the plan holds the rules in force, the timeline, the pending list and a handoff log. After every return the orchestrator re-runs the cheap gates (git log/status, type check, unit suite, line caps) and keeps three separate lists: *Verified by me*, *Reported only*, *Not run by anyone*.

## Your team

Describe the team you want and the orchestrator sets it up: "add a security reviewer", "no designer this time", "two engineers: API and web". With no description you get the default roster: orchestrator, engineer, reviewer, designer and QA. You can change the roster mid-run.

## Team office

At setup the orchestrator copies the Team office page next to your plan, creates `<plan>.team.json` from [`assets/team.template.json`](assets/team.template.json), starts a local server and gives you the link. It then rewrites the state file at every dispatch, return and message, and the page picks up changes every 2 seconds.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. Click a desk for its mission log and messages. This is the screenshot at the top.

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](images/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA.

![Timeline view: per-teammate time bars and rework loops](images/team-timeline.png)

### Try it

Open `assets/team-view.html` directly to see the built-in sample data.

To watch a run by hand, serve a folder that holds both the page and a state file:

```sh
python3 -m http.server
# open http://localhost:8000/team-view.html?src=plan.team.json
```

### State file

Start from [`assets/team.template.json`](assets/team.template.json); [`assets/team.example.json`](assets/team.example.json) is a full run.

| Key | Contents |
|---|---|
| `feature`, `plan`, `startedAt`, `updatedAt` | Run header |
| `agents[]` | `id`, `role`, `status` (`working` / `waiting` / `blocked` / `idle` / `done`), `since`, `waitingOn`, `mission`, `queue`, `history` of `[status, from, to]`, `log` of `[time, text]` |
| `missions[]` | `id`, `title`, `owner`, `state` (`queued` / `working` / `waiting` / `blocked` / `done`), `since`, optional `waitingOn`, `note`, `bounces` |
| `messages[]` | `[time, from, to, text]` |

All times are ISO 8601. The ids `orch`, `eng`, `rev`, `des` and `qa` have their own pixel-art look; any other id gets a generic one with `role` as its name.

## Files

```
SKILL.md                     the skill
assets/team-view.html        Team office page (one static file, no build)
assets/team.template.json    starting state for a new run
assets/team.example.json     sample run
images/                      screenshots for this README
```
