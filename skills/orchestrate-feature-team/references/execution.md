# Execution and wrap-up

## Brief template

- Goal and exact plan tasks; worktree path.
- "Run each git command as its own call with `git -C <worktree> ...`; no `cd` chains."
- TDD: paste the failing run in the report, then the passing run.
- Commit per task, by explicit path. No push. No e2e unless you are QA.
- UI tasks: the approved mockups (the files from `T design approve`) and the direction contract are the spec. Match their layout, hierarchy, copy and states; a screen or state they don't show, or any change from them, is drift: report it, don't invent it.
- Evidence the reviewer will re-run (type check, full unit suite, build, line caps, `git status`); cite `file:line` for every claim about the code, so the orchestrator can relay it unchecked.
- Report format: commit SHAs; commands run with counts; deviations; what you did NOT verify; changed user-visible strings and selectors; any data you touched.

Resume the builders and QA with SendMessage across rounds; spawn the reviewer, critique agents and first designer pass fresh. Product and Stakeholder stay resumable.

## Order

(design phase, before any of this: [design.md](design.md)) -> build -> reviewer (read-only) -> builders fix -> designer pass 1: fidelity to the approved mockups (`impeccable` `comp-diff` for image comps, captures side by side for HTML sketches) -> engineer fixes -> polish rounds within the approved direction (`impeccable`) -> designer pass 2 -> QA once, last, on frozen selectors -> final verification -> report.

Skip roles not on the team. "Build" is the engineer plus the DBA and DevOps when on the team, each on its own tasks. DBA goes first when the engineer's tasks depend on the schema change; DevOps goes first the same way for infra. The reviewer (style + security, one pass after the build) reviews all of it; each builder fixes its own findings. Do not start QA while UI decisions are open.

## Parallel engineers

Only if the user asked in pre-flight. One worktree; each engineer owns disjoint paths and stages explicit paths only. Ids like `eng-api`, `eng-web`. Dispatch what `T next --dir <DIR>` lists (`<missionId> <owner>` per line, or `none`): it never lists a mission whose dependency is not done or whose owner is already working.

## After every return

1. Do not run the gates yourself. Ask the reviewer (or QA) to re-run the cheap gates and report counts, not "passes": `git log <base>..HEAD`, `git status`, `git show --stat <sha>`, type check, full unit suite, `wc -l` on capped files.
2. Keep three lists in the audit, never merged: Verified by reviewer or QA / Reported only / Not run by anyone.
3. A red test run that was not pasted is "red step not seen". A failure called "pre-existing" needs one run on the base branch or is "unconfirmed".
4. Ask the designer or QA to open at least one screenshot per distinct state before saying the visuals are fine.
5. Record the round in the audit with `T note --dir <DIR> orch "<text>"`: Asked / Came back / Verified / Not verified / Flags for the user, and every decision. Tick plan boxes with `T tick --dir <DIR> [--report-only] "<step text>"`. Both sync the page; never open the plan or audit to edit them.
6. If an agent could not do something (login wall, tool no-op), fix the blocker for it or measure with another agent. Never accept an estimate as a measurement.
7. If the report shows a deviation from the plan or a scope change, see Drift.

## Drift

Send the deviation to Product (SendMessage) and set `prod` `working` while it judges (`T agent --dir <DIR> prod --status working`; back to `idle` with `--add-tokens <n>` when it answers). Product accepts, rejects or updates the plan, and may consult Stakeholder. If no mission matches, log it against the nearest one. Record it with `T note` (the verdict and why) and `T drift --dir <DIR> m1 --verdict accepted|rejected|updated|escalated "<text>"`. On `rejected` the owner reworks: `T mission --dir <DIR> <id> --state working --bounce`. Small drifts are allowed and need no user question. Only critical ones go to the user (verdict `escalated`). Changes found later go back to Product.

A visual deviation from the approved mockups goes to the Designer first. If it needs a different design, it is a new design round: new mockups, `T design --dir <DIR> round`, the user's approval at the design checkpoint and `T design --dir <DIR> approve`, before it is built.

## New session

A new session starts when the conversation is resumed or cleared. Before any new instruction: `T session --dir <DIR>`. It flags only agents that ever ran (never-spawned ones are skipped) and prints `COMPACT=<ids>` (or `COMPACT=none`). Tell every listed id: "compact your context, keep the plan task, your last commit and open questions" (SendMessage). After each confirms, `T agent --dir <DIR> <id> --compacted`. Do not send a brief to an id still listed as `compact=` by `T show --dir <DIR>`. If a harness cannot compact, resume the agent fresh with a handoff note.

## Wrap-up

`T phase --dir <DIR> wrapup`, then:

1. Sweep every plan checkbox with `T tick`; stale ones are the usual miss.
2. List leftovers: dev data, untracked files, unverified claims, shared-style side effects on other pages.
3. Commit only what the user named, push only on request, confirm servers are up if the user asked for them to stay.
4. `T phase --dir <DIR> done` (it sets every teammate `done` with no mission; check with `T show --dir <DIR>`), and tell the user the Team office link and that its files stay in the temp folder.
5. Final report: what shipped, where it lives, the design decision (the approved round and mockups with the user's words, or skip/none with theirs) and how the build matched the mockups, what was checked by you versus reported, what is open, and the exact next command.
