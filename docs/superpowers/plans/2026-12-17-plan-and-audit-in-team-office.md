# Plan tab and audit log in the Team office: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The Team office page shows the plan (new "Plan" tab) and the audit log (under the Timeline), both copied from their `.md` files as written, kept fresh by one script command.

**Architecture:** The page is opened from disk, so it cannot read an `.md`. `team.mjs` copies both files' text into `docs.js` (`window.TEAM_DOCS = {...}`); the page loads it as a script, like `team.js`. Sync is explicit (`T sync`) and runs after every audit edit.

**Spec:** the Decisions below (design discussion of 2026-12-17).

## Decisions
1. `window.TEAM_DOCS = { plan: {file, text, syncedAt} | null, audit: {file, text, syncedAt} | null }`, written atomically to `<DIR>/docs.js`. `text` is the file content unchanged.
2. State gains `audit` (path, default `""`). `plan` (path) already exists.
3. Rendering: light markdown (headings, bullets, `- [ ]`/`- [x]` boxes, fenced and inline code, bold, links as text), no library, HTML-escaped first. Anything else (tables) shows as plain text lines. Shown with "file path, synced HH:MM".
4. The orchestrator never reads the md or `docs.js`; it only calls `T`.
5. Old runs without `docs.js` or `audit` keep working; the page shows an empty state.

## Global Constraints
- `team.mjs` dependency-free, atomic writes, bad input exits non-zero with `team: ` on stderr and leaves files untouched.
- Absent-key safe in the page; mobile layout must not break; cyan stays for achievements only.
- Git: explicit paths, no push.

## Review Focus
- Markdown containing `<script>`, `</script>`, backticks, `"` or `\` renders as text and cannot break `docs.js` or the page.
- A missing or deleted md file: `sync` fails with a clear error and leaves the old `docs.js` in place.
- Very long file (2000 lines) still renders and the 2-second poll stays cheap (no redraw when unchanged).

---

### Task 1: Script, template and docs (engineer, `eng`)

**Files:** Modify `skills/orchestrate-feature-team/scripts/team.mjs`, `scripts/team.test.mjs`, `assets/team.template.js`, `SKILL.md`, `references/{team-office,planning,execution,preflight}.md`, `README.md`.

**Interfaces (produces):**
- `init ... [--audit <file>]`; `phase <p> [--plan <file>]` unchanged; new `docs --dir <d> [--audit <file>] [--plan <file>]` sets the paths.
- `sync --dir <d>`: reads the plan and audit files named in state (skips an unset one), writes `docs.js`, prints `SYNCED plan=<n lines|-> audit=<n lines|->`. Fails (`team: cannot read <file>`) if a set path is unreadable.
- `note --dir <d> <who> <text...>`: appends `- [YYYY-MM-DD HH:MM] <who>: <text>` (local time from `now`) to the audit file (creates `# Audit log` header if the file is new; fails if no audit path is set), then syncs.
- `init` also writes an empty-docs `docs.js` so the page never 404s; `window.TEAM_DOCS` JSON-escapes `text` and escapes `</script` and U+2028/2029.
- Template: add `"audit": ""`.

- [ ] **Step 1:** Failing tests: sync writes `docs.js` whose parsed text equals each file byte for byte (including text with `</script>`, quotes, backslashes, U+2028); `note` appends the exact line format with a fixed `now` and syncs; `sync` with an unreadable file fails and leaves `docs.js` identical; `sync` with nothing set writes nulls; old state without `audit` works; `docs --audit` stores the path.
- [ ] **Step 2:** Run `node --test skills/orchestrate-feature-team/scripts/team.test.mjs`; the new tests FAIL.
- [ ] **Step 3:** Implement the commands, `HELP`, and `allow` lists.
- [ ] **Step 4:** Tests PASS (all).
- [ ] **Step 5:** Docs: `team-office.md` (commands, "after every audit edit run `T sync`"), `planning.md` (register plan and audit with `T docs`, `T sync` after the plan is committed and at the checkpoint), `execution.md` (log every decision with `T note orch "<decision>"`; `T sync` after each return and after any direct audit edit; Product's drift verdicts go through `T note`), `preflight.md` (pass `--audit` at init when the audit path is known), `SKILL.md` (one line), `README.md` (Plan tab, audit section in Timeline, new commands in "Try it", `docs.js` in Files and State file notes). Check every command in docs appears in `team.mjs help`.
- [ ] **Step 6:** Commit by explicit path (`git commit -m "Team office: sync plan and audit into the page"`).

### Task 2: The page (designer, `des`)

**Files:** Modify `skills/orchestrate-feature-team/assets/team-view.html`; refresh `images/team-timeline.png`, add `images/team-plan.png` (README images are an explicit exception to "never stage screenshots"; only these two).

**Consumes:** `window.TEAM_DOCS` from `docs.js` in the same folder as `team.js` (derive its URL from `SRC`: same dir, `docs.js`).

- [ ] **Step 1:** New tab "Plan" after Timeline (tab list, hash routing, keyboard order, aria). It shows the file path, "synced HH:MM", and the rendered markdown; empty state "No plan synced yet. Run `T sync`." Render per Decision 3 with HTML escaping first.
- [ ] **Step 2:** Timeline tab: below "Rework loops" add "Audit log" with the same rendering, path and "synced" label; newest note last, section scrolls within a max height on narrow screens.
- [ ] **Step 3:** Poll `docs.js` with the same script-tag trick every 2 seconds; a failed load is silent; redraw only when the text changed (do not reset scroll position of the Plan tab on redraw).
- [ ] **Step 4:** Sample data mode shows a small sample plan and audit so the tab is visible without a run.
- [ ] **Step 5:** Verify with screenshots you open: Plan tab and Timeline with audit (desktop and 390px), and a state without `docs.js`; also load a real `docs.js` produced by `team.mjs sync` from this plan file and check `<script>`/backtick text renders as text. Refresh the two README images from the sample data.
- [ ] **Step 6:** Commit by explicit path.

## Self-review
Every Decision maps to a task; names (`sync`, `note`, `docs`, `TEAM_DOCS`, `audit`) are consistent. Task 2 can start in parallel: the interface is fixed above.
