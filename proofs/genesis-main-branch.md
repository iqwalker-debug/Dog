# Proof report: CI runs on main, and Renovate targets main

Commit: 2e7b55de1f212a933dd62744c3b4272bdcbc2d51
Date: 2026-12-21
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHapoRUuRrQSdxm3vtd

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Before this change, GitHub showed no Actions run on main | PASS | proofs/genesis-main-branch/main-runs-before.txt | GitHub API count |
| 2 | The workflow now runs on a push to main; the staging condition still excludes main pushes | PASS | proofs/genesis-main-branch/triggers.txt | parsed from the YAML |
| 3 | renovate.json is valid | PASS | proofs/genesis-main-branch/renovate.txt | renovate-config-validator |
| 4 | `npm run build` passes | PASS | proofs/genesis-main-branch/build.txt | no game files changed |
| 5 | A push to main starts the workflow on GitHub | NOT_RUN | | can only happen after the merge |
| 6 | Renovate opens PRs against main | NOT_RUN | | the Renovate app is not confirmed as installed |

## Skipped
- Level screenshots: no level, shader or painting changed.
- Staging deploy: not part of this change.

## Mocks and stand-ins
- None
