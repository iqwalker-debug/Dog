# Proof report: the dog is always in view, drifts of one colour, new bark, softer wakes

Commit: 3eeaded460a047b6705f82b9598c1b06d92b3bdf
Date: 2026-12-29
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is adf1161 for the camera, 7cb7ef5 for the reviewer's pictures and cd38175 for cost, golden and paint.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-10/build.log | |
| 2 | At the limits of river, creek, bluff and swimming hole the dog is hidden in 0 views (before 87 of 1080) | PASS | proofs/r4river-10/view.txt | hidden = under 5 % seen. 952 views at the limits the dog can reach now. At the old places 2 of 1080 are left, both at river x 24.3 z 8.3, which can no longer be reached |
| 3 | The view is never blocked | FAIL | proofs/r4river-10/view.txt | over 35 % blocked: 60 views before, 11 now (9 river, 2 swimming hole). Left over: leaves, boathouse and bank round the dog, with the dog in an opening |
| 4 | Worst 10 places before and after, both shapes | PASS | proofs/r4river-10/worst-phone.jpg | and worst-wide.jpg with the reviewer's own spots. The bluff's trees were also thinned by the trail and bluff pass (cd38175), so the bluff gain is shared |
| 5 | The camera does not jump | PASS | proofs/r4river-10/motion.txt | largest step against the dog 0.44 m a frame (before 0.47), largest turn 5.4 degrees a frame (before 4.5), running and turning from every limit |
| 6 | The lens stays out of the creek's old oak | PASS | proofs/r4river-10/oak.jpg | |
| 7 | Bark is long broken ridges, no scales | PASS | proofs/r4river-10/oak.jpg | by eye; also picture.jpg |
| 8 | Planting in drifts of one colour with quiet grass; pink stays pink | PASS | proofs/r4river-10/picture.jpg | by eye |
| 9 | Creek rock without map lines, no sawn trunk foot, no flat fern field | PASS | proofs/r4river-10/picture.jpg | by eye, at the reviewer's spots creek_7 and creek_8 |
| 10 | No straight cut under the leaves on the east bank | PASS | proofs/r4river-10/worst-wide.jpg | second row, first pair |
| 11 | Wakes: no pale band, no hard dashes; no jagged ribbons in the mirrored clouds | PASS | proofs/r4river-10/picture.jpg | by eye, last row; east bank in worst-wide.jpg |
| 12 | Creek, bluff and swimming hole cost within 2 % | PASS | proofs/r4river-10/cost.txt | medians: creek 1098 against 1104, bluff 754 against 754, swimming hole 920 against 928 (bluff and swimming hole on b90e56e) |
| 13 | River costs within 2 % | FAIL | proofs/r4river-10/cost.txt | two runs on 07ca2eb: median +2.7 % (16 rounds) and +0.4 % (14); mean of all 30 rounds +2.1 %. Swimming +1.3 % before the last trim |
| 14 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-10/draws.txt | |
| 15 | No console error or warning in five levels | PASS | proofs/r4river-10/play.txt | |
| 16 | Golden and paint did not change | PASS | proofs/r4river-10/unchanged.txt | five levels, no pixel differs from cd38175 |
| 17 | Boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-10/play.txt | 07ca2eb |
| 18 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Checks marked 07ca2eb were not repeated on the commit above, which changes only the camera beside the creek's oak.
- The trail has its own camera and does not use `src/sight.js`; it was only checked for console errors and for golden and paint.

## Mocks and stand-ins
- Headless Chromium with software rendering; a fixed clock and fixed random numbers for claims 2 to 5, 12, 13 and 16. The dog is put down at each limit and the camera is given 60 frames to settle.
