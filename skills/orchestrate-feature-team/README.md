# orchestrate-feature-team

Builds a feature with a team of background subagents, from an idea, an issue or a plan. The orchestrator briefs, relays, verifies, records and reports. It does not write product code or do product work.

![Team office: a live view of an agent team running a plan](images/team-office.png)

**Requires** [superpowers](https://github.com/obra/superpowers) (a required, known dependency: install it with `claude plugin install superpowers@claude-plugins-official`; the skill stops if it is missing); [impeccable](https://github.com/pbakaus/impeccable) is optional, for UI polish. See the [install guide](../../README.md#install).

**No server, no background process:** the Team office page is a static file in a temp folder that reads a local file; the browser opens only after you say yes.

**Triggers:** "create teammates", "you are the orchestrator", "execution audit", or asking for a feature to be built by a team of subagents from an idea, an issue or a plan.

**Builds on** `superpowers:subagent-driven-development`, with these differences:

- Product (`prod`) brainstorms and writes the plan; Stakeholder (`stk`) asks until the value of the feature is clear. Subagents can't ask you, so the orchestrator relays their questions as 2-4 options. Mid-build it asks you only for critical things.
- The team is proposed in the plan and roles persist across rounds: builders and QA are resumed, not respawned.
- The build waits for your approval at the plan checkpoint, unless you said to go ahead.
- Deviations from the plan go back to Product, who accepts, rejects or updates the plan.
- Git stays conservative: no push, merge or force-push unless you ask, and teammates stage explicit paths only.

**Phases** (details in [`references/`](references/)):

1. **Pre-flight**: the orchestrator shows the team with model and effort per role and asks: parallel engineers (default one), stop at the checkpoint (default yes). You approve, nothing else is spawned yet.
2. **Planning**: only Product and Stakeholder work. Product brainstorms (`superpowers:brainstorming`), fixes scope and no-scope, and writes the plan (`superpowers:writing-plans`). A plan you supply goes to Product as-is.
3. **Checkpoint**: you get the plan, the proposed team and the scope summary, and approve.
4. **Building**: the flow below, with drift sent to Product.
5. **Wrap-up**: sweep, leftovers, final report.

**Flow (building):** build (engineer, plus DBA and DevOps when needed) → reviewer (read-only) → builders fix → designer passes and polish (UI only) → QA once, last (if on the team) → final verification → report.

**Audit:** a `<plan>.audit.md` file next to the plan holds the rules in force, the timeline, the pending list and a handoff log. After every return the orchestrator re-runs the cheap gates (git log/status, type check, unit suite, line caps) and keeps three separate lists: *Verified by me*, *Reported only*, *Not run by anyone*.

## Your team

Name the roles you want and that is the team ("add a security reviewer", "two engineers: API and web"). If you don't, Product proposes the build roles from this list by what the plan changes:

| Role | On the team when |
|---|---|
| Product | Always (default model Opus, effort high) |
| Stakeholder | Always (runs on the orchestrator's model) |
| Engineer | Always |
| Reviewer | Always (style and security) |
| Designer | The plan changes UI |
| QA | There is behavior to test end to end |
| DBA | The plan changes the schema, migrations, queries or data |
| DevOps | The plan changes infra, CI, deploy or environment config |

The plan lists the chosen roles with a reason for each, and the skipped ones with why, so approving the plan at the checkpoint approves the team too. Parallel engineers only if you ask: Product splits the plan into isolated sections with dependencies, each engineer owns disjoint paths in one worktree. The DBA and DevOps build their own parts like the engineer: in parallel, or first when the engineer depends on their change. The reviewer reviews everyone's work. You can change the team mid-run.

## Team office

The orchestrator never edits the page's data by hand. It calls [`scripts/team.mjs`](scripts/team.mjs) (Node, no dependencies): `init` copies the page and a fresh `team.js` to a temp folder, `$TMPDIR/team-office/<plan-or-feature-name>/`, so nothing lands in your repo, and prints the link, which the orchestrator offers to open. Then one command per event (`agent`, `mission`, `msg`, `log`, `add-agent`, `remove-agent`, `phase`, `session`, `drift`, `docs`, `note`, `tick`) updates `team.js`, the audit or the plan's boxes; `sync` copies the plan and audit into the page; `show`, `roster` and `next` only read. A mission set `done` frees its owner, and phase `done` ends every teammate. The script checks every value and writes the file atomically.

No server is needed. `team.js` is plain JSON behind one prefix, `window.TEAM = { ... };`. Browsers won't let a page opened from disk read a JSON file, but they do let it load a script, so the page reloads `team.js` as a script every 2 seconds and redraws when it changed.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. It is drawn as a dark pixel-art game HUD, and achievement toasts pop up when a mission lands first try, a teammate finishes, or a bottleneck clears. Click a desk for its mission log and messages. This is the screenshot at the top.

Each desk also shows the teammate's model, thinking effort and tokens used so far; the header shows the run's start time and total tokens. The orchestrator's desk is set working by the script whenever any teammate is working, waiting or blocked, and idle when none is (unless it has a mission of its own).

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](images/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA. Below it, the audit log, shown as written.

**Plan**: the plan file, rendered as light markdown with its checkboxes. The page is opened from disk and cannot read a `.md`, so `sync` (and `note`, `tick`) copies the plan and audit text into `docs.js` next to `team.js` (`window.TEAM_DOCS = { plan, audit }`), and the page reloads it like `team.js`.

![Timeline view: per-teammate time bars and rework loops](images/team-timeline.png)

### Try it

Open `assets/team-view.html` directly to see the built-in sample data.

To drive a run by hand:

```sh
node scripts/team.mjs init --feature "Export" --roles prod,stk,eng,rev,qa   # prints DIR and LINK; --plan <file> works too
node scripts/team.mjs open --dir <DIR>
node scripts/team.mjs roster --dir <DIR>                     # id, role, model, effort table
node scripts/team.mjs phase --dir <DIR> planning             # preflight planning checkpoint building wrapup done
node scripts/team.mjs mission --dir <DIR> m1 --title "Export endpoint" --owner eng
node scripts/team.mjs mission --dir <DIR> m2 --title "Export UI" --owner eng --depends m1
node scripts/team.mjs docs --dir <DIR> --plan /abs/plan.md --audit /abs/plan.audit.md   # creates a missing audit with its sections
node scripts/team.mjs note --dir <DIR> orch "Chose SQLite"   # append to the audit, then sync
node scripts/team.mjs tick --dir <DIR> "Step 1:"             # tick the one open plan box with that text, then sync
node scripts/team.mjs sync --dir <DIR>                       # after Product changes the plan; also refreshes the page
node scripts/team.mjs next --dir <DIR>                       # missions ready to start: "m1 eng"
node scripts/team.mjs drift --dir <DIR> m1 --verdict updated "Added CSV export"
node scripts/team.mjs session --dir <DIR>                    # new session: prints COMPACT=<ids>
node scripts/team.mjs agent --dir <DIR> eng --compacted      # that agent compacted its chat
node scripts/team.mjs agent --dir <DIR> eng --status working --mission m1 --model "Sonnet 5.5" --effort high
node scripts/team.mjs msg --dir <DIR> orch eng "Build the export endpoint"
node scripts/team.mjs help    # every command and option
```

Tests: `node --test scripts/team.test.mjs`. `scripts/verify.sh` at the repo root runs every test, checks the example JSON and that every command the docs name exists; it runs on each PR.

### State file

Written by the script; shown here for reference. [`assets/team.example.json`](assets/team.example.json) is a full run.

| Key | Contents |
|---|---|
| `feature`, `plan`, `startedAt`, `updatedAt` | Run header |
| `audit` | Path of the audit file (like `plan`); `docs.js` holds both files' text |
| `phase` | `preflight` / `planning` / `checkpoint` / `building` / `wrapup` / `done` |
| `session` | Session number, starts at 1 |
| `drifts[]` | `[time, missionId, verdict, text]`, verdict `accepted` / `rejected` / `updated` / `escalated` |
| `agents[]` | `id`, `role`, `model`, `effort`, `tokens`, `status` (`working` / `waiting` / `blocked` / `idle` / `done`), `since`, `waitingOn`, `mission`, `queue`, `compact` (true while it must still compact), `history` of `[status, from, to]`, `log` of `[time, text]` |
| `missions[]` | `id`, `title`, `owner`, `state` (`queued` / `working` / `waiting` / `blocked` / `done`), `since`, optional `waitingOn`, `note`, `bounces`, `dependsOn` (mission ids) |
| `messages[]` | `[time, from, to, text]` |

All times are ISO 8601. The ids `orch`, `prod`, `stk`, `eng`, `rev`, `des`, `qa`, `dba` and `ops` have their own pixel-art look; any other id gets a generic one with `role` as its name.

## Files

```
SKILL.md                     the skill: entry point and gates
references/                  the phases: preflight, planning, execution, team-office
assets/team-view.html        Team office page (one static file, no build)
assets/team.template.js      starting state the script copies
docs.js                      (in the run folder) plan and audit text the page shows, written by sync
scripts/team.mjs             the only writer of team.js
scripts/team.test.mjs        its tests
assets/team.example.json     sample run
images/                      screenshots for this README
```
