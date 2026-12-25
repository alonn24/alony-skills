#!/usr/bin/env node
// Team office state CLI: the only writer of team.js. No dependencies.
// Run `node team.mjs help` for the commands.
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets");
const PREFIX = "window.TEAM = ";
const AGENT_STATES = ["working", "waiting", "blocked", "idle", "done"];
const PHASES = ["preflight", "planning", "checkpoint", "design", "building", "wrapup", "done"];
const DESIGN_SUBS = ["round", "approve", "skip", "none"];
const VERDICTS = ["accepted", "rejected", "updated", "escalated"];
const MISSION_STATES = ["queued", "working", "waiting", "blocked", "done"];

const HELP = `Team office: node team.mjs <command> [args]

  init [--plan <file>] [--feature <name>] [--audit <file>] [--roles prod,stk,eng,rev,qa,sec:Security reviewer] [--dir <dir>]
      Needs --plan or --feature; the folder is named after the plan file, else a slug of the feature. Copy the page and a fresh team.js into a temp folder (kept if it exists). Prints DIR and LINK.
      Roles: ids from the template (prod stk eng rev des qa dba ops); id:Name adds a custom one. orch is always in.
  phase --dir <dir> <phase> [--plan <file>]
      phase: ${PHASES.join(" ")}. Logs "phase: <phase>" on orch. "done" sets every agent done, no mission.
      Entering building is refused until a design decision is recorded (see design).
  design --dir <dir> round --mocks <file,file> [--score <n>] [--note <t>]
  design --dir <dir> approve --mocks <file,file> <the user's words...>
  design --dir <dir> skip <the user's words...>
  design --dir <dir> none <reason...>
      round: a set of mockups shown to the user (files must exist; stored as absolute paths and file URLs).
      approve: the user approved these mockups, each from a recorded round. skip: the user said to skip design.
      none: the plan changes no UI; refused while a Designer (des) is on the team, or when the registered plan does not say "No UI change". The last decision is current.
  session --dir <dir>                    New session: every agent that ever ran must compact. Prints COMPACT=<ids|none>.
  roster --dir <dir>                     Markdown table of id, role, model, effort.
  next --dir <dir>                       Missions ready to start, the first per owner: "<missionId> <owner>" per line, or none.
  drift --dir <dir> <missionId> --verdict ${VERDICTS.join("|")} <text...>
      Log a deviation from the plan and what Product decided.
  docs --dir <dir> [--plan <file>] [--audit <file>]
      Set the plan and audit file paths (use absolute paths; sync reads them as given). A missing audit file is created with its sections.
  sync --dir <dir>                       Copy the plan and audit text into docs.js and refresh the page. Prints SYNCED plan=<lines|-> audit=<lines|->.
  tick --dir <dir> [--report-only] <text...>
      Tick the one open plan box whose line contains <text> (fails on 0 or 2+ matches), then sync.
  note --dir <dir> <who> <text...>       Append "- [YYYY-MM-DD HH:MM] <who>: <text>" to the audit file, then sync.
  open --dir <dir>                       Open the page in the default browser.
  add-agent --dir <dir> <id> --role <name> [--model <m>] [--effort <e>]
  remove-agent --dir <dir> <id>
  orch is working only when you set it: while it talks to the user, asks, decides or verifies. Set it idle after.
  agent --dir <dir> <id> [--status <s>] [--mission <id|none>] [--waiting-on <id|none>]
        [--queue <id,id|none>] [--model <m>] [--effort <e>] [--add-tokens <n>] [--compacted]
      status: ${AGENT_STATES.join(" ")}
      working, waiting and blocked also move the agent's own current mission to that state (a done one reopens).
  mission --dir <dir> <id> [--title <t>] [--owner <agent>] [--state <s>] [--waiting-on <id|none>] [--note <t>] [--bounce] [--depends <id,id|none>]
      Creates the mission when new (needs --title and --owner). state: ${MISSION_STATES.join(" ")}
      --state done sets the owner idle (mission none) when this was its current mission.
  msg --dir <dir> <from> <to> <text...>  A brief, report or question between two agents.
  log --dir <dir> <agent> <text...>      A line in one agent's mission log.
  show --dir <dir>                       Print a one-line-per-agent summary.`;

function fail(msg) { console.error(`team: ${msg}`); process.exit(1); }

