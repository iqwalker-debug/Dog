# Proof report: swimming hole, a painted coral garden under clear water

Commit: 93129963c139b22bea8a77dc8b28ce328d45b9db
Date: 2026-12-29
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 1b3cedb. Cost and pixel checks compare with d526b0e, the tip of the project branch.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-coral/build.log | |
| 2 | The bed is a reef: separate heads and plates of many sizes, in ochre, olive, pink, red and violet, with dark blue gaps and turquoise between; no net | PASS | proofs/swimhole-coral/before-after.jpg | by eye, by the agent that built it; wide and phone. `coral.webp` is painted by `tools/coral.py` with heads 0.26 to 1.9 m wide before their rims are bent |
| 3 | Real coral and weed stand on it, thick near the start | PASS | proofs/swimhole-coral/before-after.jpg | by eye; from the usual camera height the painted bed carries most of the look, the solid pieces are small |
| 4 | The white veil at the start is gone; light lines are few and thin | PASS | proofs/swimhole-coral/before-after.jpg | by eye. A pale haze is left in the shallows in front of the boathouse |
| 5 | The view back over the pool is free in the south-east corner and at (-14, 17), wide and phone | PASS | proofs/swimhole-coral/blocked-views.jpg | the tall blooms were in the south-east corner, about (18, 15): claim 7 of swimhole-stone.md names (9.7, 18.9) by mistake. South-east swum to with keys, by a more direct way than before, so the dog looks another way. In the wide shape a pole stands at the left edge in the south-west |
| 6 | Banks stand in drifts of one color with quiet grass between | PASS | proofs/swimhole-coral/drifts.jpg | by eye; the shared `drifts` of `flora.js`. Closes claim 5 of swimhole-stone.md |
| 7 | Cost within 2 % of d526b0e | PASS | proofs/swimhole-coral/cost.txt | start +1.5 % (error 1.1), south -0.1 % (error 1.2); earlier versions read up to +3.0 % and were trimmed |
| 8 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-coral/stat.txt | 5 views, most 175 and 261k; 5312 is this commit, 5313 the base |
| 9 | Swim, climb out, ring, splash, steps, deck, jumping stone still work | PASS | proofs/swimhole-coral/play.txt | real keys |
| 10 | No flash in 40 frames in a row at 5 places | PASS | proofs/swimhole-coral/turn.txt | mean brightness steps under 1 of 255 |
| 11 | Golden and paint unchanged | PASS | proofs/swimhole-coral/looks.txt | 1280x720, one frame each |
| 12 | No console errors in 3 looks | PASS | proofs/swimhole-coral/console.txt | |
| 13 | All 13 limits swum to again on this commit | NOT_RUN | | done in the round before; here the south-east with keys, and the views in the sheets |
| 14 | Score from an independent reviewer | NOT_RUN | | |
| 15 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.
- The view back from the boathouse deck: left for the shared camera work.

## Mocks and stand-ins
- Headless Chromium with software rendering; most checks use seeded random numbers and a faked clock.
