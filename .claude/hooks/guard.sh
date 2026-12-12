#!/usr/bin/env bash
# PreToolUse guard on Edit|Write|MultiEdit|NotebookEdit. Blocks writes to the
# human-owned spec, env files and secrets. Exit 2 sends the reason to Claude.
# Limit: it sees only these tools. Shell commands are fenced by settings.json.
input=$(cat)
path=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty' 2>/dev/null)
[[ -z "$path" ]] && exit 0
name=${path##*/}
case "$path" in
  */genesis/SPEC.md|genesis/SPEC.md) why="genesis/SPEC.md is owned by Ian. Propose the change in PROGRESS.md or in your reply." ;;
  */secrets/*|secrets/*) why="Files under secrets/ are fenced. Secrets never go in Git." ;;
  *) case "$name" in
       .env|.env.*) why="$name is fenced. Use the Vercel or GitHub secret store, never a file." ;;
       *) exit 0 ;;
     esac ;;
esac
echo "Blocked by .claude/hooks/guard.sh: $why" >&2
exit 2
