# Proof report: the bluff rolls down to a near valley, the trail gets landmarks, plain corners filled

Commit: 34ee270de9d54503792b9a10ddad39cb62f3921f
Date: 2027-01-01
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = 1427a0b (the joined branch before this work). Changed: `src/levels/bluff.js`, `src/levels/places/bluff.js`, `src/levels/places/nooks.js` (new), `src/levels/trail.js`, `src/levels/trackside.js` (new), `src/vista.js`.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-19/build.log | |
| 2 | Bluff start: valley with fields, road, roofs and bay larger, nearer and with more contrast | PASS | proofs/r4trail-19/bluff-start-old-above-new-below.jpg | by eye |
| 3 | The flat pink belt is gone; mixed colours | PASS | proofs/r4trail-19/bluff-start-old-above-new-below.jpg | by eye |
| 4 | The slope runs steeply from the lens, full of flowers, as in the swing photo | FAIL | proofs/r4trail-19/phone-old-left-new-right.jpg | the play ground before the swing stays flat; on a phone few flowers show |
| 5 | No straight end, bare strip or empty edge at 16 points round the bluff | PASS | proofs/r4trail-19/bluff-edges-new.jpg | by eye |
| 6 | No such edge along the trail | PASS | proofs/r4trail-19/trail-walk-old-left-new-right.jpg | by eye, 11 points; the lens faces down the line only |
| 7 | Trail: something to look at every 20 m or so | PASS | proofs/r4trail-19/trail-walk-old-left-new-right.jpg, proofs/r4trail-19/trail-phone-new.jpg | crossing 12, washing 24, handcar 46, bridge 62, cat and hut 74 to 77, halt 94 to 110, crossing 128, lookout 139, lighthouse |
| 8 | Each trail landmark has a use in play | FAIL | proofs/r4trail-19/trail-walk-old-left-new-right.jpg | they are to look at; only the cat is coded to answer the dogs, and that was not tested |
| 9 | A far train | NOT_RUN | | not built |
| 10 | East lane, corner, west hedge have something of their own; Duck Spring mirrors trees and sky | PASS | proofs/r4trail-19/bluff-places-old-left-new-right.jpg | by eye; rose gate, beehives, stone lantern |
| 11 | No plants before a dog that leaves the rails | FAIL | proofs/r4trail-19/trail-walk-old-left-new-right.jpg | lower than before; at 95 m flowers still stand before the golden dog |
| 12 | Shade before the doodle, bush shadows on the cliff, western shade | FAIL | proofs/r4trail-19/bluff-start-old-above-new-below.jpg, proofs/r4trail-19/bluff-places-old-left-new-right.jpg | denser blades, longer and darker shadows; the western shade is still mostly plain green |
| 13 | Cost at most +1 % on the median | PASS | proofs/r4trail-19/numbers.txt | bluff -2.1 % (-3.6 to 0.1), trail -1.6 % (-3.1 to 0.7), 20 pairs each |
| 14 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-19/numbers.txt | |
| 15 | Bluff camera at the limits no worse than before | PASS | proofs/r4trail-19/numbers.txt | bad views 3 and 2, before 3 and 3; one phone view shows .61 of the dog, before .98 |
| 16 | Golden and paint looks unchanged on five levels; creek, river and swimming hole unchanged in summer | PASS | proofs/r4trail-19/numbers.txt | creek summer differed by 491 pixels in one pair, then 0 in two more |
| 17 | No console errors on five levels; things, pack and older play checks pass on the bluff | PASS | proofs/r4trail-19/numbers.txt | |
| 18 | Three fight places dry and walkable within 5 m | PASS | proofs/r4trail-19/numbers.txt | |
| 19 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and pixel checks. The dog was put down at the places by script; the start views are untouched.
- Other jobs, among them one of these checks, ran on the machine during the cost runs; old and new were measured in turn.
- Golden and paint pairs of trail, creek, river and swimming hole were taken one commit earlier (b8583fb); the last commit changes summer code of the bluff only.
