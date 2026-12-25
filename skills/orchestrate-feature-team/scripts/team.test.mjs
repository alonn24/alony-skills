// Run: node --test skills/orchestrate-feature-team/scripts/team.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./team.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "team.mjs");
const team = (...args) => execFileSync("node", [CLI, ...args], { encoding: "utf8" });
const state = dir => JSON.parse(fs.readFileSync(path.join(dir, "team.js"), "utf8").replace(/^window\.TEAM = /, "").replace(/;\s*$/, ""));

test("the office records the session that last wrote it", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  const as = (id, ...args) => execFileSync("node", [CLI, ...args], { env: { ...process.env, CLAUDE_CODE_SESSION_ID: id } });
  as("one", "init", "--feature", "x", "--dir", dir);
  assert.equal(state(dir).sessionId, "one");
  as("two", "log", "--dir", dir, "orch", "resumed");
  assert.equal(state(dir).sessionId, "two");
});

test("a run from init to done", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  const out = team("init", "--plan", "plans/export.md", "--roles", "eng,rev,dba,sec:Security reviewer", "--dir", dir);
  assert.match(out, /LINK=file:.*team-view\.html\?src=team\.js/);
  assert.ok(fs.existsSync(path.join(dir, "team-view.html")));
  let d = state(dir);
  assert.deepEqual(d.agents.map(a => a.id), ["orch", "eng", "rev", "dba", "sec"]);
  assert.equal(d.agents.find(a => a.id === "sec").role, "Security reviewer");
  assert.equal(d.feature, "export");

  team("mission", "--dir", dir, "m1", "--title", "Schema change", "--owner", "dba");
  team("mission", "--dir", dir, "m2", "--title", "Endpoint", "--owner", "eng");
  team("agent", "--dir", dir, "dba", "--status", "working", "--mission", "m1", "--model", "Sonnet 5.5", "--effort", "high");
  team("agent", "--dir", dir, "eng", "--status", "waiting", "--waiting-on", "dba", "--queue", "m2");
  team("msg", "--dir", dir, "orch", "dba", "Add", "the", "orders", "partition");
  team("log", "--dir", dir, "dba", "Started the migration");
  team("agent", "--dir", dir, "dba", "--status", "done", "--add-tokens", "1200");
  team("agent", "--dir", dir, "dba", "--add-tokens", "300");
  team("mission", "--dir", dir, "m1", "--state", "done");
  team("mission", "--dir", dir, "m2", "--bounce");

  d = state(dir);
  const dba = d.agents.find(a => a.id === "dba"), eng = d.agents.find(a => a.id === "eng");
  assert.equal(dba.tokens, 1500);
  assert.equal(dba.model, "Sonnet 5.5");
  assert.deepEqual(dba.history.map(h => h[0]), ["idle", "working", "done"]);
  assert.ok(dba.history.slice(0, -1).every(h => h[2] !== null), "earlier history entries are closed");
  assert.equal(eng.waitingOn, "dba");
  assert.deepEqual(eng.queue, ["m2"]);
  assert.deepEqual(d.messages[0].slice(1), ["orch", "dba", "Add the orders partition"]);
  assert.equal(dba.log[0][1], "Started the migration");
  assert.equal(d.missions[0].state, "done");
  assert.equal(d.missions[1].bounces, 1);

  // init again keeps the run, refreshes the page
  team("init", "--plan", "plans/export.md", "--dir", dir);
  assert.equal(state(dir).agents.length, 5);
  fs.rmSync(dir, { recursive: true });
});

test("bad input is refused and the file is untouched", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  team("init", "--plan", "p.md", "--dir", dir);
  const before = fs.readFileSync(path.join(dir, "team.js"), "utf8");
  for (const args of [
    ["agent", "--dir", dir, "eng", "--status", "sleeping"],
    ["agent", "--dir", dir, "nobody", "--status", "idle"],
    ["agent", "--dir", dir, "eng", "--mission", "m9"],
    ["agent", "--dir", dir, "eng", "--add-tokens", "about 5k"],
    ["agent", "--dir", dir, "eng", "--colour", "red"],
    ["mission", "--dir", dir, "m1"],
    ["remove-agent", "--dir", dir, "orch"],
  ]) {
    const r = spawnSync("node", [CLI, ...args], { encoding: "utf8" });
    assert.notEqual(r.status, 0, args.join(" "));
    assert.match(r.stderr, /^team: /);
  }
  assert.equal(fs.readFileSync(path.join(dir, "team.js"), "utf8"), before);
  fs.rmSync(dir, { recursive: true });
});

