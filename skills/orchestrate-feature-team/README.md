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

The orchestrator never edits the page's data by hand. It calls [`scripts/team.mjs`](scripts/team.mjs) (Node, no dependencies): `init` copies the page and a fresh `team.js` to a temp folder, `$TMPDIR/team-office/<plan-name>/`, so nothing lands in your repo, and prints the link, which the orchestrator offers to open. Then one command per event (`agent`, `mission`, `msg`, `log`, `add-agent`, `remove-agent`) updates `team.js`. The script checks every value and writes the file atomically.

No server is needed. `team.js` is plain JSON behind one prefix, `window.TEAM = { ... };`. Browsers won't let a page opened from disk read a JSON file, but they do let it load a script, so the page reloads `team.js` as a script every 2 seconds and redraws when it changed.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. It is drawn as a dark pixel-art game HUD, and achievement toasts pop up when a mission lands first try, a teammate finishes, or a bottleneck clears. Click a desk for its mission log and messages. This is the screenshot at the top.

Each desk also shows the teammate's model, thinking effort and tokens used so far; the header shows the run's total tokens.

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](images/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA.

![Timeline view: per-teammate time bars and rework loops](images/team-timeline.png)

### Try it

Open `assets/team-view.html` directly to see the built-in sample data.

To drive a run by hand:

```sh
node scripts/team.mjs init --plan plans/export.md --roles eng,rev,qa   # prints DIR and LINK
node scripts/team.mjs open --dir <DIR>
node scripts/team.mjs mission --dir <DIR> m1 --title "Export endpoint" --owner eng
node scripts/team.mjs agent --dir <DIR> eng --status working --mission m1 --model "Sonnet 5.5" --effort high
node scripts/team.mjs msg --dir <DIR> orch eng "Build the export endpoint"
node scripts/team.mjs help    # every command and option
```

Tests: `node --test scripts/team.test.mjs`.

### State file

Written by the script; shown here for reference. [`assets/team.example.json`](assets/team.example.json) is a full run.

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
assets/team.template.js      starting state the script copies
scripts/team.mjs             the only writer of team.js
scripts/team.test.mjs        its tests
assets/team.example.json     sample run
images/                      screenshots for this README
```
