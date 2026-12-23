# Pre-flight

Spawn nothing yet. (`T` is explained in `team-office.md`.)

1. Infer what you can from the user's input: the feature, issue or task links, a plan file. Ask only for what is missing.
2. `T init --feature "<name>" [--plan <file>] --roles prod,stk` (add `--plan` when the user supplied one, and `--audit <file>` when the audit path is already known; a missing audit file is created with its sections). It prints `DIR=` and `LINK=`; pass DIR as `--dir` to every later call. A new run starts in phase `preflight`.
3. Defaults: Product runs the latest Opus, or a newer better model if one exists (never one weaker than your own), with effort high; Stakeholder runs your own model. Set them with `T agent --dir <DIR> prod --model "<the model you spawn it with>" --effort high` and `T agent --dir <DIR> stk --model "<yours>"`. If the user names other models or effort, use those. The build roles are not on the team yet: they get your own model and default effort when the plan adds them (`T add-agent`), unless the user names others now. The checkpoint approves the build team.
4. Show the user `T roster --dir <DIR>` plus these questions (2-4 options, recommendation first):
   - Models and effort OK for Product and Stakeholder, and as the default for the build roles?
   - Parallel engineers? (default: one)
   - Stop at the plan checkpoint? (default: yes)

   Also tell them: a plan that changes UI always stops at the design checkpoint for their approval of mockups, whatever they answer here; only their own "skip design" skips it.
5. Tell the user the Team office link and ask whether to open it; run `T open --dir <DIR>` only after an explicit yes.
6. Wait for approval. Then `T phase --dir <DIR> planning`.