const fresh = (...extra) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  team("init", "--feature", "Export", "--dir", dir, ...extra);
  return dir;
};
// writes a plan into dir and registers it, as T docs --plan does in a real run
const planWith = (dir, text) => {
  const f = path.join(dir, "plan.md");
  fs.writeFileSync(f, `# Plan\n\n## UI surfaces\n\n${text}\n`);
  team("docs", "--dir", dir, "--plan", f);
  return f;
};
const fails = (re, ...args) => {
  const r = spawnSync("node", [CLI, ...args], { encoding: "utf8" });
  assert.notEqual(r.status, 0, args.join(" "));
  assert.match(r.stderr, /^team: /);
  assert.match(r.stderr, re);
};

test("init from a feature, phase, session/compact, roster", () => {
  const dir = fresh();
  let d = state(dir);
  assert.equal(d.feature, "Export");
  assert.equal(d.phase, "preflight");
  assert.equal(d.session, 1);
  assert.equal(d.agents.find(a => a.id === "prod").model, "latest Opus");
  assert.ok(d.agents.some(a => a.id === "stk"));
  fails(/--plan or --feature/, "init", "--dir", dir + "-x");

  team("phase", "--dir", dir, "planning");
  assert.equal(state(dir).phase, "planning");
  team("design", "--dir", dir, "skip", "Skip", "design", "for", "this", "one");
  team("phase", "--dir", dir, "building", "--plan", "p.md");
  d = state(dir);
  assert.equal(d.phase, "building");
  assert.equal(d.plan, "p.md");
  assert.equal(d.agents[0].log.at(-1)[1], "phase: building");
  fails(/phase/, "phase", "--dir", dir, "lunch");

  // only agents that were ever spawned (a non-idle history entry) must compact
  assert.match(team("session", "--dir", dir), /^COMPACT=none\n/);
  for (const id of ["prod", "eng", "rev"]) team("agent", "--dir", dir, id, "--status", "working");
  team("agent", "--dir", dir, "rev", "--status", "idle");
  assert.match(team("session", "--dir", dir), /^COMPACT=prod,eng,rev\n/);
  assert.match(team("session", "--dir", dir), /^COMPACT=prod,eng,rev\n/);
  assert.equal(state(dir).session, 4);
  team("agent", "--dir", dir, "eng", "--compacted");
  d = state(dir);
  assert.equal(d.agents.find(a => a.id === "eng").compact, false);
  assert.equal(d.agents.find(a => a.id === "rev").compact, true);
  assert.equal(d.agents.find(a => a.id === "stk").compact, undefined);
  assert.equal(d.agents.find(a => a.id === "orch").compact, undefined);
  assert.match(team("show", "--dir", dir), /phase=building session=4 compact=prod,rev/);

  const r = team("roster", "--dir", dir);
  assert.match(r, /\| prod \| Product \| latest Opus \| high \|/);
  assert.match(r, /\| stk \| Stakeholder \| session model \| default \|/);
  fs.rmSync(dir, { recursive: true });
});

test("an old team.js without the new keys still works", () => {
  const dir = fresh();
  const d = state(dir);
  for (const k of ["phase", "session", "drifts", "design"]) delete d[k];
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  assert.match(team("show", "--dir", dir), /phase=preflight session=1 .*design=pending/);
  assert.match(team("session", "--dir", dir), /COMPACT=none/);
  assert.equal(state(dir).session, 2);
  fs.rmSync(dir, { recursive: true });
});

