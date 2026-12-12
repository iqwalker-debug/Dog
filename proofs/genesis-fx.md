# Proof report: Genesis visuals (ASCII surface, count-up tiles, Emil Kowalski-style motion)

Commit: e122b1785273293d1996562fa1ff611421d4a3a8
Date: 2026-12-12
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHcConNrLhRKoXuf3Vh

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | Surface animates on phone and desktop with no page or CSP errors | PASS | proofs/genesis-fx/browser.txt | headless Chromium |
| 2 | Reduced motion: surface is still, tiles show final numbers at once | PASS | proofs/genesis-fx/browser.txt | |
| 3 | No sideways scroll at 390 px | PASS | proofs/genesis-fx/phone-gate.png | |
| 4 | Genesis tests and game build still pass | PASS | proofs/genesis-fx/tests.txt | |
| 6 | Buttons scale to 0.97 when pressed; page content enters over 200 ms with ease-out; no travel under reduced motion | PASS | proofs/genesis-fx/browser.txt | motion.cjs |
| 5 | Looks right on Ian's iPhone in Safari | NOT_RUN | | no Safari in the cloud container |

## Skipped
No deploy. Effects source: project file effects/genesis-landing.html (ASCII warp surface).

## Mocks and stand-ins
Headless Chromium in place of Safari. Fictional sample objective for the overview tiles.
