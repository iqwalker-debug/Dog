# Proof report: Owner pilot
Commit: 36a186ec99d97496ccad7d0009bf7ad64454bf80
Date: 2026-12-12
Checked by: Codex, working tree from the listed commit

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Offline owner pilot at phone and desktop widths | PASS | proofs/genesis/owner.txt | Local Chromium |
| 2 | File mapping, review holds and template round trip | PASS | proofs/genesis/owner.txt | Synthetic |
| 3 | Independent review, real provider sync, ROI and iOS hardware | NOT_RUN | | No release |

## Skipped
No production, staging, billing or account changes.

## Mocks and stand-ins
Fictional business records, simulated transports and browser viewports. First offline test exposed a missing embedded stylesheet and disabled blind form submission. Retested after embedding CSS and enabling sandboxed form events. Last line of the test file is the standalone HTML SHA-256.
