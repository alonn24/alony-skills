# Planning and checkpoint

Only Product (`prod`) and Stakeholder (`stk`) are active. Every other teammate stays idle: neither waiting nor blocked. The one exception is a read-only Engineer answering routed code questions (see `relay.md`).

## Start

Register the audit now, so planning is recorded like building: `T docs --dir <DIR> --audit <DIR>/audit.md` (absolute path; it is created with its sections). It stays the audit for the whole run.

## Brief Product

Send: the user's input, issue/task links, and these instructions: use `superpowers:brainstorming`, then `superpowers:writing-plans`; commit the plan by explicit path (no push); put **Scope** and **No-scope** sections in the plan; put a **UI surfaces** section in the plan listing every screen and state it adds or changes, of any size (copy, color, one button), or the line "No UI change"; a plan with UI surfaces always proposes the designer; propose the build team (designer, DBA, DevOps, QA, engineers) with a reason per role and per skipped role; if parallel engineers were requested, split the plan into isolated sections with dependencies. Put the work on the board and in the log: `T mission --dir <DIR> p1 --title "Write the plan" --owner prod --state working`, `T agent --dir <DIR> prod --status working --mission p1`, `T msg --dir <DIR> orch prod "<brief>"` and `T log --dir <DIR> prod "<what it is doing>"`. Do the same for Stakeholder: mission `p2` "Check the value" (`--owner stk`, `--depends p1` while it waits for the plan, else working at once). Log each step of theirs on their own log (`T log`), including each question relayed and each answer. Ask both for the same report: questions or decisions, the plan commit (SHA, path), what was not checked, flags for the user. Spawn both fresh; afterwards resume them with SendMessage.

If the user supplied a plan, give it to Product as-is. Product challenges it only if something really stands out.

## Relay questions

Product and Stakeholder return their questions to you as text. After every return, for whoever returned: `T msg --dir <DIR> prod orch "<one-line report>"`, `T agent --dir <DIR> prod --add-tokens <n>` (tokens as reported; leave the flag out when none, never estimate) and `T note --dir <DIR> orch "<Asked / Came back / decision>"`. Ask the user (2-4 concrete options, a recommendation first) and pass the answers back with SendMessage. Stakeholder's questions focus on the value of the feature: it keeps asking until it is clear the feature has value and what that value is. Technical choices you may rule on yourself and log.

## Checkpoint

When the plan is written and committed by Product (explicit path, no push): have Product's report checked (ask the Engineer, read-only): `git log` and `git show --stat <sha>` for the commit, Scope, No-scope and UI surfaces sections present, a reason for every proposed and skipped role, and the designer on the team when UI surfaces are listed (if Product left it out, add it and say so); record it with `T note`. Then close their missions with `T mission --dir <DIR> p1 --state done` (and `p2`; that sets the owner idle), `T log` the result on each, then `T phase --dir <DIR> checkpoint --plan <plan file>` and `T sync --dir <DIR>`. Give the user the plan path, the proposed team, a summary of scope and no-scope, and the UI surfaces; when there are any, say the design checkpoint comes next and nothing is built before they approve mockups. Wait for approval unless they already said to go ahead; that go-ahead never covers the design checkpoint. Role changes are the user's call at any time ("add a security reviewer", "two engineers").

## On approval

1. Register the plan: `T docs --dir <DIR> --plan <plan file>` (absolute path); the audit from Start stays, with the planning notes in it. Then `T sync --dir <DIR>` and tell the user where the audit is.
2. Add the plan's team: `T add-agent --dir <DIR> eng --role Engineer`, and so on, with `--model` and `--effort` as agreed.
3. Design: if the plan lists UI surfaces, follow [design.md](design.md) now; it ends with `T phase --dir <DIR> building` after the user approves mockups or says to skip design. If it says "No UI change": `T design --dir <DIR> none "<the plan's line>"`, then `T phase --dir <DIR> building`.
4. Progress is the plan's own step boxes. Tick one only for work you saw evidence for: `T tick --dir <DIR> "<unique text of the step>"`; add `--report-only` when you could not check it yourself.
5. One mission per plan task, with dependencies: `T mission --dir <DIR> m2 --title "..." --owner eng --depends m1`. Queue them: `T agent --dir <DIR> eng --queue m1`.
