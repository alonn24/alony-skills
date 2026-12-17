# Snyk audit fixes for orchestrate-feature-team: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Clear or neutralise the three Snyk findings (verdict Fail, CRITICAL) on https://www.skills.sh/alonn24/alony-skills/orchestrate-feature-team/security/snyk with the smallest wording and script changes, without losing behaviour.

**Architecture:** Text edits in `SKILL.md`, `references/execution.md`, `references/team-office.md`, `README.md`, `../../README.md`; at most one small change in `scripts/team.mjs` (`open`) if the user picks it. No new files.

**Tech Stack:** Markdown, Node (`node --test scripts/team.test.mjs`).

## Scope

- E004 (CRITICAL): reword the brief template line in `references/execution.md:6`.
- W012 (MEDIUM): narrow how the `superpowers` dependency is stated and installed (`SKILL.md:8`, `README.md:7`, `../../README.md` install table and steps, `references/planning.md:7`). Also state that `impeccable` (`execution.md` "Order") is optional.
- W013 (MEDIUM): make the docs and, if chosen, `team.mjs open` say and do exactly what happens: a static `file://` page, no server, browser only on the user's yes.
- Re-run `node --test scripts/team.test.mjs` and grep the skill for the old phrases.

## No-scope

- No change to the Team office page, `team.js` format, roster, phases or any other command.
- No vendoring or rewriting of superpowers skills (only if the user picks W012 option C).
- No push, merge or PR. The Snyk rescan happens on skills.sh after the user pushes; it cannot be run locally, so the final report says "rescan not run".
- No fix for Snyk's other (non-listed) warnings, no new security tooling.

## Findings, options, recommendation

### E004 CRITICAL, "split compound git commands" (`references/execution.md:6`)

Current text: `"Run plain, separate git commands from the worktree. No \`cd && git\` compounds." (They get refused in worktree sessions.)`

Likely a false positive in spirit: it is a style rule for a git quirk, not an injected instruction. But the parenthetical ("they get refused") reads as teaching agents to route around a harness refusal, which is what Snyk flagged. Cheap to fix, so fix it.

- **A. Reword as a plain instruction (recommended).** `Run each git command as its own call with \`git -C <worktree> ...\`; no \`cd\` chains.` Drops the refusal wording and the "workaround" framing, and `git -C` removes the need for `cd` entirely, so nothing is being avoided.
- B. Delete the line. Smallest, but agents then hit the refusal and improvise, which is worse.
- C. Keep it and add "if refused, stop and report". Still mentions refusals, may keep the flag.

### W012 MEDIUM, unverifiable external dependency (`SKILL.md:8`, READMEs)

Real but inherent: the skill genuinely builds on `superpowers:*`. Two things make it look worse than it is: the `npx skills add -g obra/superpowers` line pulls from a personal GitHub repo with no pin, and the skill text itself tells the agent to tell the user to install it.

- **A. Keep the dependency, remove the unpinned path from the skill text (recommended).** In `SKILL.md`: "If `superpowers` is not installed, stop and tell the user it is required (install steps: the repo README)." Keep only `claude plugin install superpowers@claude-plugins-official` (official marketplace) in the READMEs, drop the `npx ... obra/superpowers` alternative, and add one line: review the plugin before installing. Residual: Snyk may still note the dependency (accepted risk; say so in the README).
- B. Only soften wording, keep both install commands. Least work, most likely to stay flagged.
- C. Vendor or inline the five superpowers procedures into `references/`. Removes the dependency but forks and ages upstream skills, and about 10x the work. Not recommended.

### W013 MEDIUM, "persistent background local HTTP server, can launch a browser"

**Probably a false positive in part.** There is no server: `team.mjs init` copies a static page to a temp folder and prints a `file://` link (`team.mjs:168`), and the page re-reads `team.js` every 2 seconds (`team-office.md:3` says "no server"). Nothing listens on a port and nothing stays running. The accurate part: `T open` spawns a detached `open`/`xdg-open`/`start` (`team.mjs:171-178`), and it is opt-in (`preflight.md` step 5 asks first).

- **A. Docs-only clarification (recommended first step).** In `team-office.md` and both READMEs say: "No server and no background process. `T init` writes files to a temp folder; `T open` launches your browser only after you say yes." In `preflight.md` step 5 say the agent must not run `T open` without an explicit yes. The scanner may be reading the 2 s reload as polling a server, so state "the page reads a local file, not a URL".
- B. A plus: change `open` to print the link and not spawn anything (delete `spawn`, `detached`, `unref`; update help text and any test). Removes the only "launch" behaviour; costs the one-command convenience (the user clicks the link).
- C. B plus drop the `open` command from the docs. Same as B with less surface.

Recommendation: A now. If the rescan still flags W013, do B as a follow-up. (Asked of the user below, since B changes behaviour.)

## Build team

| Role | Decision | Reason |
|---|---|---|
| Engineer (`eng`) | **On** | Doc edits across 6 files plus the optional small `open` change and test run. One engineer, no parallelism: the edits are small and touch shared READMEs. |
| Reviewer (`rev`) | **On** | Always on the team. Read-only pass focused on the wording: no leftover "refused/workaround/obra" text, and that no claim in the docs is untrue (for example "no server"). |
| QA (`qa`) | **Skip** | No new end-to-end behaviour. `node --test scripts/team.test.mjs` plus a grep, run by the engineer and re-run by the orchestrator, is enough. Add QA only if B/C is chosen and `open` should be tried by hand on macOS. |
| Designer (`des`) | **Skip** | No UI change; the Team office page is untouched. |
| DBA (`dba`) | **Skip** | No schema, queries or data. |
| DevOps (`ops`) | **Skip** | No CI, deploy or env change. The rescan runs on skills.sh after a push the user controls. |

Parallel engineers: no.

## Tasks

### Task 1: E004 reword
**Files:** Modify `skills/orchestrate-feature-team/references/execution.md:6`
- [ ] Replace the line with option A text (above).
- [ ] `grep -rn "refused\|compound" skills/orchestrate-feature-team` returns nothing about git.
- [ ] Commit by explicit path: `git add skills/orchestrate-feature-team/references/execution.md`.

### Task 2: W012 dependency wording
**Files:** Modify `skills/orchestrate-feature-team/SKILL.md:8`, `skills/orchestrate-feature-team/README.md:7`, `README.md` (install table row, step 1, the `npx ... obra/superpowers` line, verify line)
- [ ] Apply option A in each file; keep the official-marketplace command only.
- [ ] `grep -rn "obra" skills README.md` shows only the repo link in the table, or nothing, as agreed.
- [ ] Commit by explicit paths. Note: root `README.md` already has unrelated uncommitted edits (symlink instructions); stage it only if the user agrees to include them, else use `git add -p` on the superpowers hunks only.

### Task 3: W013 clarification (and `open` if the user picks B/C)
**Files:** Modify `references/team-office.md`, `references/preflight.md`, `skills/orchestrate-feature-team/README.md`; for B/C also `scripts/team.mjs` (lines 36, 171-178) and `scripts/team.test.mjs`
- [ ] Write the "no server, no background process, browser only on yes" sentence; add the explicit-yes rule in preflight step 5.
- [ ] If B/C: make `open` print the link only; update help text and docs listing `T open`.
- [ ] `node --test skills/orchestrate-feature-team/scripts/team.test.mjs` passes (paste counts).
- [ ] Commit by explicit paths.

### Task 4: Review and report
- [ ] Reviewer reads the three diffs; orchestrator re-runs the grep and tests and lists "Rescan not run" under Not run by anyone.
