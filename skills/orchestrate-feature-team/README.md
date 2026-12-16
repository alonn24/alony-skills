# orchestrate-feature-team

Runs a committed plan with a team of background subagents. The orchestrator briefs, verifies, records and reports. It does not write product code.

![Team office: a live view of an agent team running a plan](images/team-office.png)

**Requires** [superpowers](https://github.com/obra/superpowers); [impeccable](https://github.com/pbakaus/impeccable) is optional, for UI polish. See the [install guide](../../README.md#install).

**Triggers:** "create teammates", "you are the orchestrator", "execution audit", or asking to run a plan with a team of subagents.

**Builds on** `superpowers:subagent-driven-development`, with these differences:

- Product and UX decisions go to you as a question with 2-4 options. Technical choices are ruled on and logged.
- The team is picked per plan, and roles persist across rounds: builders and QA are resumed, not respawned.
- The plan is committed first, and the build waits for your explicit "go".
- Git stays conservative: no push, merge or force-push unless you ask, and teammates stage explicit paths only.

**Flow:** build (engineer, plus DBA and DevOps when needed) → reviewer (read-only) → builders fix → designer passes and polish (UI only) → QA once, last (if on the team) → final verification → report.

**Audit:** a `<plan>.audit.md` file next to the plan holds the rules in force, the timeline, the pending list and a handoff log. After every return the orchestrator re-runs the cheap gates (git log/status, type check, unit suite, line caps) and keeps three separate lists: *Verified by me*, *Reported only*, *Not run by anyone*.

## Your team

Name the roles you want and that is the team ("add a security reviewer", "two engineers: API and web"). If you don't, the orchestrator picks from this list by what the plan changes:

| Role | On the team when |
|---|---|
| Engineer | Always |
| Reviewer | Always (style and security) |
| Designer | The plan changes UI |
| QA | There is behavior to test end to end |
| DBA | The plan changes the schema, migrations, queries or data |
| DevOps | The plan changes infra, CI, deploy or environment config |

The plan lists the chosen roles with a reason for each, and the skipped ones with why, so your "go" approves the team too. The DBA and DevOps build their own parts like the engineer: in parallel, or first when the engineer depends on their change. The reviewer reviews everyone's work. You can change the team mid-run.

## Team office

At setup the orchestrator puts the page and a `team.js` state file (from [`assets/team.template.js`](assets/team.template.js)) in a temp folder, `$TMPDIR/team-office/<plan-name>/`, so nothing lands in your repo. It gives you the link and offers to open it in your browser. It then rewrites `team.js` at every dispatch, return and message.

No server is needed. `team.js` is plain JSON behind one prefix, `window.TEAM = { ... };`. Browsers won't let a page opened from disk read a JSON file, but they do let it load a script, so the page reloads `team.js` as a script every 2 seconds and redraws when it changed. A half-written file is skipped and the last good data stays on screen.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. Click a desk for its mission log and messages. This is the screenshot at the top.

Each desk also shows the teammate's model, thinking effort and tokens used so far; the header shows the run's total tokens.

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](images/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA.

![Timeline view: per-teammate time bars and rework loops](images/team-timeline.png)

### Try it

Open `assets/team-view.html` directly to see the built-in sample data.

To watch a run by hand, put a `team.js` next to the page and open `team-view.html?src=team.js`:

```sh
cp assets/team-view.html /some/folder/
cp assets/team.template.js /some/folder/team.js
open "file:///some/folder/team-view.html?src=team.js"
```

### State file

Start from [`assets/team.template.js`](assets/team.template.js); [`assets/team.example.json`](assets/team.example.json) is a full run (as plain JSON: add the `window.TEAM = ` prefix to use it).

| Key | Contents |
|---|---|
| `feature`, `plan`, `startedAt`, `updatedAt` | Run header |
| `agents[]` | `id`, `role`, `model`, `effort`, `tokens`, `status` (`working` / `waiting` / `blocked` / `idle` / `done`), `since`, `waitingOn`, `mission`, `queue`, `history` of `[status, from, to]`, `log` of `[time, text]` |
| `missions[]` | `id`, `title`, `owner`, `state` (`queued` / `working` / `waiting` / `blocked` / `done`), `since`, optional `waitingOn`, `note`, `bounces` |
| `messages[]` | `[time, from, to, text]` |

All times are ISO 8601. The ids `orch`, `eng`, `rev`, `des`, `qa`, `dba` and `ops` have their own pixel-art look; any other id gets a generic one with `role` as its name.

## Files

```
SKILL.md                     the skill
assets/team-view.html        Team office page (one static file, no build)
assets/team.template.js      starting state for a new run
assets/team.example.json     sample run
images/                      screenshots for this README
```
