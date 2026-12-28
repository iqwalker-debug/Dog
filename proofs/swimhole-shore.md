# Proof report: swimming hole, flowers back, jumping stone, coral under water

Commit: 86758ca49d8fdb440af3a46177c97b505a3c0c0e
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is the pool code of 74913a0, the same as in a3411b1; cost and pixel checks compare with a3411b1.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-shore/build.log | |
| 2 | South and west shore, south-east corner, rock isle and stop 2 have flowers in color drifts, tall heads and seed grass | PASS | proofs/swimhole-shore/before-after.jpg | judged by eye by the agent that built it; stop 1 and 2 taken before the last change to the reef edges |
| 3 | South shore has something to do: a jumping stone; the dog climbs it, leaps, lands with a splash, and cannot climb it from the water | PASS | proofs/swimhole-shore/jump.txt | real key events, stepped clock; two leaps shown in before-after.jpg |
| 4 | A landmark is in view at stops 1 and 2 without turning, wide and phone | PASS | proofs/swimhole-shore/landmark.txt | two cloths, WOOF and JUMP!, not the painted wall; small: 0.24 and 0.38 % of the frame wide, 0.41 and 0.65 % phone; landmark.jpg |
| 5 | Coral in the start view has a lit and a blue side, a water tint, a wobble and edges that fade | PASS | proofs/swimhole-shore/before-after.jpg | by eye; the wobble is in the shader and was not measured |
| 6 | No drawn line round sunken rocks | PASS | proofs/swimhole-shore/lines.jpg | top left now, bottom right with the old setting; taken before the rock edges were also softened. Dark rocks still show an edge against deep blue |
| 7 | The wake at stop 2 is no longer a pale smear | FAIL | proofs/swimhole-shore/landmark.jpg | unchanged here on purpose: `wakeTrail` belongs to the river work. 28.5 % of the water right of the dog is over 20 of 255 brighter than its median |
| 8 | Cost within 2 % of a3411b1 | PASS | proofs/swimhole-shore/cost.txt | committed build: start +0.2 % (error 1.7), south -2.5 % (error 2.4). The errors are as large as the limit; earlier, denser versions read +3.9 and +2.2 % and were trimmed |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-shore/stat.txt | 5 views, most 180.5 and 233k |
| 10 | Swim, climb out, push a ring, splash, steps, deck and rails still work | PASS | proofs/swimhole-shore/play.txt | real keys |
| 11 | No flash or pop in 40 frames in a row at 5 places | PASS | proofs/swimhole-shore/turn.txt | mean brightness steps under 1 of 255 |
| 12 | Golden and paint unchanged | PASS | proofs/swimhole-shore/looks.txt | 1280x720, one frame each |
| 13 | No console errors in 3 looks | PASS | proofs/swimhole-shore/console.txt | |
| 14 | Score from an independent reviewer | NOT_RUN | | |
| 15 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.
- Claims 3, 4, 9, 10 and 11 were checked one step before the commit; the only change after them was the color of reef edges in `stones.js`.

## Mocks and stand-ins
- Headless Chromium with software rendering, seeded random numbers and a faked clock; the views are set by `__game.go`.
