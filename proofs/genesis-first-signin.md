# Proof report: First sign-in
Commit: 88d795d9620d3262afadeb40bc70b285eb6a69dd
Date: 2026-12-12
Checked by: Codex, working tree based on this commit

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | First sign-in shows code, no unregistered passkey button | PASS | proofs/genesis/first-signin.txt | local Chromium and staging availability check |
| 2 | Explicit retry and fallback JSON conversion | PASS | proofs/genesis/first-signin.txt | simulated gesture rejection |
| 3 | Physical iPhone | NOT_RUN | | owner action |

## Skipped
No production release. No live registration.

## Mocks and stand-ins
Chromium 143 virtual authenticator and isolated storage. Second run removes JSON helper APIs and rejects the first create request with NotAllowedError.
