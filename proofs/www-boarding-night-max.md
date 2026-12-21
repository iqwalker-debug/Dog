# Proof report: 8-dog ceiling on normal boarding nights

Commit: f05c9727c798f2e6ccd0fa47d999afac50f777d5
Date: 2026-12-21
Checked by: Claude (Opus 5.5), https://claude.ai/code/session_01RTjLHaZWfrwaFJrZNVmV9B

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | All self-tests and the unsafe-set test pass | PASS | proofs/www-boarding-night-max/check.log | `genesis/tools/check.sh` |
| 2 | Normal night: 8 dogs with 4 handlers = full; 9 = over, "no handler count makes this safe" | PASS | proofs/www-boarding-night-max/check.log | www_boarding.py self-test |
| 3 | Works on real exports | NOT_RUN | | no real files in this session |

## Skipped
- Real exports. `npm run build`: no game code changed.

## Mocks and stand-ins
- Synthetic bookings with dog initials only.