test("mission dependencies, next, drift", () => {
  const dir = fresh("--roles", "eng,eng2:Engineer 2");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng2", "--depends", "m1");
  assert.equal(team("next", "--dir", dir).trim(), "m1 eng");
  team("mission", "--dir", dir, "m1", "--state", "done");
  assert.equal(team("next", "--dir", dir).trim(), "m2 eng2");
  team("agent", "--dir", dir, "eng2", "--status", "working");
  assert.equal(team("next", "--dir", dir).trim(), "none");
  assert.deepEqual(state(dir).missions[1].dependsOn, ["m1"]);

  fails(/depend/, "mission", "--dir", dir, "m1", "--depends", "m1");
  fails(/cycle/, "mission", "--dir", dir, "m1", "--depends", "m2");
  fails(/m9/, "mission", "--dir", dir, "m1", "--depends", "m9");
  team("mission", "--dir", dir, "m2", "--depends", "none");
  assert.deepEqual(state(dir).missions[1].dependsOn, []);

  team("drift", "--dir", dir, "m1", "--verdict", "updated", "Added", "CSV", "export");
  const dr = state(dir).drifts[0];
  assert.deepEqual(dr.slice(1), ["m1", "updated", "Added CSV export"]);
  fails(/verdict/, "drift", "--dir", dir, "m1", "--verdict", "maybe", "x");
  fails(/mission/, "drift", "--dir", dir, "m9", "--verdict", "accepted", "x");
  fs.rmSync(dir, { recursive: true });
});

test("next: one line per owner, removed owner is absent", () => {
  const dir = fresh("--roles", "eng,rev");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng");
  team("mission", "--dir", dir, "m3", "--title", "C", "--owner", "rev");
  assert.equal(team("next", "--dir", dir), "m1 eng\nm3 rev\n");
  team("remove-agent", "--dir", dir, "rev");
  assert.equal(team("next", "--dir", dir), "m1 eng\n");
  fs.rmSync(dir, { recursive: true });
});

test("--depends dedupes", () => {
  const dir = fresh("--roles", "eng");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng", "--depends", "m1,m1");
  assert.deepEqual(state(dir).missions[1].dependsOn, ["m1"]);
  fs.rmSync(dir, { recursive: true });
});

test("every new command works on an old team.js", () => {
  const dir = fresh("--roles", "eng");
  const d = state(dir);
  for (const k of ["phase", "session", "drifts", "design"]) delete d[k];
  for (const a of d.agents) delete a.compact;
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  assert.match(team("roster", "--dir", dir), /\| eng \| Engineer \|/);
  assert.equal(team("next", "--dir", dir), "none\n");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng", "--depends", "m1");
  team("drift", "--dir", dir, "m1", "--verdict", "accepted", "ok");
  team("agent", "--dir", dir, "eng", "--compacted");
  planWith(dir, "No UI change: API only.");
  team("design", "--dir", dir, "none", "API", "only");
  team("phase", "--dir", dir, "building");
  assert.equal(team("next", "--dir", dir), "m1 eng\n");
  const e = state(dir);
  assert.equal(e.phase, "building");
  assert.equal(e.drifts.length, 1);
  fs.rmSync(dir, { recursive: true });
});

test("refused --depends and drift leave team.js byte-identical", () => {
  const dir = fresh("--roles", "eng");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng", "--depends", "m1");
  const before = fs.readFileSync(path.join(dir, "team.js"), "utf8");
  fails(/depend/, "mission", "--dir", dir, "m1", "--depends", "m1");
  fails(/cycle/, "mission", "--dir", dir, "m1", "--depends", "m2");
  fails(/m9/, "mission", "--dir", dir, "m2", "--depends", "m9");
  fails(/verdict/, "drift", "--dir", dir, "m1", "--verdict", "maybe", "x");
  fails(/mission/, "drift", "--dir", dir, "m9", "--verdict", "accepted", "x");
  assert.equal(fs.readFileSync(path.join(dir, "team.js"), "utf8"), before);
  fs.rmSync(dir, { recursive: true });
});

