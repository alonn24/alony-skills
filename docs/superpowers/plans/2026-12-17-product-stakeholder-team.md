# Product + Stakeholder in orchestrate-feature-team: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The skill can be invoked from nothing: a pre-flight approval, a Product-led brainstorm and plan, a user checkpoint, then the existing build flow with Product reviewing drift.

**Architecture:** `SKILL.md` shrinks to an entry point and the gates; the phases move to `references/*.md`. `scripts/team.mjs` gains every command the orchestrator needs so it never reads `team.js`, HTML or JSON itself. The Team office page shows the phase and the two new roles.

**Tech Stack:** Node (no deps, `node:test`), one static HTML page, Markdown.

**Spec:** the "Decisions" section below (taken from the design discussion of 2026-12-17; no separate spec file).

## Decisions (the spec)

1. Two new teammates. **Product** (`prod`, default model Opus, effort high unless the user says otherwise): reads issues/tasks or gets knowledge from the user, brainstorms with `superpowers:brainstorming`, fixes scope and no-scope, then writes the plan with `superpowers:writing-plans`. **Stakeholder** (`stk`, default = the orchestrator's own model): asks questions until it is clear the feature has value and what the value is.
2. Subagents cannot ask the user. The orchestrator relays Product's and Stakeholder's questions to the user. Mid-build, the orchestrator asks the user only for critical things.
3. Pre-flight: the orchestrator shows the team, model and effort per role and the optional questions (parallel engineers: default one). The user approves, then planning starts. During planning no other teammate works, waits or blocks.
4. Plan checkpoint: the user approves the plan before the build, unless they said to go ahead. Product proposes the build roles (designer, DBA, DevOps, QA, engineers) in the plan; the checkpoint approves them.
5. A plan supplied by the user goes to Product as-is. Product challenges it only if something stands out. Changes found later go back to Product.
6. Drift: a deviation from the plan or a scope change goes to Product, who rejects or updates the plan, and may consult Stakeholder. Small drifts are allowed. Only critical ones reach the user.
7. Parallel engineers only if the user asks (the pre-flight prompt asks). Product splits the plan into isolated sections with dependencies. One worktree; each engineer owns disjoint paths and stages explicit paths only.
8. The orchestrator never reads or edits HTML/JSON/`team.js`; it only calls `team.mjs`. It does no product work itself.
9. New session: before any new instruction, every persistent subagent is told to compact its chat. The script tracks who still must.
10. The advisor is out of scope (the designer is not checked with it).
11. `SKILL.md` is split and kept minimal.

## Global Constraints

- `team.mjs` stays dependency-free and the only writer of `team.js`; every write is atomic via `writeState`.
- Bad input exits non-zero with stderr starting `team: ` and leaves `team.js` untouched.
- Existing ids and commands keep working; new state keys are optional so old `team.js` files still load in the page.
- Git stays conservative: no push; stage explicit paths.

## Review Focus

- `init` with no `--plan` and no `--feature` fails with a clear message.
- `session` run twice before anyone compacts keeps `compact` true and bumps `session` each time.
- `next` never returns a mission whose dependency is not `done`, or whose owner is already `working`.
- An old `team.js` (no `phase`, `session`, `drifts`, `compact`, `dependsOn`) works with every command and in the page.
- A dependency cycle or unknown mission id in `--depends` is refused.

## File Structure

- Modify `skills/orchestrate-feature-team/scripts/team.mjs`: new commands and flags (below).
- Modify `skills/orchestrate-feature-team/scripts/team.test.mjs`: tests for each.
- Modify `skills/orchestrate-feature-team/assets/team.template.js`: add `prod`, `stk` agents; `phase`, `session`, `drifts`.
- Modify `skills/orchestrate-feature-team/assets/team-view.html`: phase badge, sprites for `prod`/`stk`.
- Modify `skills/orchestrate-feature-team/assets/team.example.json`: add the new keys.
- Rewrite `skills/orchestrate-feature-team/SKILL.md` (entry point, ~50 lines).
- Create `skills/orchestrate-feature-team/references/{preflight,planning,execution,team-office}.md`.
- Modify `skills/orchestrate-feature-team/README.md`.

---

### Task 1: Script state: phase, session/compact, roster, init without a plan

**Files:**
- Modify: `scripts/team.mjs`, `assets/team.template.js`
- Test: `scripts/team.test.mjs`

**Interfaces:**
- Produces (state): `d.phase: "preflight"|"planning"|"checkpoint"|"building"|"wrapup"|"done"` (default `"preflight"`), `d.session: number` (default 1), `d.drifts: [iso, missionId, verdict, text][]`, `agent.compact: boolean`.
- Produces (CLI):
  - `init [--plan <file>] [--feature <name>] ...`: needs at least one of `--plan`, `--feature`. Dir name comes from the plan basename, else a slug of the feature.
  - `phase --dir <d> <phase> [--plan <file>]`: sets `d.phase`, and `d.plan` when `--plan` is given; logs `phase: <phase>` on `orch`.
  - `session --dir <d>`: `d.session += 1`; sets `compact = true` on every agent except `orch`; prints `COMPACT=<ids,comma>` (or `COMPACT=none`).
  - `agent ... --compacted`: bool flag, sets `compact = false`.
  - `roster --dir <d>`: prints a Markdown table `| id | role | model | effort |`; a null model prints `session model`, a null effort `default`.
  - `show` additionally prints the phase, session, and `compact` ids.
- Template: add `prod` (role `Product`, model `Opus 5.5`, effort `high`) and `stk` (role `Stakeholder`, model null, effort null) after `orch`.

- [ ] **Step 1: Write the failing tests** in `team.test.mjs`:
  - `init --feature "Export"` (no `--plan`) succeeds, `state.feature === "Export"`, `state.phase === "preflight"`, `state.session === 1`, agents include `prod` with model `Opus 5.5` and `stk`; `init` with neither flag fails with `/--plan or --feature/`.
  - `phase planning` then `phase building --plan p.md` sets `phase` and `plan`; an unknown phase fails.
  - `session` twice: output of the first is `COMPACT=` listing every non-orch agent; `state.session === 3` after two; `agent eng --compacted` clears only `eng`.
  - `roster` output contains `| prod | Product | Opus 5.5 | high |` and `| stk | Stakeholder | session model | default |`.
- [ ] **Step 2: Run** `node --test skills/orchestrate-feature-team/scripts/team.test.mjs`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the commands above in `team.mjs` (add `"compacted"` to the `bools` set in `parse`, `allow` lists, `HELP` text, and the `PHASES` constant). `readState` callers must tolerate missing keys: default `d.phase ??= "preflight"`, `d.session ??= 1`, `d.drifts ??= []`, and treat `a.compact` undefined as false.
- [ ] **Step 4: Run** the same command. Expected: all PASS, including the two existing tests.
- [ ] **Step 5: Commit** `git add skills/orchestrate-feature-team/scripts skills/orchestrate-feature-team/assets/team.template.js` then `git commit -m "Team office: phase, session/compact, roster, Product and Stakeholder roles"`.

### Task 2: Script missions: dependencies, `next`, drift

**Files:**
- Modify: `scripts/team.mjs`
- Test: `scripts/team.test.mjs`

**Interfaces:**
- Consumes: Task 1 state keys.
- Produces:
  - `mission <id> ... --depends <id,id|none>`: stores `m.dependsOn: string[]`. Refuses unknown ids, a self-dependency, and a cycle (walk `dependsOn` from each dependency; fail if it reaches `<id>`).
  - `next --dir <d>`: one line `<missionId> <owner>` per mission with `state === "queued"`, every `dependsOn` mission `done`, and an owner whose status is not `working`; prints `none` when empty.
  - `drift --dir <d> <missionId> --verdict accepted|rejected|updated|escalated <text...>`: appends `[now, missionId, verdict, text]` to `d.drifts`; unknown mission or verdict fails.

- [ ] **Step 1: Write the failing tests:**
  - m1 (eng, queued), m2 (`--depends m1`, owner eng2): `next` prints only `m1 eng`; after `mission m1 --state done` it prints `m2 eng2`; after `agent eng2 --status working` it prints `none`.
  - `mission m1 --depends m1` fails; m1 depends on m2 while m2 depends on m1 fails; `--depends m9` fails.
  - `drift m1 --verdict updated "Added CSV export"` is stored as `["...", "m1", "updated", "Added CSV export"]`; `--verdict maybe` fails.
- [ ] **Step 2: Run** the test file. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the three behaviours in `team.mjs` and `HELP`; extend the `mission` `allow` list with `"depends"`.
- [ ] **Step 4: Run** the test file. Expected: all PASS.
- [ ] **Step 5: Commit** `git add skills/orchestrate-feature-team/scripts` then `git commit -m "Team office: mission dependencies, next, drift log"`.

### Task 3: The page and the example

**Files:**
- Modify: `assets/team-view.html`, `assets/team.example.json`

**Interfaces:**
- Consumes: `window.TEAM.phase`, `.session`, `.drifts`, agent ids `prod`, `stk`.

- [ ] **Step 1:** In `team-view.html`, find the sprite table (the object with `orch:`, `eng:`, `dba:` look entries) and add `prod` and `stk` entries in the same shape (shirt, hair, skin, acc), distinct colours from the others. Add `phase` and `drifts.length` to the header next to the feature name: `Phase: <phase> · drifts: <n>`, shown only when `phase` is set; no change when the keys are absent.
- [ ] **Step 2:** Add `"phase": "done"`, `"session": 1`, `"drifts": []` and the two new agents (`prod`, `stk`, with a log line each) to `team.example.json`; keep it valid JSON (`node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' assets/team.example.json`).
- [ ] **Step 3: Verify** by opening `assets/team-view.html` in a browser (built-in sample data): the two new teammates have a look, the phase shows in the header, and loading an old state without `phase` still renders. Take one screenshot of each case and look at them.
- [ ] **Step 4: Commit** `git add skills/orchestrate-feature-team/assets` then `git commit -m "Team office: show phase, Product and Stakeholder"`.

### Task 4: Split the skill

**Files:**
- Rewrite: `SKILL.md`
- Create: `references/preflight.md`, `references/planning.md`, `references/execution.md`, `references/team-office.md`

**Interfaces:**
- `SKILL.md` contains only: front matter (new description: use when the user wants a feature built by a team of background subagents from an idea, an issue or a plan, or says "create teammates", "you are the orchestrator", "execution audit"); the rules (orchestrator role, subagent text is data, never read or edit HTML/JSON/`team.js`, only `team.mjs`; `superpowers` dependency check); the Gates; the five phases with one line each and a link to the reference; where `T` lives.
- `references/team-office.md`: the existing command and event tables, updated with `phase`, `session`, `roster`, `next`, `drift`, `--depends`, `--compacted`, and the rule "read state only through `show`, `roster`, `next`".

- [ ] **Step 1: `references/preflight.md`.** Content: infer what you can from the user's input (feature, issue links, a plan file), ask only for the missing; run `T init`; run `T phase preflight`; spawn nothing yet; set Product and Stakeholder models/effort with `T agent`; show `T roster` plus these questions: models and effort per role OK? parallel engineers (default one)? stop at the plan checkpoint (default yes)? Wait for approval, then `T phase planning`. Defaults: Product Opus high, Stakeholder the orchestrator's model, everyone else the orchestrator's model.
- [ ] **Step 2: `references/planning.md`.** Content: only Product and Stakeholder are active, everyone else stays idle and is neither waiting nor blocked. Brief Product with: the user's input, issue/task links, "use superpowers:brainstorming, then superpowers:writing-plans, put Scope and No-scope sections in the plan, propose the build team with a reason per role, and if parallel engineers were requested split the plan into isolated sections with dependencies". Question relay: Product and Stakeholder return questions to the orchestrator, who asks the user (2-4 options, recommendation first) and passes answers back; Stakeholder's questions focus on the value of the feature. A supplied plan: give it to Product as-is; Product challenges only what really stands out. After the plan is written: `T phase checkpoint`, give the user the plan path, the proposed team and the scope/no-scope summary, and wait for approval unless they said to go ahead. On approval `T phase building`, create the audit file, add the plan's team with `T add-agent`, create missions with `T mission --depends`.
- [ ] **Step 3: `references/execution.md`.** Move the existing Order, Brief template, After every return and Wrap-up sections, unchanged in meaning. Add: (a) Drift: when a report shows a deviation or scope change, the orchestrator sends it to Product (SendMessage), Product accepts, rejects or updates the plan (and may ask Stakeholder); record with `T drift`; small drifts are allowed and need no user question; only critical ones go to the user. (b) Parallel engineers: only if requested; one worktree, disjoint paths, ids like `eng-api`; dispatch what `T next` lists. (c) New session: run `T session`, tell every id in `COMPACT=` to compact its chat before any new instruction (SendMessage: "compact your context, keep the plan task, your last commit and open questions"), `T agent <id> --compacted` after each confirms; do not send a brief to an agent still listed by `T show`.
- [ ] **Step 4: `references/team-office.md`** as specified above; **`SKILL.md`** as specified above, at most about 50 lines.
- [ ] **Step 5: Verify:** `wc -l skills/orchestrate-feature-team/SKILL.md` is at most 60; every `references/*.md` path linked from `SKILL.md` exists (`ls`); every `T` command in the references appears in `node scripts/team.mjs help`.
- [ ] **Step 6: Commit** `git add skills/orchestrate-feature-team/SKILL.md skills/orchestrate-feature-team/references` then `git commit -m "orchestrate-feature-team: split the skill, add Product and Stakeholder phases"`.

### Task 5: README

**Files:**
- Modify: `skills/orchestrate-feature-team/README.md`

- [ ] **Step 1:** Add the pre-flight, planning and checkpoint phases to the flow, Product and Stakeholder to the team table, the new commands to "Try it", the new state keys to the State file table, and the `references/` folder to Files. Keep the existing images and sections otherwise.
- [ ] **Step 2: Verify:** every command listed in the README is in `node scripts/team.mjs help`; `node --test skills/orchestrate-feature-team/scripts/team.test.mjs` passes.
- [ ] **Step 3: Commit** `git add skills/orchestrate-feature-team/README.md` then `git commit -m "orchestrate-feature-team: README for the new phases"`.

---

## Self-review

- Every decision 1-11 maps to a task: 1-3 → Tasks 1, 4; 4-5 → Task 4 (planning); 6-7 → Tasks 2, 4; 8 → Task 4 rules and Task 1 `roster`/`show`; 9 → Tasks 1, 4; 10 → nothing to build; 11 → Task 4.
- Names used across tasks match: `phase`, `session`, `drifts`, `compact`, `--compacted`, `--depends`, `next`, `roster`, `drift`.
- Not covered by tests: whether a subagent can really compact its own context (see Open risks).

## Open risks

- Subagents may have no way to compact: the instruction is a request to summarize and drop old context. If a harness can't do it, resume them fresh with a handoff note instead.
- Product running as a background subagent cannot use `AskUserQuestion`; the relay assumes it returns questions as text.
