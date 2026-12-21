# Proof report: 4 WWW ops tools (genesis/tools)

Commit: fcadc14c67e38d39f89e8b84d4fbb5396e216181
Date: 2026-12-13
Checked by: Claude (Opus 5.5), https://claude.ai/code/session_01RTjLHeTTu8PRyLMsiWxUDc

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | All 4 self-tests pass | PASS | proofs/www-ops-tools/check.log | `genesis/tools/check.sh` |
| 2 | Seat planner refuses an unsafe set (3 mutually incompatible dogs, 1 van): exit 1, NO SAFE PLAN, no pair seated | PASS | proofs/www-ops-tools/check.log | CLI test in check.sh |
| 3 | Seat search is exact: agrees with brute force on 400 random cases, incl. the largest safe option | PASS | proofs/www-ops-tools/check.log | www_seats.py self-test |
| 4 | Examples: 2026-12-19 SAFE PLAN, 2026-12-26 NO SAFE PLAN (R.+S., Juno+R.) | PASS | proofs/www-ops-tools/check.log | |
| 5 | Works on real Venmo / Stripe / app exports | NOT_RUN | | no real files in this session |

## Skipped
- Real exports (claim 5): only synthetic files were used.
- `npm run build`: no game code changed; these are standalone Python files.

## Mocks and stand-ins
- Synthetic bookings, conflicts, Meet & Greet, Venmo and Stripe files with dog names or initials only.
