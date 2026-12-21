# Proof report: Genesis repo tools (gitleaks, Sentry, payment reconciler, Renovate)

Commit: see the commit that adds this file (checks ran on its working tree, parent 64ae095)
Date: 2026-12-13
Checked by: Claude (claude-opus-5-5), https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Full git history (all refs) has no secrets per gitleaks v8.30.1 default rules | PASS | proofs/genesis-tools/gitleaks.txt | 2 findings were game save-slot names (`SAVE_KEY`); allowlisted in .gitleaks.toml |
| 2 | gitleaks with this config still catches a planted fake key | PASS | proofs/genesis-tools/gitleaks.txt | exit 1, 1 leak found |
| 3 | Sentry reporter is off with no DSN, sends a clean envelope with one, never throws | PASS | proofs/genesis-tools/tests.txt | fake network; no real DSN |
| 4 | API storage failure is reported once and still returns 503 | PASS | proofs/genesis-tools/tests.txt | verify-sentry.mjs |
| 5 | Reconciler (reconcile.js and www_reconcile.py) links by booking ID, flags Venmo-only Day Trips, unpaid trips, cancelled-paid, the 7-seat van; refuses bad files; JS and Python give identical flags | PASS | proofs/genesis-tools/tests.txt | verify-reconcile.mjs + --self-test, synthetic data |
| 6 | Audit page accepts a raw Venmo statement and shows the flag, with no payer names | PASS | proofs/genesis-tools/tests.txt, proofs/genesis-tools/audit-venmo-phone.png | venmo_check.py, 390 px |
| 6b | Stand-alone reconcile.html works at 320, 390, 1280 px with no page errors or sideways scroll | PASS | proofs/genesis-tools/tests.txt, proofs/genesis-tools/reconcile-phone.png | venmo_check.py |
| 6c | Owner map has no sound: no mp3 deployed or fetched, no Listen buttons; quick fix, 5-step tour, globe, recall and journey run with no page errors at 320, 390, 1280 px | PASS | proofs/genesis-tools/tests.txt | map_check.py |
| 7 | Renovate config validates | PASS | proofs/genesis-tools/renovate.txt | renovate@41 validator |
| 8 | genesis/test.sh with owner checks passes | PASS | proofs/genesis-tools/tests.txt | exit 0 |
| 9 | Sentry receives a real event from staging | NOT_RUN | | Ian has not created a DSN |
| 10 | Venmo reconciler reads Ian's real Venmo export | NOT_RUN | | no real export; column names taken from Venmo's statement CSV layout |
| 11 | Renovate opens PRs | NOT_RUN | | needs the Renovate GitHub App and renovate.json on main |
| 12 | Main merged in; research fields escaped; frame-ancestors 'self'; tests pass | PASS | proofs/genesis-tools/tests-2026-12-21.txt | |

## Skipped
- Safari/iPhone run of the audit page: no WebKit in the container.

## Mocks and stand-ins
- Fake fetch for Sentry; synthetic Venmo and booking CSVs; headless Chromium.
