# Proof report: Genesis standards audit fixes (S1-S6)

Commit: 6cf1f82ed5f3c93aabe0f7ce6df061ec72df318f
Date: 2026-12-12
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Deploy package has 0 npm advisories (zod 4.6.7 override) | PASS | proofs/genesis-fixes/tests.txt | `npm audit --omit=dev --audit-level=high` in test.sh |
| 2 | All Genesis tests pass, incl. revocation at capacity, key expiry and secret-free security log | PASS | proofs/genesis-fixes/tests.txt | in-memory storage double |
| 3 | axe WCAG 2.2 AA: 0 violations on 9 screens | PASS | proofs/genesis-fixes/axe.txt | waits for entry animations to end |
| 4 | Lighthouse mobile: performance 100 in 5 of 5 runs, TBT <= 20 ms | PASS | proofs/genesis-fixes/lighthouse.txt | before: 72, TBT 2,270 ms |
| 5 | Long-task blocking under real 4x CPU throttle: 13-20 ms vs 3,680-3,808 ms for the old motion.js | PASS | proofs/genesis-fixes/longtasks.txt | |
| 6 | No page errors and no sideways scroll on phone, desktop, Reduce Motion | PASS | proofs/genesis-fixes/phone.png | also desktop.png, reduced.png |
| 7 | Game build passes | PASS | proofs/genesis-fixes/game.txt | |
| 8 | Works on Ian's iPhone in Safari | NOT_RUN | | no Safari in the cloud container |

## Skipped
Safari/WebKit and a real iPhone. HSTS header check (host blocked by this network). Live passkey test.

## Mocks and stand-ins
Headless Chromium in place of Safari. Static Python server in place of Vercel for browser checks (API calls 404). Lighthouse uses simulated throttling.
