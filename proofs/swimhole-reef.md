# Proof report: swimming hole, colored reef, rough stones, depth, wake

Commit: 74913a03e8a2a86d74630a6330f52a62887c9ba6
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is aa90f20 in the pictures and 850c8fe in the cost and pixel checks.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-reef/build.log | |
| 2 | Isle and blocks under water: rough stone, coral and weed in pink, orange, violet and teal, light net | PASS | proofs/swimhole-reef/before-after.jpg | views w04 and w06; judged by eye by the agent that built it |
| 3 | Rocks at the waterline: wet dark band, cracks, moss, small plants | PASS | proofs/swimhole-reef/before-after.jpg | views w04, w12, w11 |
| 4 | Three weakest other views fixed: even south and west shore with sea between the trunks (w11, w14), straight line on the bed at the lip (w02), empty beach (w10) | PASS | proofs/swimhole-reef/before-after.jpg | 22 views gone through, 8 shown |
| 5 | `?showroom=<breed>&face` shows the dog again | PASS | proofs/swimhole-reef/showroom.jpg | golden, husky, doodle; 0 errors in showroom.txt |
| 6 | Water color tells the depth: pale at the edge, teal, blue; border follows the bed height | PASS | proofs/swimhole-reef/before-after.jpg | views w12, w07, w14; the shader reads the bed height |
| 7 | The painted wall comes back into view at each of 3 stops when the player looks round | PASS | proofs/swimhole-reef/landmark.txt | frames in landmark.jpg; largest share of the frame at the worst stop 1.9 % |
| 8 | The wall is in view at each stop without turning | FAIL | proofs/swimhole-reef/landmark.txt | out of view at stops 1 and 2, where the dog faces away; in view at stop 3 |
| 9 | No flash or pop in 40 frames in a row: slow turn at 4 places, one swim to the isle | PASS | proofs/swimhole-reef/turn.txt | mean brightness steps under 1 of 255; the largest block jumps of an earlier build were looked at and are moving edges |
| 10 | Cost within 2 % of 850c8fe | PASS | proofs/swimhole-reef/cost.txt | -1.2 % with an error of 2.2 %, medians +0.3 %; start view only |
| 11 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-reef/stat.txt | 5 views |
| 12 | Swim, climb out, push a ring, splash, steps, deck and rails still work | PASS | proofs/swimhole-reef/play.txt | real keys |
| 13 | Golden and paint unchanged | PASS | proofs/swimhole-reef/looks.txt | 1280x720, one frame each |
| 14 | No console errors in 3 looks | PASS | proofs/swimhole-reef/console.txt | |
| 15 | Phone-shaped window holds | PASS | proofs/swimhole-reef/phone.jpg | 590x988 |
| 16 | Score 9 from an independent reviewer | NOT_RUN | | |
| 17 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Golden and paint in the phone shape (timed out). Cost of other views than the start.
- Pictures of river and creek after the small change in `mirrorWater` (the wake update moved into a function, same calls); only their console was checked, no errors.

## Mocks and stand-ins
- Headless Chromium with software rendering, seeded random numbers and a faked clock; the views are set by `__game.go`. In the landmark check the look round is a turn in place, then the dog is set back.
