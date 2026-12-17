// Run: node --test skills/orchestrate-feature-team/scripts/team.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "team.mjs");
const team = (...args) => execFileSync("node", [CLI, ...args], { encoding: "utf8" });
const state = dir => JSON.parse(fs.readFileSync(path.join(dir, "team.js"), "utf8").replace(/^window\.TEAM = /, "").replace(/;\s*$/, ""));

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
  assert.equal(d.agents.find(a => a.id === "prod").model, "Opus 5.5");
  assert.ok(d.agents.some(a => a.id === "stk"));
  fails(/--plan or --feature/, "init", "--dir", dir + "-x");

  team("phase", "--dir", dir, "planning");
  assert.equal(state(dir).phase, "planning");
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
  assert.match(r, /\| prod \| Product \| Opus 5\.5 \| high \|/);
  assert.match(r, /\| stk \| Stakeholder \| session model \| default \|/);
  fs.rmSync(dir, { recursive: true });
});

test("an old team.js without the new keys still works", () => {
  const dir = fresh();
  const d = state(dir);
  for (const k of ["phase", "session", "drifts"]) delete d[k];
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  assert.match(team("show", "--dir", dir), /phase=preflight session=1/);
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
  for (const k of ["phase", "session", "drifts"]) delete d[k];
  for (const a of d.agents) delete a.compact;
  fs.writeFileSync(path.join(dir, "team.js"), "window.TEAM = " + JSON.stringify(d) + ";\n");
  assert.match(team("roster", "--dir", dir), /\| eng \| Engineer \|/);
  assert.equal(team("next", "--dir", dir), "none\n");
  team("mission", "--dir", dir, "m1", "--title", "A", "--owner", "eng");
  team("mission", "--dir", dir, "m2", "--title", "B", "--owner", "eng", "--depends", "m1");
  team("drift", "--dir", dir, "m1", "--verdict", "accepted", "ok");
  team("agent", "--dir", dir, "eng", "--compacted");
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