test("init folder names: refuse empty or .., hash non-ASCII-only", () => {
  fails(/name/, "init", "--feature", "!!!");
  fails(/name/, "init", "--plan", "..");
  const out = team("init", "--feature", "导出");
  const dir = out.match(/DIR=(.*)/)[1];
  assert.match(path.basename(dir), /^feature-[0-9a-f]{6}$/);
  fs.rmSync(dir, { recursive: true });
  const dir2 = team("init", "--feature", "Weekly Export!").match(/DIR=(.*)/)[1];
  assert.equal(path.basename(dir2), "weekly-export");
  fs.rmSync(dir2, { recursive: true });
});

const docs = dir => JSON.parse(fs.readFileSync(path.join(dir, "docs.js"), "utf8").replace(/^window\.TEAM_DOCS = /, "").replace(/;\s*$/, ""));
const tricky = 'Plan <script>alert("x")</script> `code` back\\slash "quote" \u2028 \u2029 end\n- [ ] box\n';

test("sync copies plan and audit byte for byte into docs.js", () => {
  const dir = fresh();
  assert.deepEqual(docs(dir), { plan: null, audit: null }); // init writes an empty docs.js
  const plan = path.join(dir, "p.md"), audit = path.join(dir, "a.md");
  fs.writeFileSync(plan, tricky);
  fs.writeFileSync(audit, "# Audit\n\nline 2\n");
  team("docs", "--dir", dir, "--plan", plan, "--audit", audit);
  assert.equal(state(dir).audit, audit);
  assert.equal(team("sync", "--dir", dir).trim(), "SYNCED plan=2 audit=3");
  const raw = fs.readFileSync(path.join(dir, "docs.js"), "utf8");
  assert.ok(!raw.includes("</script") && !raw.includes("\u2028") && !raw.includes("\u2029"), "escaped in the file");
  const x = docs(dir);
  assert.equal(x.plan.text, tricky);
  assert.equal(x.plan.file, plan);
  assert.equal(x.audit.text, "# Audit\n\nline 2\n");
  assert.ok(x.plan.syncedAt);
  fs.rmSync(dir, { recursive: true });
});

test("sync with nothing set writes nulls; with only a plan skips the audit", () => {
  const dir = fresh();
  assert.equal(team("sync", "--dir", dir).trim(), "SYNCED plan=- audit=-");
  assert.deepEqual(docs(dir), { plan: null, audit: null });
  const plan = path.join(dir, "p.md");
  fs.writeFileSync(plan, "a\nb\n");
  team("docs", "--dir", dir, "--plan", plan);
  assert.equal(team("sync", "--dir", dir).trim(), "SYNCED plan=2 audit=-");
  fs.rmSync(dir, { recursive: true });
});

test("sync with an unreadable file fails and leaves docs.js alone", () => {
  const dir = fresh();
  const plan = path.join(dir, "p.md");
  fs.writeFileSync(plan, "hello\n");
  team("docs", "--dir", dir, "--plan", plan);
  team("sync", "--dir", dir);
  const before = fs.readFileSync(path.join(dir, "docs.js"), "utf8");
  fs.rmSync(plan);
  fails(/cannot read .*p\.md/, "sync", "--dir", dir);
  assert.equal(fs.readFileSync(path.join(dir, "docs.js"), "utf8"), before);
  fs.rmSync(dir, { recursive: true });
});

test("note appends the audit line and syncs", () => {
  const dir = fresh();
  fails(/audit/, "note", "--dir", dir, "orch", "x");
  const audit = path.join(dir, "a.md");
  team("docs", "--dir", dir, "--audit", audit);
  run(["note", "--dir", dir, "orch", "Chose", "SQLite"], "2026-12-17T10:05:00"); // no Z: local time
  run(["note", "--dir", dir, "eng", "Done"], "2026-12-17T10:06:00");
  assert.equal(fs.readFileSync(audit, "utf8"), "# Execution audit\n\n## Rules in force\n\n## Timeline\n\n## Pending\n\n## Handoff log\n\n## Notes\n- [2026-12-17 10:05] orch: Chose SQLite\n- [2026-12-17 10:06] eng: Done\n");
  assert.equal(docs(dir).audit.text, fs.readFileSync(audit, "utf8"));
  fails(/nobody/, "note", "--dir", dir, "nobody", "x");
  fs.rmSync(dir, { recursive: true });
});