function parse(argv) {
  const flags = {}, pos = [];
  const bools = new Set(["bounce", "compacted", "report-only"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { pos.push(a); continue; }
    const k = a.slice(2);
    if (bools.has(k)) { flags[k] = true; continue; }
    if (i + 1 >= argv.length) fail(`--${k} needs a value`);
    flags[k] = argv[++i];
  }
  return { flags, pos };
}

function allow(flags, names) {
  for (const k of Object.keys(flags)) if (!names.includes(k)) fail(`unknown option --${k}`);
}

export function readState(dir) {
  const file = path.join(dir, "team.js");
  if (!fs.existsSync(file)) fail(`no team.js in ${dir}; run init first`);
  const text = fs.readFileSync(file, "utf8").trim();
  if (!text.startsWith(PREFIX)) fail(`${file} does not start with "${PREFIX}"`);
  return JSON.parse(text.slice(PREFIX.length).replace(/;\s*$/, ""));
}

export function writeState(dir, data, now = new Date().toISOString()) {
  data.updatedAt = now;
  // The Claude Code session running this office, so the plugin's banner shows each session only its own.
  if (process.env.CLAUDE_CODE_SESSION_ID) data.sessionId = process.env.CLAUDE_CODE_SESSION_ID;
  const file = path.join(dir, "team.js"), tmp = file + ".tmp";
  fs.writeFileSync(tmp, PREFIX + JSON.stringify(data, null, 2) + ";\n");
  fs.renameSync(tmp, file); // atomic: the page never reads a half-written file
}

const agentOf = (d, id) => d.agents.find(a => a.id === id) || fail(`no agent "${id}" (have: ${d.agents.map(a => a.id).join(", ")})`);
const missionOf = (d, id) => d.missions.find(m => m.id === id);
const none = v => v === "none" ? null : v;

function setStatus(a, status, now) {
  if (!AGENT_STATES.includes(status)) fail(`status must be one of: ${AGENT_STATES.join(", ")}`);
  if (a.status === status) return;
  const last = a.history[a.history.length - 1];
  if (last && last[2] === null) last[2] = now;
  a.history.push([status, now, null]);
  a.status = status; a.since = now;
  if (status !== "waiting" && status !== "blocked") a.waitingOn = null;
}

function newAgent(id, role) {
  if (!/^[\w-]+$/.test(id)) fail(`agent id "${id}" must be letters, digits, - or _`);
  return { id, role, model: null, effort: null, tokens: 0, status: "idle", waitingOn: null, mission: null, queue: [], history: [], log: [] };
}

// docs.js carries the plan and audit text for the page, which cannot read .md from disk.
// JSON-escape plus < and U+2028/9 so no text can end the script or the string early.
function writeDocs(dir, docs) {
  const json = JSON.stringify(docs, null, 2).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  const file = path.join(dir, "docs.js"), tmp = file + ".tmp";
  fs.writeFileSync(tmp, `window.TEAM_DOCS = ${json};\n`);
  fs.renameSync(tmp, file);
}

const lineCount = t => t ? t.replace(/\n$/, "").split("\n").length : 0;

// Reads every set file first, so one unreadable file leaves docs.js untouched.
function sync(dir, d, now) {
  const docs = {}, counts = [];
  for (const k of ["plan", "audit"]) {
    const file = d[k];
    if (!file) { docs[k] = null; counts.push("-"); continue; }
    let text;
    try { text = fs.readFileSync(file, "utf8"); } catch { fail(`cannot read ${file}`); }
    docs[k] = { file, text, syncedAt: now };
    counts.push(lineCount(text));
  }
  writeDocs(dir, docs);
  return `SYNCED plan=${counts[0]} audit=${counts[1]}`;
}

// Always the current page: a run folder made before a page change would otherwise keep the old one.
const copyPage = dir => fs.copyFileSync(path.join(ASSETS, "team-view.html"), path.join(dir, "team-view.html"));

const AUDIT_SKELETON = "# Execution audit\n\n## Rules in force\n\n## Timeline\n\n## Pending\n\n## Handoff log\n\n## Notes\n";

function init(flags) {
  allow(flags, ["plan", "feature", "roles", "dir", "audit"]);
  if (!flags.plan && !flags.feature) fail("init needs --plan or --feature");
  let name = flags.plan ? path.basename(flags.plan).replace(/\.[^.]+$/, "")
    : flags.feature.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  // a non-ASCII-only feature slugs to nothing: keep folders apart with a short hash
  if (!name && !flags.plan && /[^\x00-\x7f]/.test(flags.feature)) name = "feature-" + createHash("sha1").update(flags.feature).digest("hex").slice(0, 6);
  if (!name || name === "." || name === "..") fail("init can't make a folder name from that --plan or --feature; pass --dir");
  const dir = path.resolve(flags.dir || path.join(os.tmpdir(), "team-office", name));
  fs.mkdirSync(dir, { recursive: true });
  copyPage(dir);
  if (!fs.existsSync(path.join(dir, "team.js"))) {
    const tpl = fs.readFileSync(path.join(ASSETS, "team.template.js"), "utf8").trim();
    const d = JSON.parse(tpl.slice(PREFIX.length).replace(/;\s*$/, ""));
    const now = new Date().toISOString();
    Object.assign(d, { feature: flags.feature || name, plan: flags.plan || "", audit: flags.audit || "", startedAt: now });
    if (flags.audit && !fs.existsSync(flags.audit)) fs.writeFileSync(flags.audit, AUDIT_SKELETON);
    if (flags.roles) {
      const want = flags.roles.split(",").map(s => s.trim()).filter(Boolean);
      const keep = new Set(["orch", ...want.map(r => r.split(":")[0])]);
      const known = new Set(d.agents.map(a => a.id));
      d.agents = d.agents.filter(a => keep.has(a.id));
      for (const r of want) {
        const [id, ...rest] = r.split(":");
        if (known.has(id)) continue;
        if (!rest.length) fail(`unknown role "${id}": use ${id}:<Name> for a custom teammate`);
        d.agents.push(newAgent(id, rest.join(":")));
      }
    }
    for (const a of d.agents) { a.since = now; a.history = [["idle", now, null]]; }
    writeState(dir, d, now);
  }
  if (!fs.existsSync(path.join(dir, "docs.js"))) writeDocs(dir, { plan: null, audit: null }); // so the page never 404s
  console.log(`DIR=${dir}\nLINK=${pathToFileURL(path.join(dir, "team-view.html")).href}?src=team.js`);
}

function open(flags) {
  allow(flags, ["dir"]);
  copyPage(path.resolve(flags.dir));
  const link = `${pathToFileURL(path.join(path.resolve(flags.dir), "team-view.html")).href}?src=team.js`;
  const [cmd, args] = process.platform === "darwin" ? ["open", [link]]
    : process.platform === "win32" ? ["cmd", ["/c", "start", "", link]] : ["xdg-open", [link]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).unref();
  console.log(`Opened ${link}`);
}

export function run(argv, now = new Date().toISOString()) {
  const [cmd, ...rest] = argv;
  const { flags, pos } = parse(rest);
  if (!cmd || cmd === "help" || cmd === "--help") return console.log(HELP);
  if (cmd === "init") return init(flags);
  if (cmd === "open") return open(flags);
  if (!flags.dir) fail(`${cmd} needs --dir <dir> (printed by init)`);
  const dir = path.resolve(flags.dir), d = readState(dir);
  d.phase ??= "preflight"; d.session ??= 1; d.drifts ??= []; d.audit ??= ""; // old team.js files lack these
  d.design ??= { rounds: [], decisions: [] };
  const text = () => pos.slice(cmd === "msg" ? 2 : cmd === "tick" ? 0 : 1).join(" ") || fail(`${cmd} needs text`);

  switch (cmd) {
    case "add-agent": {
      allow(flags, ["dir", "role", "model", "effort"]);
      const [id] = pos;
      if (!id || !flags.role) fail("add-agent needs <id> --role <name>");
      if (d.agents.some(a => a.id === id)) fail(`agent "${id}" already exists`);
      const a = newAgent(id, flags.role);
      Object.assign(a, { model: flags.model ?? null, effort: flags.effort ?? null, since: now, history: [["idle", now, null]] });
      d.agents.push(a);
      break;
    }
    case "remove-agent": {
      allow(flags, ["dir"]);
      const a = agentOf(d, pos[0]);
      if (a.id === "orch") fail("the orchestrator stays");
      d.agents = d.agents.filter(x => x !== a);
      for (const x of d.agents) if (x.waitingOn === a.id) x.waitingOn = null;
      break;
    }
    case "agent": {
      allow(flags, ["dir", "status", "mission", "waiting-on", "queue", "model", "effort", "add-tokens", "compacted"]);
      const a = agentOf(d, pos[0]);
      if (flags.status) setStatus(a, flags.status, now);
      if ("mission" in flags) {
        const m = none(flags.mission);
        if (m && !missionOf(d, m)) fail(`no mission "${m}"; create it with: mission ${m} --title ... --owner ${a.id}`);
        a.mission = m;
      }
      if ("waiting-on" in flags) {
        const w = none(flags["waiting-on"]);
        if (w) { agentOf(d, w); if (w === a.id) fail("an agent can't wait on itself"); }
        a.waitingOn = w;
      }
      // the Kanban draws mission state only, so the agent's own current mission moves with it (reopening a done one)
      const cur = missionOf(d, a.mission);
      if (cur?.owner === a.id && ["working", "waiting", "blocked"].includes(a.status)
          && (flags.status || "mission" in flags || "waiting-on" in flags)) {
        if (cur.state !== a.status) { cur.state = a.status; cur.since = now; }
        if (a.waitingOn) cur.waitingOn = a.waitingOn; else delete cur.waitingOn;
      }
      if ("queue" in flags) {
        a.queue = flags.queue === "none" ? [] : flags.queue.split(",").map(s => s.trim()).filter(Boolean);
        for (const m of a.queue) if (!missionOf(d, m)) fail(`no mission "${m}" for the queue`);
      }
      if (flags.compacted) a.compact = false;
      if ("model" in flags) a.model = none(flags.model);
      if ("effort" in flags) a.effort = none(flags.effort);
      if ("add-tokens" in flags) {
        const n = Number(flags["add-tokens"]);
        if (!Number.isInteger(n) || n < 0) fail("--add-tokens takes a whole number of tokens, as reported");
        a.tokens = (a.tokens || 0) + n;
      }
      break;
    }
    case "mission": {
      allow(flags, ["dir", "title", "owner", "state", "waiting-on", "note", "bounce", "depends"]);
      const [id] = pos;
      if (!id) fail("mission needs <id>");
      let m = missionOf(d, id);
      if (!m) {
        if (!flags.title || !flags.owner) fail(`new mission "${id}" needs --title and --owner`);
        m = { id, title: flags.title, owner: flags.owner, state: "queued", since: now };
        d.missions.push(m);
      }
      if ("depends" in flags) {
        const deps = flags.depends === "none" ? [] : [...new Set(flags.depends.split(",").map(s => s.trim()).filter(Boolean))];
        for (const dep of deps) {
          if (dep === id) fail(`mission "${id}" can't depend on itself`);
          if (!missionOf(d, dep)) fail(`no mission "${dep}" in --depends`);
          const seen = new Set(), walk = x => {
            if (x === id) fail(`dependency cycle: "${dep}" already depends on "${id}"`);
            if (seen.has(x)) return;
            seen.add(x);
            for (const y of missionOf(d, x)?.dependsOn ?? []) walk(y);
          };
          walk(dep);
        }
        m.dependsOn = deps;
      }
      if (flags.title) m.title = flags.title;
      if (flags.owner) { agentOf(d, flags.owner); m.owner = flags.owner; }
      if (flags.state) {
        if (!MISSION_STATES.includes(flags.state)) fail(`state must be one of: ${MISSION_STATES.join(", ")}`);
        if (m.state !== flags.state) { m.state = flags.state; m.since = now; }
        if (m.state !== "waiting" && m.state !== "blocked") delete m.waitingOn;
        // a finished mission frees its owner, so nobody is left "working" on done work
        const o = d.agents.find(a => a.id === m.owner);
        if (m.state === "done" && o?.mission === id && o.status !== "done") { setStatus(o, "idle", now); o.mission = null; }
      }
      if ("waiting-on" in flags) { const w = none(flags["waiting-on"]); if (w) { agentOf(d, w); m.waitingOn = w; } else delete m.waitingOn; }
      if ("note" in flags) { if (flags.note === "none") delete m.note; else m.note = flags.note; }
      if (flags.bounce) m.bounces = (m.bounces || 0) + 1;
      break;
    }
    case "msg": {
      allow(flags, ["dir"]);
      const [from, to] = pos;
      agentOf(d, from); agentOf(d, to);
      d.messages.push([now, from, to, text()]);
      break;
    }
    case "log": {
      allow(flags, ["dir"]);
      agentOf(d, pos[0]).log.push([now, text()]);
      break;
    }
    case "docs": {
      allow(flags, ["dir", "plan", "audit"]);
      if (!flags.plan && !flags.audit) fail("docs needs --plan <file> or --audit <file>");
      if (flags.plan) d.plan = flags.plan;
      if (flags.audit) { d.audit = flags.audit; if (!fs.existsSync(d.audit)) fs.writeFileSync(d.audit, AUDIT_SKELETON); }
      break;
    }
    case "sync": {
      allow(flags, ["dir"]);
      copyPage(dir);
      console.log(sync(dir, d, now));
      return;
    }
    case "note": {
      allow(flags, ["dir"]);
      const [who] = pos;
      agentOf(d, who);
      if (!d.audit) fail("note needs an audit file: run docs --audit <file> first");
      const t = new Date(now), p = n => String(n).padStart(2, "0");
      const stamp = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`;
      const line = `- [${stamp}] ${who}: ${text()}\n`;
      if (!fs.existsSync(d.audit)) fs.writeFileSync(d.audit, AUDIT_SKELETON);
      fs.appendFileSync(d.audit, line);
      sync(dir, d, now);
      return;
    }
    case "tick": {
      allow(flags, ["dir", "report-only"]);
      if (!d.plan) fail("tick needs a plan file: run docs --plan <file> first");
      const want = text();
      let plan;
      try { plan = fs.readFileSync(d.plan, "utf8"); } catch { fail(`cannot read ${d.plan}`); }
      const lines = plan.split("\n"), hits = [];
      lines.forEach((l, i) => { if (/^\s*[-*] \[ \] /.test(l) && l.includes(want)) hits.push(i); });
      if (hits.length !== 1) fail(`tick needs exactly one open box containing "${want}"; found ${hits.length}`);
      const i = hits[0];
      lines[i] = lines[i].replace("[ ]", "[x]") + (flags["report-only"] ? " *(report only)*" : "");
      fs.writeFileSync(d.plan, lines.join("\n"));
      copyPage(dir);
      console.log(`TICKED ${lines[i].trim()}`);
      sync(dir, d, now);
      return;
    }
    case "phase": {
      allow(flags, ["dir", "plan"]);
      const [p] = pos;
      if (!PHASES.includes(p)) fail(`phase must be one of: ${PHASES.join(", ")}`);
      // the gate: no build until the user approved mockups, said to skip design, or the plan has no UI.
      // Only the move into building is checked, so a run already building keeps going.
      if (p === "building" && d.phase !== "building" && !d.design.decisions.length)
        fail("building needs a design decision: design approve (the user approved mockups), design skip (the user said to skip) or design none (no UI)");
      d.phase = p;
      if (flags.plan) d.plan = flags.plan;
      agentOf(d, "orch").log.push([now, `phase: ${p}`]);
      if (p === "done") for (const a of d.agents) { setStatus(a, "done", now); a.mission = null; a.queue = []; }
      break;
    }
    case "session": {
      allow(flags, ["dir"]);
      d.session += 1;
      // only agents that ever ran hold a chat to compact
      for (const a of d.agents) if (a.id !== "orch" && a.history.some(h => h[0] !== "idle")) a.compact = true;
      writeState(dir, d, now);
      console.log(`COMPACT=${d.agents.filter(a => a.compact).map(a => a.id).join(",") || "none"}`);
      return;
    }
    case "roster": {
      allow(flags, ["dir"]);
      console.log("| id | role | model | effort |\n|---|---|---|---|");
      for (const a of d.agents) console.log(`| ${a.id} | ${a.role} | ${a.model ?? "session model"} | ${a.effort ?? "default"} |`);
      return;
    }
    case "next": {
      allow(flags, ["dir"]);
      const taken = new Set(), ready = [];
      for (const m of d.missions) {
        const owner = d.agents.find(a => a.id === m.owner); // owner may have been removed
        if (m.state !== "queued" || !owner || owner.status === "working" || taken.has(owner.id)) continue;
        if (!(m.dependsOn ?? []).every(x => missionOf(d, x)?.state === "done")) continue;
        taken.add(owner.id); ready.push(`${m.id} ${m.owner}`); // one mission per owner: the first ready one
      }
      console.log(ready.join("\n") || "none");
      return;
    }
    case "design": {
      const [sub] = pos;
      if (!DESIGN_SUBS.includes(sub)) fail(`design needs one of: ${DESIGN_SUBS.join(", ")}`);
      allow(flags, { round: ["dir", "mocks", "score", "note"], approve: ["dir", "mocks"] }[sub] ?? ["dir"]);
      const mocks = () => {
        if (!flags.mocks) fail(`design ${sub} needs --mocks <file,file>`);
        const files = [...new Set(flags.mocks.split(",").map(s => s.trim()).filter(Boolean).map(f => path.resolve(f)))];
        if (!files.length) fail(`design ${sub} needs --mocks <file,file>`);
        for (const f of files) if (!fs.statSync(f, { throwIfNoEntry: false })?.isFile()) fail(`no mockup file ${f}`);
        return files.map(f => ({ path: f, url: pathToFileURL(f).href }));
      };
      const words = () => pos.slice(1).join(" ") || fail(sub === "none"
        ? "design none needs the reason the plan changes no UI"
        : `design ${sub} needs the user's own words, quoted from their message`);
      const orch = agentOf(d, "orch");
      if (sub === "round") {
        const r = { n: d.design.rounds.length + 1, at: now, mocks: mocks() };
        if ("score" in flags) {
          const s = Number(flags.score);
          if (!flags.score.trim() || !Number.isFinite(s) || s < 0) fail("--score takes the critique's score as a number");
          r.score = s;
        }
        if (flags.note) r.note = flags.note;
        d.design.rounds.push(r);
        orch.log.push([now, `design: round ${r.n}, ${r.mocks.length} mockup(s)`]);
      } else if (sub === "approve") {
        const ms = mocks(), w = words();
        if (!d.design.rounds.length) fail("design approve needs a recorded round: design round --mocks <file,file> first");
        // each approved mock must have been shown in a round; the decision points at the latest such round
        const rounds = ms.map(m => {
          const r = d.design.rounds.findLast(x => x.mocks.some(y => y.path === m.path));
          return r ? r.n : fail(`${m.path} is not in a recorded round`);
        });
        const round = Math.max(...rounds);
        d.design.decisions.push({ kind: "approved", at: now, round, words: w, mocks: ms });
        orch.log.push([now, `design: approved round ${round}`]);
      } else if (sub === "skip") {
        d.design.decisions.push({ kind: "skipped", at: now, words: words() });
        orch.log.push([now, "design: skipped by the user"]);
      } else {
        if (d.agents.some(a => a.id === "des"))
          fail("design none means the plan changes no UI, but a Designer (des) is on the team: use design approve or design skip");
        const w = words();
        // the plan itself must say so, or "none" could stand in for a Designer nobody added yet
        if (!d.plan) fail('design none needs a registered plan that says "No UI change": run docs --plan <file> first');
        let plan;
        try { plan = fs.readFileSync(d.plan, "utf8"); } catch { fail(`cannot read ${d.plan}`); }
        if (!/no ui change/i.test(plan))
          fail(`design none needs the plan to say "No UI change", and ${d.plan} does not: it lists UI surfaces, so use design approve or design skip`);
        d.design.decisions.push({ kind: "none", at: now, words: w });
        orch.log.push([now, "design: no UI in the plan"]);
      }
      break;
    }
    case "drift": {
      allow(flags, ["dir", "verdict"]);
      const [id] = pos;
      if (!missionOf(d, id)) fail(`no mission "${id}"`);
      if (!VERDICTS.includes(flags.verdict)) fail(`--verdict must be one of: ${VERDICTS.join(", ")}`);
      d.drifts.push([now, id, flags.verdict, text()]);
      break;
    }
    case "show": {
      allow(flags, ["dir"]);
      for (const a of d.agents)
        console.log(`${a.id.padEnd(8)} ${a.status.padEnd(8)} mission=${a.mission ?? "-"} waitingOn=${a.waitingOn ?? "-"} queue=${a.queue.join(",") || "-"} tokens=${a.tokens || 0}`);
      const dec = d.design.decisions.at(-1);
      const design = !dec ? "pending" : dec.kind === "approved" ? `approved r${dec.round}` : dec.kind;
      console.log(`phase=${d.phase} session=${d.session} compact=${d.agents.filter(a => a.compact).map(a => a.id).join(",") || "-"} design=${design}`);
      console.log(`missions: ${d.missions.map(m => `${m.id}:${m.state}`).join(" ") || "-"}; messages: ${d.messages.length}`);
      return;
    }
    default: fail(`unknown command "${cmd}". Run: node team.mjs help`);
  }
  writeState(dir, d, now);
}

// realpath: argv[1] keeps a symlink's path while import.meta.url is resolved
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) run(process.argv.slice(2));
