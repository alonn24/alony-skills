# orchestrate-feature-team

Builds a feature with a team of background subagents, from an idea, an issue or a plan. The orchestrator briefs, relays, verifies, records and reports. It does not write product code or do product work.

![Team office: a live view of an agent team running a plan](images/team-office.png)

**Requires** [superpowers](https://github.com/obra/superpowers) (a required, known dependency: install it with `claude plugin install superpowers@claude-plugins-official`; the skill stops if it is missing); [impeccable](https://github.com/pbakaus/impeccable) is required when the plan changes UI (the Designer makes the mockups with it) and optional otherwise. See the [install guide](../../README.md#install).

**No server, no background process:** the Team office page is a static file in a temp folder that reads a local file; the browser opens only after you say yes.

**Triggers:** "create teammates", "you are the orchestrator", "execution audit", or asking for a feature to be built by a team of subagents from an idea, an issue or a plan.

**Builds on** `superpowers:subagent-driven-development`, with these differences:

- Product (`prod`) brainstorms and writes the plan; Stakeholder (`stk`) asks until the value of the feature is clear. Subagents can't ask you, so the orchestrator relays their questions as 2-4 options. Mid-build it asks you only for critical things.
- The orchestrator is a router: it never searches code. It sends each question to the teammate who owns it, then shows the answers as a short, attributed synthesis (tables, diagrams or charts where the content has a shape) and passes your messages on verbatim. See [`references/relay.md`](references/relay.md).
- The team is proposed in the plan and roles persist across rounds: builders and QA are resumed, not respawned.
- The build waits for your approval at the plan checkpoint, unless you said to go ahead.
- UI is designed before it is built: the Designer makes mockups with impeccable, a fresh agent critiques them, and you approve them at a design checkpoint or ask for another round. A go-ahead on the plan, a deadline or a "tiny" change doesn't skip it; only you can, in your own words. The script refuses to enter building until a design decision is recorded.
- Deviations from the plan go back to Product, who accepts, rejects or updates the plan.
- Git stays conservative: no push, merge or force-push unless you ask, and teammates stage explicit paths only.

**Phases** (details in [`references/`](references/)):

1. **Pre-flight**: the orchestrator shows the team with model and effort per role and asks: parallel engineers (default one), stop at the checkpoint (default yes). You approve, nothing else is spawned yet.
2. **Planning**: only Product and Stakeholder work. Product brainstorms (`superpowers:brainstorming`), fixes scope and no-scope, and writes the plan (`superpowers:writing-plans`). A plan you supply goes to Product as-is.
3. **Checkpoint**: you get the plan, the proposed team, the scope summary and the UI surfaces it changes, and approve.
4. **Design** (when the plan changes UI): the Designer runs impeccable (`shape`, then a direction and mockups of every screen and state), a fresh agent critiques the mockups, and you approve them or ask for another round. Nothing is built before that. If impeccable wants you to pick a direction on its decision page, the orchestrator sends you the link.
5. **Building**: the flow below, with drift sent to Product.
6. **Wrap-up**: sweep, leftovers, final report.

**Flow (building):** build (engineer, plus DBA and DevOps when needed, UI to the approved mockups) → reviewer (read-only) → builders fix → designer passes: fidelity to the mockups, then polish (UI only) → QA once, last (if on the team) → final verification → report.

**Audit:** a `<plan>.audit.md` file next to the plan holds the rules in force, the timeline, the pending list and a handoff log. After every return the orchestrator has the reviewer or QA re-run the cheap gates (git log/status, type check, unit suite, line caps) and keeps three separate lists: *Verified by reviewer or QA*, *Reported only*, *Not run by anyone*.

## Your team

Name the roles you want and that is the team ("add a security reviewer", "two engineers: API and web"). If you don't, Product proposes the build roles from this list by what the plan changes:

| Role | On the team when |
|---|---|
| Product | Always (default: the latest Opus or a better model, effort high) |
| Stakeholder | Always (runs on the orchestrator's model) |
| Engineer | Always |
| Reviewer | Always (style and security) |
| Designer | The plan changes UI, of any size: mockups before the build, fidelity passes after |
| QA | There is behavior to test end to end |
| DBA | The plan changes the schema, migrations, queries or data |
| DevOps | The plan changes infra, CI, deploy or environment config |

The plan lists the chosen roles with a reason for each, and the skipped ones with why, so approving the plan at the checkpoint approves the team too. Parallel engineers only if you ask: Product splits the plan into isolated sections with dependencies, each engineer owns disjoint paths in one worktree. The DBA and DevOps build their own parts like the engineer: in parallel, or first when the engineer depends on their change. The reviewer reviews everyone's work. You can change the team mid-run.

## Team office

The orchestrator never edits the page's data by hand. It calls [`scripts/team.mjs`](scripts/team.mjs) (Node, no dependencies): `init` copies the page and a fresh `team.js` to a temp folder, `$TMPDIR/team-office/<plan-or-feature-name>/`, so nothing lands in your repo, and prints the link, which the orchestrator offers to open. Then one command per event (`agent`, `mission`, `msg`, `log`, `add-agent`, `remove-agent`, `phase`, `session`, `drift`, `design`, `docs`, `note`, `tick`) updates `team.js`, the audit or the plan's boxes; `sync` copies the plan and audit into the page; `show`, `roster` and `next` only read. A mission set `done` frees its owner, and phase `done` ends every teammate. The script checks every value and writes the file atomically.

No server is needed. `team.js` is plain JSON behind one prefix, `window.TEAM = { ... };`. Browsers won't let a page opened from disk read a JSON file, but they do let it load a script, so the page reloads `team.js` as a script every 2 seconds and redraws when it changed.

**Office**: each teammate at a desk with their current mission, arrows for who is waiting on whom, and a red banner naming the bottleneck. It is drawn as a dark pixel-art game HUD, and achievement toasts pop up when a mission lands first try, a teammate finishes, or a bottleneck clears. Click a desk for its mission log and messages. This is the screenshot at the top.

Each desk also shows the teammate's model, thinking effort and tokens used so far; the header shows the run's start time and total tokens. The orchestrator's desk is working only while it talks to you, asks, decides or verifies, and idle otherwise, even while teammates work.

**Kanban**: every mission by state (queued, in progress, waiting, blocked, done), with owner, time in state and rework bounces.

![Kanban view: missions grouped by state](images/team-kanban.png)

**Timeline**: where each teammate's time went (working, waiting, idle, done) and which missions looped back through QA. Below it, the audit log, shown as written.

**Plan**: the plan file, rendered as light markdown with its checkboxes. The page is opened from disk and cannot read a `.md`, so `sync` (and `note`, `tick`) copies the plan and audit text into `docs.js` next to `team.js` (`window.TEAM_DOCS = { plan, audit }`), and the page reloads it like `team.js`.

![Timeline view: per-teammate time bars and rework loops](images/team-timeline.png)

**Design**: the design decision on top: your words when you approved a round, your words when you skipped design, the plan's "No UI change", or, in amber, a round waiting for your call. Below it, every round of mockups, newest first, with its time, critique score and note. HTML sketches show live in a sandboxed frame and images as images, at desktop or phone size; the approved files carry a SPEC tag, and a file that is gone shows as missing. The page only shows the decision: you approve in the chat.

![Design view: the approved round with your words, and each round of mockups](images/team-design.png)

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
node scripts/team.mjs design --dir <DIR> round --mocks /abs/mocks/a.html,/abs/mocks/b.html --score 31   # mockups shown to you
node scripts/team.mjs design --dir <DIR> approve --mocks /abs/mocks/b.html "B, with the bigger chart"   # your words; or: skip "<words>" / none "<why no UI>"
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
| `phase` | `preflight` / `planning` / `checkpoint` / `design` / `building` / `wrapup` / `done` |
| `design` | `rounds[]`: `n`, `at`, `mocks[]` (`path`, `url`), optional `score`, `note`. `decisions[]`: `kind` (`approved` / `skipped` / `none`), `at`, `words`, and for `approved` the `round` and `mocks[]`. The last decision is current; `building` needs one |
| `session` | Session number, starts at 1 |
| `drifts[]` | `[time, missionId, verdict, text]`, verdict `accepted` / `rejected` / `updated` / `escalated` |
| `agents[]` | `id`, `role`, `model`, `effort`, `tokens`, `status` (`working` / `waiting` / `blocked` / `idle` / `done`), `since`, `waitingOn`, `mission`, `queue`, `compact` (true while it must still compact), `history` of `[status, from, to]`, `log` of `[time, text]` |
| `missions[]` | `id`, `title`, `owner`, `state` (`queued` / `working` / `waiting` / `blocked` / `done`), `since`, optional `waitingOn`, `note`, `bounces`, `dependsOn` (mission ids) |
| `messages[]` | `[time, from, to, text]` |

All times are ISO 8601. The ids `orch`, `prod`, `stk`, `eng`, `rev`, `des`, `qa`, `dba` and `ops` have their own pixel-art look; any other id gets a generic one with `role` as its name.

## How it works

### Under the hood

The page is a window onto files, not a program. Four pieces:

1. **The orchestrator reports its own state.** After each event (briefing a teammate, a report coming back, a phase change, a drift verdict) it runs one `team.mjs` command. Nothing watches the agents from outside.
2. **`team.mjs` is the only writer.** It reads `team.js`, validates the change, and writes the whole file to `team.js.tmp`, then renames it over `team.js`. The rename is atomic, so a reader sees either the old file or the new one, never half of one.
3. **`team.js` is JSON wrapped as a script**: `window.TEAM = { ... };`. A page opened from disk (`file://`) can't `fetch` a JSON file, but it can load a `<script>`, so the script wrapper is what makes the no-server setup work.
4. **The page polls.** Every 2 seconds it adds a `<script src="team.js?t=<now>">` tag (the timestamp defeats the cache), reads `window.TEAM`, removes the tag, and redraws only if the JSON changed. `docs.js` (plan and audit text, written by `sync`) is polled the same way.

How it handles failure:

- A read caught mid-write that fails to parse leaves `window.TEAM` undefined, and the page keeps the last good data.
- After 3 failed loads in a row it shows "lost"; it recovers by itself when the file comes back.
- A render error keeps the last good frame.
- A 30-second timer redraws so counters like "working for 12m" keep moving between updates.
- The page is read-only. Nothing flows from the page back to the agents; you talk to the orchestrator in the terminal.

Everything lives in a temp folder (`$TMPDIR/team-office/<name>/`), never your repo. `open` is a plain `open` / `xdg-open` / `start` of the file link, run only after you say yes. No process outlives the script call.

### Why this approach

Before settling on it, we looked at the alternatives:

| Alternative | Why not |
|---|---|
| **Hook-fed dashboards** (disler's multi-agent observability, agents-observe, Tarsa and similar) | Hooks see tool calls and subagent start/stop. They can't see what the team knows: who is waiting on whom, mission dependencies, QA bounces, drift verdicts, the plan's checkboxes, the audit. They also need a collector process, often a database or Docker. |
| **Local server with SSE or WebSocket** | Gives instant push and a way to send input from the page. The cost is a background process to start, stop and clean up, and a port. The 2-second poll is already fast for steps that take minutes. |
| **Claude Code's agent view and agent teams split panes** | Official and free, but they show raw sessions. They have no roles, missions or plan, and split panes need tmux or iTerm2. |
| **Statusline plugins** | One terminal line can't show a team, a plan or a timeline. |
| **An MCP App** (`ui://` resource rendered by the host) | It needs a real MCP server, and we found no evidence that Claude Code renders MCP Apps (Claude Desktop and claude.ai do). It would tie the skill to one host. |

What we chose, and what it costs:

- **Richer data.** The orchestrator knows things no hook can give: mission ownership, dependencies, rework, drift decisions, tokens per round, the plan and its audit.
- **Minimal.** Two plain files and one dependency-free script. No server, no daemon, no install, no ports.
- **Safe to hand around.** The page and the state are static files in a temp folder, so there is nothing to start, stop or leave running.
- **Cost: the state is only as fresh as the orchestrator's last command.** If it forgets to report, the page is stale. The skill's rules tell it to report on every event, and `team.mjs show` and `roster` let it check its own record. Hooks could cover that gap later without breaking this design.
- **Cost: the updates lag by up to 2 seconds and the page is read-only.**

## Files

```
SKILL.md                     the skill: entry point and gates
references/                  the phases: preflight, planning, design, execution, team-office
assets/team-view.html        Team office page (one static file, no build)
assets/team.template.js      starting state the script copies
docs.js                      (in the run folder) plan and audit text the page shows, written by sync
scripts/team.mjs             the only writer of team.js
scripts/team.test.mjs        its tests
assets/team.example.json     sample run
images/                      screenshots for this README
```
