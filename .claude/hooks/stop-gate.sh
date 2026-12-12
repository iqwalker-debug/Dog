#!/usr/bin/env bash
# Stop gate for genesis/. When Claude tries to finish with Genesis changes that are
# not yet pushed, run genesis/test.sh. On failure, exit 2: Claude gets the failure
# and must keep working. After 3 failed rounds in one session, let Claude stop and
# tell the person, so a human decides. Game-only work is not gated.
set -uo pipefail
input=$(cat)
root=${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
cd "$root" || exit 0
session=$(printf '%s' "$input" | jq -r '.session_id // "none"' 2>/dev/null || echo none)
count_file="/tmp/genesis-stop-gate-${session//[^A-Za-z0-9_-]/_}"
max=${GENESIS_STOP_GATE_MAX:-3}

changed=$(git status --porcelain -- genesis/ 2>/dev/null)
if [[ -z "$changed" ]] && git rev-parse -q --verify '@{u}' >/dev/null 2>&1; then
  changed=$(git diff --name-only '@{u}...HEAD' -- genesis/ 2>/dev/null)
fi
[[ -z "$changed" ]] && exit 0

rounds=$(cat "$count_file" 2>/dev/null || echo 0)
if (( rounds >= max )); then
  rm -f "$count_file"
  jq -n --arg m "Stop gate: genesis/test.sh still fails after $max rounds. Stopping so a human decides." '{systemMessage:$m}'
  exit 0
fi

log=$(mktemp)
if bash genesis/test.sh >"$log" 2>&1; then
  rm -f "$count_file" "$log"
  exit 0
fi
echo $((rounds + 1)) >"$count_file"
{
  echo "Stop gate: genesis/test.sh failed (round $((rounds + 1)) of $max). Fix this before you finish."
  echo "Last 40 lines:"
  tail -n 40 "$log"
} >&2
rm -f "$log"
exit 2
