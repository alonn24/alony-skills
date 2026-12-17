# Pre-flight

`T` is `node <skill>/scripts/team.mjs`. Spawn nothing yet.

1. Infer what you can from the user's input: the feature, issue or task links, a plan file. Ask only for what is missing.
2. `T init --feature "<name>" [--plan <file>] --roles prod,stk` (add `--plan` when the user supplied one). It prints `DIR=` and `LINK=`; pass DIR as `--dir` to every later call. Then `T phase --dir <DIR> preflight`.
3. Defaults: Product runs Opus with effort high, Stakeholder runs your own model, every other role runs your own model. Set them with `T agent --dir <DIR> prod --model "Opus 5.5" --effort high` (and the same for `stk`, `--model "<yours>"`). If the user names other models or effort, use those.
4. Show the user `T roster --dir <DIR>` plus these questions (2-4 options, recommendation first):
   - Models and effort per role OK?
   - Parallel engineers? (default: one)
   - Stop at the plan checkpoint? (default: yes)
5. Tell the user the Team office link and ask whether to open it; if yes, `T open --dir <DIR>`.
6. Wait for approval. Then `T phase --dir <DIR> planning`.
