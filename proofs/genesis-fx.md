# Proof report: Genesis visuals (ASCII surface on sign-in, count-up stat tiles)

Commit: ae33cbb5a507d196b58aa57dc2a50655715baa5c
Date: 2026-12-12
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Surface animates on phone and desktop with no page or CSP errors | PASS | proofs/genesis-fx/browser.txt | headless Chromium |
| 2 | Reduced motion: surface is still, tiles show final numbers at once | PASS | proofs/genesis-fx/browser.txt | |
| 3 | No sideways scroll at 390 px | PASS | proofs/genesis-fx/phone-gate.png | |
| 4 | Genesis tests and game build still pass | PASS | proofs/genesis-fx/tests.txt | |
| 5 | Looks right on Ian's iPhone in Safari | NOT_RUN | | no Safari in the cloud container |

## Skipped
No deploy. Effects source: project file effects/genesis-landing.html (ASCII warp surface).

## Mocks and stand-ins
Headless Chromium in place of Safari. Fictional sample objective for the overview tiles.
