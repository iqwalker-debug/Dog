# Proof report: Genesis agent harness (4 layers)

Commit: 316ba4601c920448857b68be6f4772056ee6e57a
Date: 2026-12-12
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Stop gate sends a failing test.sh run back with exit 2 and the failure text | PASS | proofs/genesis-harness/hooks.txt | one assertion broken on purpose, then restored |
| 2 | Stop gate lets Claude stop after 3 failed rounds, with a message for a human | PASS | proofs/genesis-harness/hooks.txt | round 4 exit 0 + systemMessage |
| 3 | Stop gate passes when tests pass | PASS | proofs/genesis-harness/hooks.txt | |
| 4 | Guard blocks Edit to genesis/SPEC.md, .env, .env.local, secrets/; allows other files | PASS | proofs/genesis-harness/hooks.txt | hook script fed Claude Code's PreToolUse JSON |
| 5 | SessionStart hook prints RULES.md and PROGRESS.md | PASS | proofs/genesis-harness/hooks.txt | |
| 6 | Genesis tests and game build still pass | PASS | proofs/genesis-harness/tests.txt | |
| 7 | Hooks fire inside a live Claude Code session | FAIL | proofs/genesis-harness/live.txt | cloud container: project permissions load, project hooks do not ("no workspace trust"); a fresh child session cannot sign in |
| 9 | Verifier subagent loads and answers PASS/FAIL | PASS | proofs/genesis-harness/live.txt | one Haiku run |
| 8 | Sandbox setting | NOT_RUN | | not configured: cannot be tested in this cloud session |

## Skipped
Live session test of the hooks (needs a new session). Sandbox mode. Scoreboard and MCP pruning (out of scope per Ian).

## Mocks and stand-ins
Hook scripts run directly with hand-made hook JSON in place of a live Claude Code session.
