#!/usr/bin/env bash
# Repo checks, run locally and on PRs: unit tests, example JSON, doc commands vs help.
set -euo pipefail
cd "$(dirname "$0")/.."

tests=$(git ls-files '*.test.mjs')
[ -n "$tests" ] && node --test $tests

for f in $(git ls-files '*.example.json'); do
  node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' "$f" || { echo "bad JSON: $f"; exit 1; }
done

# Every `T <cmd>` / `team.mjs <cmd>` in the orchestrate-feature-team docs must be a real command.
S=skills/orchestrate-feature-team
help=$(node $S/scripts/team.mjs help)
bad=0
for c in $(grep -ohE '(\bT|team\.mjs) [a-z-]+' $S/SKILL.md $S/README.md $S/references/*.md | awk '{print $2}' | sort -u); do
  [ "$c" = help ] && continue
  grep -qE "^  $c( |$)" <<<"$help" || { echo "docs name an unknown command: $c"; bad=1; }
done
exit $bad