test("an old state without audit works with docs, sync and note", () => {
  const dir = fresh();
  const d = state(dir);
  delete d.audit;
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  fs.rmSync(path.join(dir, "docs.js"), { force: true });
  assert.equal(team("sync", "--dir", dir).trim(), "SYNCED plan=- audit=-");
  fails(/audit/, "note", "--dir", dir, "orch", "x");
  team("docs", "--dir", dir, "--audit", path.join(dir, "a.md"));
  team("note", "--dir", dir, "orch", "x");
  fs.rmSync(dir, { recursive: true });
});

test("init --audit stores the path; a 2000-line file syncs", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  const aud = path.join(dir, "a.md");
  fs.writeFileSync(aud, "# A\n");
  team("init", "--feature", "F", "--audit", aud, "--dir", dir);
  assert.equal(state(dir).audit, aud);
  const big = path.join(dir, "big.md");
  fs.writeFileSync(big, Array.from({ length: 2000 }, (_, i) => `- line ${i}`).join("\n") + "\n");
  team("docs", "--dir", dir, "--plan", big);
  assert.equal(team("sync", "--dir", dir).trim(), "SYNCED plan=2000 audit=1");
  fs.rmSync(dir, { recursive: true });
});

test("a done mission frees its working owner; phase done ends every agent", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  team("init", "--feature", "F", "--roles", "eng,rev", "--dir", dir);
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng");
  team("agent", "--dir", dir, "eng", "--status", "working", "--mission", "m1");
  team("mission", "--dir", dir, "m2", "--state", "done"); // not eng's current mission: eng keeps working
  assert.equal(state(dir).agents.find(a => a.id === "eng").status, "working");
  team("mission", "--dir", dir, "m1", "--state", "done");
  const eng = state(dir).agents.find(a => a.id === "eng");
  assert.equal(eng.status, "idle");
  assert.equal(eng.mission, null);
  team("agent", "--dir", dir, "rev", "--status", "working");
  team("phase", "--dir", dir, "done");
  const d = state(dir);
  assert.ok(d.agents.every(a => a.status === "done" && a.mission === null && a.waitingOn === null));
  fs.rmSync(dir, { recursive: true });
});

test("sync and open refresh a stale page copy", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  team("init", "--feature", "F", "--dir", dir);
  fs.writeFileSync(path.join(dir, "team-view.html"), "old page");
  team("sync", "--dir", dir);
  const asset = path.join(path.dirname(CLI), "..", "assets", "team-view.html");
  assert.equal(fs.readFileSync(path.join(dir, "team-view.html"), "utf8"), fs.readFileSync(asset, "utf8"));
  fs.rmSync(dir, { recursive: true });
});

test("docs --audit creates the audit skeleton; tick ticks one plan box and syncs", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  const plan = path.join(dir, "p.md"), aud = path.join(dir, "p.audit.md");
  fs.writeFileSync(plan, "# P\n- [ ] **Step 1:** Write tests\n- [ ] **Step 2:** Run tests\n- [ ] Run tests again\n");
  team("init", "--feature", "F", "--dir", dir);
  team("docs", "--dir", dir, "--plan", plan, "--audit", aud);
  const a = fs.readFileSync(aud, "utf8");
  for (const h of ["## Rules in force", "## Timeline", "## Pending", "## Handoff log"]) assert.ok(a.includes(h), h);
  fs.writeFileSync(aud, "# kept\n");
  team("docs", "--dir", dir, "--audit", aud); // existing audit is never overwritten
  assert.equal(fs.readFileSync(aud, "utf8"), "# kept\n");
  assert.notEqual(spawnSync("node", [CLI, "tick", "--dir", dir, "Run tests"]).status, 0); // two open boxes match
  team("tick", "--dir", dir, "Step 1:");
  team("tick", "--dir", dir, "--report-only", "Step 2:");
  assert.equal(fs.readFileSync(plan, "utf8"), "# P\n- [x] **Step 1:** Write tests\n- [x] **Step 2:** Run tests *(report only)*\n- [ ] Run tests again\n");
  assert.match(fs.readFileSync(path.join(dir, "docs.js"), "utf8"), /\[x\] \*\*Step 1/);
  assert.notEqual(spawnSync("node", [CLI, "tick", "--dir", dir, "nope"]).status, 0);
  fs.rmSync(dir, { recursive: true });
});

