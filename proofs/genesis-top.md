# Proof report: Genesis top-tier pass 1 (Business map, status system, owner map)

Commit: 376fda536b92fbdcf50f2ed50cbc97d623d5522a
Date: 2026-12-13
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | axe WCAG 2.2 AA: 0 violations on 48 screens (dark + light) at 320, 390, 1280 px | PASS | proofs/genesis-top/axe-crawl.txt | same before and after |
| 2 | No sideways scroll at 320 px | PASS | proofs/genesis-top/axe-crawl.txt | |
| 3 | Controls under 24 px: 50 before, 0 after | PASS | proofs/genesis-top/axe-crawl.txt | WCAG 2.5.8 |
| 4 | Lighthouse mobile with compression: Home 100/100/96, Owner map 97/100/96 | PASS | proofs/genesis-top/lighthouse.txt | brotli local server stands in for Vercel; without compression the map scores 83-90 |
| 5 | Owner map runs under script-src 'self' with no CSP errors; quick fix applies and undoes | PASS | proofs/genesis-top/tests.txt | map_check.py at 320/390/1280 |
| 6 | Business map shows Hold/Watch/On track/No records with a legend | PASS | proofs/genesis-top/map-390.png | also map-1280.png, map-390-light.png; test in browser_test.py |
| 7 | All Genesis tests and the pilot's 5 checks pass | PASS | proofs/genesis-top/tests.txt | |
| 8 | Safari / real iPhone | NOT_RUN | | WebKit is not installed here; Ian to check |

## Skipped
WebKit/Safari. The pilot's verify.py (Lean + python-flint). Best practices 96 on Home is the local 404 for /api (no API on the static server).

## Mocks and stand-ins
Headless Chromium. Static Python server and a local brotli server in place of Vercel. Fictional sample data.
