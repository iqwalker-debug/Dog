# Proof report: river and creek, village under the tower, clear lens, mixed meadow

Commit: f65b30c80bdd42fb875f7c96012817ca35116e9c
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-9/build.log | |
| 2 | Camera inside a crown on the creek: no bare branch crosses the view | PASS | proofs/r4river-9/creek.jpg | fourth row, before left, after right; one place on the creek, judged by eye |
| 3 | The grey disc is gone | PASS | proofs/r4river-9/creek.jpg | first row; it was a dandelion seed out of focus (src/air.js). River and creek only: trail, bluff and swimming hole still have it |
| 4 | Bell tower: laid stone, shaded tiled roof, village and trees at its foot, haze | PASS | proofs/r4river-9/creek.jpg | second row; also upright.jpg |
| 5 | The creek's far bank is meadow, spikes differ in height, lean and hue | PASS | proofs/r4river-9/creek.jpg | third and last row |
| 6 | Lens blooms have round soft petals and no drawn lines on them | PASS | proofs/r4river-9/walk.jpg | river, after turn 2 |
| 7 | Wake lines thinner, more broken, softer with distance | PASS | proofs/r4river-9/wake.jpg | same frames before and after. Taken on 40cebbf, wake code the same |
| 8 | Standing cost at or below 373d164 on both levels | PASS | proofs/r4river-9/cost.txt | medians, 16 rounds on 40cebbf: river 1028 against 1100, creek 1108 against 1134; 8 rounds on this commit: river 1068 against 1160, creek 1164 against 1204. Single runs spread by 10 % or more and other work ran on the machine |
| 9 | River swimming cost at or below 373d164 | PASS | proofs/r4river-9/cost.txt | 782 against 804, 10 rounds, 40cebbf |
| 10 | Creek costs no more than the last round (850c8fe) | FAIL | proofs/r4river-9/cost.txt | median 1108 against 1080 (+2.6 %) in the 16 rounds: more plants on the far bank. River 1028 against 1046 |
| 11 | One unbroken walk with three turns, both levels | PASS | proofs/r4river-9/walk.jpg | ran to the end, 768x432, one picture after each turn |
| 12 | A landmark is in view after every turn of that walk | FAIL | proofs/r4river-9/walk.jpg | river: dock and boat, boathouse, city. Creek: old oak, none after turn 2, bell tower |
| 13 | Holds at 590x988 | PASS | proofs/r4river-9/upright.jpg | rows: river before, after, creek before, after; 40cebbf |
| 14 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-9/draws.txt | 40cebbf |
| 15 | No shader error or warning in any of five levels | PASS | proofs/r4river-9/console.txt | |
| 16 | Golden and paint looks did not change | PASS | proofs/r4river-9/unchanged.txt | river and creek, no pixel differs |
| 17 | Trail, bluff and swimming hole did not change | PASS | proofs/r4river-9/unchanged.txt | each has at least one run where no pixel differs; other runs differ by up to 2.2 %, at dog outlines, rails or on rocks, from one run to the next. Swimming hole checked on 40cebbf |
| 18 | Boat, dock, swimming, ball, treats and boathouse steps work | PASS | proofs/r4river-9/play.txt | 40cebbf |
| 19 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software. The comparison beside the target photos is kept out of the repo, because the photos may not be copied into it.
- Checks marked 40cebbf were not repeated on the commit above, which changes only how the lens blooms blend (`lensBlooms` in `src/flora.js`).

## Mocks and stand-ins
- Headless Chromium with software rendering; for claims 7 to 12, 16 and 17 a fixed clock and fixed random numbers.