test("orch stays idle while teammates work; only set explicitly", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-test-"));
  team("init", "--feature", "F", "--roles", "eng,qa", "--dir", dir);
  const orch = () => state(dir).agents.find(a => a.id === "orch");
  team("agent", "--dir", dir, "eng", "--status", "working");
  assert.equal(orch().status, "idle");
  team("agent", "--dir", dir, "orch", "--status", "working");
  assert.equal(orch().status, "working");
  team("agent", "--dir", dir, "orch", "--status", "idle");
  assert.equal(orch().status, "idle");
  team("mission", "--dir", dir, "m1", "--title", "Final gates", "--owner", "orch");
  team("agent", "--dir", dir, "orch", "--status", "working", "--mission", "m1");
  team("log", "--dir", dir, "orch", "re-ran gates");
  assert.equal(orch().status, "working"); // its own mission keeps it working
  team("phase", "--dir", dir, "done");
  assert.equal(orch().status, "done");
  fs.rmSync(dir, { recursive: true });
});

test("building needs a design decision; the refusal leaves team.js byte-identical", () => {
  const dir = fresh("--roles", "prod,stk,eng");
  team("phase", "--dir", dir, "design");
  assert.equal(state(dir).phase, "design");
  const before = fs.readFileSync(path.join(dir, "team.js"), "utf8");
  fails(/building needs a design decision/, "phase", "--dir", dir, "building");
  assert.equal(fs.readFileSync(path.join(dir, "team.js"), "utf8"), before);
  assert.match(team("show", "--dir", dir), /design=pending/);
  fails(/reason/, "design", "--dir", dir, "none");
  // none needs the registered plan to say "No UI change", so it can't stand in for a missing Designer
  fails(/No UI change/, "design", "--dir", dir, "none", "API", "only");
  planWith(dir, "- Settings screen: new toggle");
  fails(/No UI change/, "design", "--dir", dir, "none", "API", "only");
  assert.equal(fs.readFileSync(path.join(dir, "team.js"), "utf8").includes('"kind"'), false);
  planWith(dir, "No UI change: API only, no screens.");
  team("design", "--dir", dir, "none", "API", "only,", "no", "screens");
  assert.match(team("show", "--dir", dir), /design=none/);
  team("phase", "--dir", dir, "building");
  assert.equal(state(dir).phase, "building");
  fs.rmSync(dir, { recursive: true });
});

