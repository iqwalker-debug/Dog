# Proof report: open woods, cool and warm rocks, richer river water, an eased camera

Commit: 88ff4c1a796638237a2b6ecfe286b27154471eb4
Date: 2026-12-31
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 6b9cfa9. In the pictures before is left, after is right.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-18/build.log | |
| 2 | Big rocks: warm planes in the sun, violet planes in the shade, dark wet band with moss, no large drawn cracks | PASS | proofs/r4river-18/rocks.jpg | by eye |
| 3 | The bank woods open on sky and hills | PASS | proofs/r4river-18/open.jpg | by eye, rows 2 to 4 |
| 4 | Fewer views with under 15 % sky | PASS | proofs/r4river-18/view.txt | 725 before, 249 now, of 1,792; under 5 %: 239 to 20 |
| 5 | No river view has under 15 % sky | FAIL | proofs/r4river-18/view.txt | 249 left |
| 6 | Water: broad depth steps, clouds in the mirror, torn foam round rocks and dogs, no thin net on deep ground | PASS | proofs/r4river-18/rocks.jpg | by eye |
| 7 | Start view, right half: lower far wood in steps, sky behind the boathouse | PASS | proofs/r4river-18/open.jpg | by eye, first row |
| 8 | No river view with a hidden dog | FAIL | proofs/r4river-18/view.txt | 3 before, 1 now, of 1,792 |
| 9 | No new view with a hidden dog in the other levels | FAIL | proofs/r4river-18/view.txt | pool, wide: two new, (-13.6, -9.3) 62 to 59 % seen, (12, -4) 63 to 56 %. Pool wide 6 to 8, pool phone 8 to 7; creek 5 and bluff 0 as before |
| 10 | The largest camera step in a frame is smaller | PASS | proofs/r4river-18/motion.txt | 0.448 to 0.410 m, 99 % under 0.384 to 0.381 m; largest turn 5.7 to 5.2 degrees |
| 11 | Cost: median at most +1 % on the river, pool and creek | PASS | proofs/r4river-18/cost.txt | hills -1.94, start -3.42, mid river -2.89, rock view -11.78, pool +0.54, creek -0.08 and -0.80 |
| 12 | Cost: median at most +1 % on the bluff | FAIL | proofs/r4river-18/cost.txt | +1.07, 95 % interval -0.84 to 2.99, 60 pairs. The bluff draws none of the changed shaders or rows; the camera rule is the only shared change, so noise is likely but not shown |
| 13 | Cost: the whole 95 % interval at most +1 % | FAIL | proofs/r4river-18/cost.txt | upper ends over 1: hills +1.08, pool +1.45, creek +1.33 and +1.91, bluff +2.99. Shared machine |
| 14 | Golden and paint did not change | PASS | proofs/r4river-18/unchanged.txt | no pixel differs in the eight pairs listed |
| 15 | Paint look of trail and creek | NOT_RUN | | |
| 16 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-18/play.txt | 715ce0f failed this: a row of trees that a glade emptied broke a shader; 88ff4c1 fixes it |
| 17 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- The river views, motion, pictures and the cost of river and pool were taken on 715ce0f. After it only an early return for an empty row of trees was added (`flora.js`).
- The calmer moss tone in `placeProps` also reaches the pool's props; pool pictures were not compared.
- The comparison with the photos was by eye and is not stored: the photos stay out of the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap.
