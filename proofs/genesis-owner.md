# Proof report: Genesis owner access
Commit: 46d1769068901871ae046e8bc045b50d639937c0
Date: 2026-12-12
Checked by: Codex, working tree based on this commit

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Passkey setup and return | PASS | proofs/genesis/owner.txt | Chromium virtual authenticator |
| 2 | Recovery, single use and existing access | PASS | proofs/genesis/owner.txt | Simulated private store |
| 3 | Physical iPhone Face ID and cloud owner sign-in | NOT_RUN | | owner action |

## Skipped
No production deployment, live owner sign-in, transactional email service or employee passkey enrollment.

## Mocks and stand-ins
Local Node test server, fictional credentials and Chromium virtual CTAP2 with user verification. Staging configuration and protected HTML checked separately.