test("design round and approve record mockups and the user's words", () => {
  const dir = fresh("--roles", "prod,stk,des");
  const mocks = path.join(dir, "mocks");
  fs.mkdirSync(mocks);
  const a = path.join(mocks, "a.html"), b = path.join(mocks, "b.png"), c = path.join(mocks, "c.png");
  for (const f of [a, b, c]) fs.writeFileSync(f, "x");
  const before = fs.readFileSync(path.join(dir, "team.js"), "utf8");
  fails(/Designer/, "design", "--dir", dir, "none", "no", "UI");
  fails(/round/, "design", "--dir", dir, "approve", "--mocks", a, "yes");
  fails(/nope\.png/, "design", "--dir", dir, "round", "--mocks", path.join(mocks, "nope.png"));
  fails(/--mocks/, "design", "--dir", dir, "round");
  fails(/score/, "design", "--dir", dir, "round", "--mocks", a, "--score", "great");
  fails(/one of/, "design", "--dir", dir, "maybe", "x");
  assert.equal(fs.readFileSync(path.join(dir, "team.js"), "utf8"), before);

  // a relative path is stored absolute, with its file URL
  team("design", "--dir", dir, "round", "--mocks", `${a},${path.relative(process.cwd(), b)}`, "--score", "31", "--note", "first pass");
  team("design", "--dir", dir, "round", "--mocks", c);
  let d = state(dir);
  assert.equal(d.design.rounds.length, 2);
  const r = d.design.rounds[0];
  assert.equal(r.n, 1);
  assert.equal(r.score, 31);
  assert.equal(r.note, "first pass");
  assert.deepEqual(r.mocks.map(m => m.path), [a, b]);
  assert.match(r.mocks[0].url, /^file:\/\/.*\/mocks\/a\.html$/);
  assert.match(team("show", "--dir", dir), /design=pending/);
  fails(/building needs a design decision/, "phase", "--dir", dir, "building");

  fails(/words/, "design", "--dir", dir, "approve", "--mocks", a);
  fs.writeFileSync(path.join(mocks, "d.png"), "x");
  fails(/not in a recorded round/, "design", "--dir", dir, "approve", "--mocks", path.join(mocks, "d.png"), "yes");
  team("design", "--dir", dir, "approve", "--mocks", a, "Approve", "this", "one,", "ship", "it");
  d = state(dir);
  const dec = d.design.decisions.at(-1);
  assert.equal(dec.kind, "approved");
  assert.equal(dec.round, 1);
  assert.equal(dec.words, "Approve this one, ship it");
  assert.deepEqual(dec.mocks.map(m => m.path), [a]);
  assert.match(team("show", "--dir", dir), /design=approved r1/);
  team("phase", "--dir", dir, "building");

  // a later round and re-approval (a design change mid-build) replace the current decision
  team("design", "--dir", dir, "approve", "--mocks", c, "Use", "round", "2");
  assert.match(team("show", "--dir", dir), /design=approved r2/);
  assert.equal(state(dir).design.decisions.length, 2);
  fs.rmSync(dir, { recursive: true });
});

test("design skip needs the user's words; a skipped run can build", () => {
  const dir = fresh("--roles", "prod,stk,des");
  fails(/words/, "design", "--dir", dir, "skip");
  team("design", "--dir", dir, "skip", "Skip", "design,", "it's", "one", "label");
  assert.match(team("show", "--dir", dir), /design=skipped/);
  assert.equal(state(dir).design.decisions[0].words, "Skip design, it's one label");
  team("phase", "--dir", dir, "building");
  assert.equal(state(dir).phase, "building");
  fs.rmSync(dir, { recursive: true });
});

test("a run already building with an old team.js keeps going", () => {
  const dir = fresh("--roles", "eng");
  const d = state(dir);
  d.phase = "building";
  delete d.design;
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  team("phase", "--dir", dir, "building");
  team("phase", "--dir", dir, "wrapup");
  assert.equal(state(dir).phase, "wrapup");
  fs.rmSync(dir, { recursive: true });
});

test("an agent's current mission follows its status; a done one reopens", () => {
  const dir = fresh();
  const m = () => state(dir).missions[0];
  team("mission", "--dir", dir, "m1", "--title", "Build", "--owner", "eng", "--state", "done");
  team("agent", "--dir", dir, "eng", "--status", "working", "--mission", "m1");
  assert.equal(m().state, "working");
  team("agent", "--dir", dir, "eng", "--status", "waiting", "--waiting-on", "rev");
  assert.deepEqual([m().state, m().waitingOn], ["waiting", "rev"]);
  team("agent", "--dir", dir, "eng", "--status", "blocked");
  assert.equal(m().state, "blocked");
  team("agent", "--dir", dir, "eng", "--status", "working");
  assert.deepEqual([m().state, m().waitingOn], ["working", undefined]);
  team("agent", "--dir", dir, "eng", "--status", "idle");
  assert.equal(m().state, "working", "idle leaves the card: only mission --state done closes it");
  team("agent", "--dir", dir, "rev", "--status", "waiting", "--mission", "m1");
  assert.equal(m().state, "working", "someone else's mission is not moved");
  fs.rmSync(dir, { recursive: true });
});
