# Proof report: local access controls
Commit: ae3dde4afa547450aab7d2bbd59f3a24a7456301
Date: 2026-12-12
Checked by: Codex on the working tree based on this commit

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Local vault isolation | PASS | proofs/genesis/vault.txt | Chromium 131 at 390px |
| 2 | Aggregate SQL | PASS | proofs/genesis/summary.txt | PGlite fixture |
| 3 | Replit production | NOT_RUN | | No read-only credentials |

## Skipped
No real user or production data. No central authentication. No game changes.

## Mocks and stand-ins
PGlite PostgreSQL and synthetic cases. Test dependencies live outside the application.
