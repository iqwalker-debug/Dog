# Proof report: 4 dogs per handler in the WWW ops tools

Commit: fe94e839be8264363163326194ed3dc6b0b6275a
Date: 2026-12-13
Checked by: Claude (Opus 5.5), https://claude.ai/code/session_01RTjLHaZWfrwaFJrZNVmV9B

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | All self-tests and the unsafe-set CLI test pass | PASS | proofs/www-ops-tools-handlers/check.log | `genesis/tools/check.sh` |
| 2 | Boarding cap = 4 x handlers (1: 4 full, 5 over; 2: 8 full, 9 over; 4 handlers: 16 full outside the holiday) | PASS | proofs/www-ops-tools-handlers/check.log | www_boarding.py self-test |
| 3 | Holiday ceiling 12 on 2026-12-18..2027-01-03: 3 handlers allow 12; 13 is over even with 4 handlers | PASS | proofs/www-ops-tools-handlers/check.log | www_boarding.py self-test |
| 4 | Seat planner: 4 dogs no flag, 5 dogs "SECOND HANDLER REQUIRED: >4" | PASS | proofs/www-ops-tools-handlers/check.log | www_seats.py self-test |
| 5 | Works on real exports | NOT_RUN | | no real files in this session |

## Skipped
- Real exports (claim 5). `npm run build`: no game code changed.

## Mocks and stand-ins
- Synthetic bookings and conflicts files with dog names or initials only.
