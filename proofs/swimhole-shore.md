# Proof report: swimming hole, flowers back, jumping stone, coral under water

Commit: bc321f90a1169f8647c10ff235c1f0a97c06ec04
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is the pool code of 74913a0, the same as in a3411b1. The project branch (73492c1) was merged on the way; cost and pixel checks compare with 73492c1.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-shore/build.log | |
| 2 | South and west shore, south-east corner, rock isle and stop 2 have flowers in color drifts, tall heads and seed grass | PASS | proofs/swimhole-shore/before-after.jpg | judged by eye by the agent that built it. Less pink than wanted: the new blue recolor in the shared `flora.js` also turns pink heads on the wild cards violet |
| 3 | South shore has something to do: a jumping stone; the dog climbs it, leaps, lands with a splash, and cannot climb it from the water | PASS | proofs/swimhole-shore/jump.txt | real key events, stepped clock; two leaps shown in before-after.jpg |
| 4 | A landmark is in view at stops 1 and 2 without turning, wide and phone | PASS | proofs/swimhole-shore/landmark.txt | two cloths, WOOF and JUMP!, not the painted wall; small: 0.24 and 0.39 % of the frame wide, 0.41 and 0.65 % phone; landmark.jpg |
| 5 | Coral in the start view has a lit and a blue side, a water tint, a wobble and edges that fade | PASS | proofs/swimhole-shore/before-after.jpg | by eye; the wobble is in the shader and was not measured |
| 6 | No drawn line round sunken rocks | PASS | proofs/swimhole-shore/lines.jpg | top left now, bottom right with the old setting; taken before the rock edges were also softened. Dark rocks still show an edge against deep blue |
| 7 | The wake at stop 2 is no longer a pale smear | FAIL | proofs/swimhole-shore/wake.jpg | top before, bottom with river round 9: the white lines are fine now, the wide pale band is not. 28.7 % of the water right of the dog is over 20 of 255 brighter than its median (28.5 % before). It is the soft `wave` light (0.30) in `wakeTrail`, not edited here on request |
| 8 | Cost within 2 % of 73492c1 | PASS | proofs/swimhole-shore/cost.txt | start -0.2 % (error 1.8), south +0.6 % (error 1.0), on a shared machine; earlier, denser versions read +3.9 and +2.2 % and were trimmed |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-shore/stat.txt | 5 views, most 190 and 245k |
| 10 | Swim, climb out, push a ring, splash, steps, deck and rails still work | PASS | proofs/swimhole-shore/play.txt | real keys |
| 11 | No flash or pop in 40 frames in a row at 5 places | PASS | proofs/swimhole-shore/turn.txt | mean brightness steps under 1 of 255 |
| 12 | Golden and paint unchanged | PASS | proofs/swimhole-shore/looks.txt | 1280x720, one frame each |
| 13 | No console errors in 3 looks | PASS | proofs/swimhole-shore/console.txt | |
| 14 | No blurred seed disc: `makeAir(scene, true)` | PASS | proofs/swimhole-shore/before-after.jpg | none in the views looked at |
| 15 | Score from an independent reviewer | NOT_RUN | | |
| 16 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape.
- The picture for claim 6 is from a build before the merge.

## Mocks and stand-ins
- Headless Chromium with software rendering, seeded random numbers and a faked clock; the views are set by `__game.go`.
