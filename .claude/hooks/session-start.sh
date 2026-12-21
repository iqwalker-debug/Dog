#!/usr/bin/env bash
# SessionStart (startup|resume|clear|compact): put the Genesis rules and progress
# log into context. Stdout from this hook becomes context for Claude.
root=${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
for f in genesis/RULES.md genesis/PROGRESS.md; do
  [[ -f "$root/$f" ]] || continue
  echo "===== $f (loaded by .claude/hooks/session-start.sh; applies to work in genesis/) ====="
  cat "$root/$f"
  echo
done
exit 0
