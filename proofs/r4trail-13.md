# Proof report: flowers at the lens on the bluff, cut rocks, a creek start lit for five minutes

Commit: 521a81d3b9ffb347f79f18529f3f62ae43080547
Date: 2026-12-30
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = bfd2de5 (the project branch before this work).

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-13/build.log | |
| 2 | Bluff start: less bare sand, broken up by worn grass, petals, roots and stones in three sizes | PASS | proofs/r4trail-13/bluff.jpg, proofs/r4trail-13/bluff-phone.jpg | by eye, first picture |
| 3 | Bluff start: large soft blooms in both lower corners, wide and phone, the player's dog uncovered | PASS | proofs/r4trail-13/bluff.jpg, proofs/r4trail-13/bluff-phone.jpg | by eye. They can cover the legs of a companion that walks behind them |
| 4 | Bluff phone view at (0, 17): the pink bank below the dog is back | PASS | proofs/r4trail-13/bluff-phone.jpg | second picture, top old, bottom new |
| 5 | Rocks on creek and bluff have top, side and shade planes, cracked edges and tufts; creek rocks have moss and a dark wet band at the water | PASS | proofs/r4trail-13/creek.jpg, proofs/r4trail-13/creek-phone.jpg, proofs/r4trail-13/bluff.jpg | by eye; the bluff has no water at its rocks, so no wet band there |
| 6 | The creek's foreground stays lit for 5 minutes | PASS | proofs/r4trail-13/five-minutes.jpg | cloud clock set to 0, 60, 120, 180, 240, 300 s; bluff and trail below it |
| 7 | At the limits no more poor views than before | PASS | proofs/r4trail-13/numbers.txt | wide and phone: creek 3 to 1 and 8 to 5, bluff 1 to 1 and 1 to 1 |
| 8 | At the limits the dog is seen no worse in any single view | FAIL | proofs/r4trail-13/numbers.txt | two of 280 creek views: 0.68 to 0.61 and 0.67 to 0.61 of the dog seen |
| 9 | Cost: upper end of the 95 % interval at most +2 % | FAIL | proofs/r4trail-13/numbers.txt | medians: bluff +3.0 % (1.0 to 5.6), creek +2.8 % (-1.3 to 5.3), trail +1.4 % (-3.3 to 6.3). The machine was not quiet |
| 10 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-13/numbers.txt | |
| 11 | Golden and paint looks unchanged on five levels; river and swimming hole unchanged in the summer look | PASS | proofs/r4trail-13/numbers.txt | 0 pixels differ, checked at 3735b99; the one later commit moves plants of the summer creek only |
| 12 | No console errors or warnings on five levels; climb, treats, bowl, bench, swing, lamps and walk still work | PASS | proofs/r4trail-13/numbers.txt | checked at 3735b99 |
| 13 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.
- A white rectangle stood at the right edge of one bluff picture of an earlier build. It did not come back in 160 further frames, and its cause is not known.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost and the old looks. Dogs were put down at the play spots by script; the start views are untouched.
- Bluff pictures and five-minutes.jpg come from 3735b99; the later commit changes src/levels/creek.js only.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
