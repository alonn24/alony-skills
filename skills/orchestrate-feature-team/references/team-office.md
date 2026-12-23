# Team office

A live page of the run. No server and no background process: the page reads a local file (`team.js`, every 2 seconds), not a URL. `T init` only writes files to a temp folder; `T open` launches the browser, and only after the user says yes. `T <command>` is notation for `node <skill>/scripts/team.mjs <command>`, not a shell variable. Shell state does not persist between Bash calls: write the full command each time, or start each call with the function `T(){ node <skill>/scripts/team.mjs "$@"; }` (a function, never `$T`). The script validates input and writes atomically. Never write or read `team.js`, the HTML or the JSON yourself: read state only through `T show`, `T roster`, `T next`. If a command fails, read its error and fix the call; don't edit the file instead.

`T init` copies the page and a fresh `team.js` to a temp folder, never the repo, and prints `DIR=` and `LINK=`. Pass DIR as `--dir` to every later call. Record DIR and LINK in the audit.

## Roles

| Role | id | On the team when | Does |
|---|---|---|---|
| Product | `prod` | Always | Brainstorms, fixes scope, writes the plan, judges drift |
| Stakeholder | `stk` | Always | Asks until the value of the feature is clear |
| Engineer | `eng` | Always | Builds application code |
| Reviewer | `rev` | Always | Read-only style and security review of everything built |
| Designer | `des` | The plan changes UI, of any size | Mockups before the build (`impeccable`), then fidelity and polish passes after it |
| QA | `qa` | There is behavior to test end to end | Tests once, last |
| Monkey tester | `monk` | The user asks for a monkey test | Mashes buttons and inputs at random to find crashes; reports repro steps, fixes nothing |
| DBA | `dba` | Schema, migrations, queries or data change | Builds the DB changes |
| DevOps | `ops` | Infra, CI, deploy or environment config change | Builds the infra changes |

The team is Product's proposal in the plan, approved at the checkpoint. The user can add, rename or drop teammates at any time; add a role yourself only by asking. Teammate model and effort: what you pass when you spawn it (for example `"Sonnet 5.5"`, `high`). If none, it runs on your model: give that, effort `default`. For yourself, give your own model only.

## Events

A teammate's own current mission follows its `working`, `waiting` and `blocked` status, so the Kanban needs no second call.

| Event | Command |
|---|---|
| Phase changes | `T phase --dir <DIR> <preflight\|planning\|checkpoint\|design\|building\|wrapup\|done> [--plan <file>]` (`done` sets every agent done; `building` is refused until a design decision is recorded) |
| Mockups shown to the user | `T design --dir <DIR> round --mocks <file,file> [--score <n>] [--note "<what changed>"]` (files must exist) |
| Design decision | `T design --dir <DIR> approve --mocks <file,file> "<the user's words>"` (each file from a recorded round), `T design --dir <DIR> skip "<the user's words>"`, or `T design --dir <DIR> none "<why there is no UI>"` (refused while `des` is on the team). The last one recorded is current |
| You brief a teammate | `T agent --dir <DIR> eng --status working --mission m1 --queue none` + `T mission --dir <DIR> m1 --state working` + `T msg --dir <DIR> orch eng "<one-line brief>"` |
| A teammate starts waiting on another | `T agent --dir <DIR> qa --status waiting --waiting-on eng` |
| A teammate reports back | `T msg --dir <DIR> eng orch "<one-line report>"` + `T log --dir <DIR> eng "<what it did, e.g. commit a1f3c>"` + `T agent --dir <DIR> eng --status idle --add-tokens <n>` |
| A teammate goes back to a mission (fix round, follow-up) | `T agent --dir <DIR> eng --status working --mission m1`. Always pass `--mission`: it reopens the done card. Without it the Kanban does not move |
| A mission is done | `T mission --dir <DIR> m1 --state done` (its owner goes idle with no mission if m1 was its current one) |
| QA sends work back | `T mission --dir <DIR> m1 --state working --bounce` |
| Mission with dependencies | `T mission --dir <DIR> m2 --title "..." --owner eng2 --depends m1` (`--depends none` clears) |
| What can start now | `T next --dir <DIR>` |
| Deviation from the plan | `T drift --dir <DIR> m1 --verdict accepted\|rejected\|updated\|escalated "<text>"` |
| New session | `T session --dir <DIR>`, then `T agent --dir <DIR> <id> --compacted` per agent |
| Teammate finished for the run | `T agent --dir <DIR> des --status done --mission none` |
| Team changes | `T add-agent --dir <DIR> sec --role "Security reviewer"` or `T remove-agent --dir <DIR> des` |
| Your own work | Never automatic. Only while you talk to the user, ask a question, discuss, decide or verify: `T agent --dir <DIR> orch --status working` + `T log --dir <DIR> orch "<line>"`; set it idle right after, and while teammates work. A long task can have a mission: `T mission --dir <DIR> m9 --title "Final gates" --owner orch` + `T agent --dir <DIR> orch --status working --mission m9` |
| Register the plan and audit files | `T docs --dir <DIR> --plan <file> --audit <file>` (absolute paths; a missing audit is created with its sections) |
| Copy plan and audit into the page | `T sync --dir <DIR>` (also refreshes the page copy; prints `SYNCED plan=<n\|-> audit=<n\|->`) |
| Tick a plan step | `T tick --dir <DIR> [--report-only] "<unique step text>"` (fails unless exactly one open box matches; then syncs) |
| Record a decision in the audit | `T note --dir <DIR> orch "<decision>"` (appends a timestamped line, then syncs) |
| Show state | `T show --dir <DIR>` (phase, session, who must compact, design decision) and `T roster --dir <DIR>` |

The page's Plan tab and the audit log under Timeline show the files' text as written, copied into `docs.js` by `T sync`. `note` and `tick` sync for you; run `T sync` after any other plan change (Product's commits) and when the page looks old: it also re-copies the current page into DIR. Never read the md or `docs.js` for the page's sake.

`--add-tokens` takes the total tokens the subagent's result or completion notice reports, per round; they add up. When nothing is reported, leave it out; never estimate.
