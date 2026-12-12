# Proof report: Genesis CI, staging-only deploy, revocation at capacity, audit

Commit: f3d9da18160952d451553bd3e69cd42b94d40efe
Date: 2026-12-12
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `genesis/test.sh` passes: reconcile, API (now 2 more cases), PostgreSQL summary | PASS | proofs/genesis-ci/tests.txt | local Node 22 |
| 2 | Game build and proof check still pass | PASS | proofs/genesis-ci/game.txt | no game files changed |
| 3 | Old code gave 413 to an owner revoke at the cap; new code gives 200 | PASS | proofs/genesis-ci/capacity.txt | script included |
| 4 | Latest staging deploy is commit f6c7a24 (9 of 9 SHA-1 match) | PASS | proofs/genesis-ci/deploy-match.txt | |
| 5 | GitHub Actions workflow runs green | NOT_RUN | | runs after push; see PR checks |
| 6 | CI deploy reaches Vercel staging | NOT_RUN | | needs VERCEL_TOKEN secret from Ian |
| 7 | `*.vercel.app` domains need Vercel sign-in | NOT_RUN | | session network blocks the host |

## Skipped
No deploy, no environment change, no production change, no real records. Browser UI not retested: no UI file changed.

## Mocks and stand-ins
In-memory storage double for Vercel Blob (existing verify.mjs pattern). PGlite in place of PostgreSQL.
