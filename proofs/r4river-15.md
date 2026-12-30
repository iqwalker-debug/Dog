# Proof report: the lens steps past boats, bench and rocks; one-mass limestone; built city shore; turquoise channels

Commit: 765606642689b2ef564c1282d22e9332d58fdb70
Date: 2026-12-30
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 2e2c127.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-15/build.log | |
| 2 | At the pool boat, the bluff bench and the moored river boat the lens stands to the side; no torn hole | PASS | proofs/r4river-15/solids.jpg | by eye, first three rows; before left, after right |
| 3 | There the dog is seen better than before | PASS | proofs/r4river-15/solids.txt | |
| 4 | Where a solid still opens it is a soft round dither, the same on inner and outer faces | PASS | proofs/r4river-15/solids.jpg | by eye, last row (dock post); the dots can be seen at 1280x720 |
| 5 | Over all views no new hidden dog | FAIL | proofs/r4river-15/view.txt | blocked views 26 before, 17 now of 2,056; one is new: river 44.1 on a phone, 67 % seen before, 58 % now |
| 6 | The midriver rock is one limestone mass on a broad foot, warm, not floating | PASS | proofs/r4river-15/river.jpg | by eye |
| 7 | Play views away from the start: no dark blue middle, no olive plates | PASS | proofs/r4river-15/river.jpg | by eye; four of eight views shown |
| 8 | City shore: quay with arches, doors, stairs, gate towers, planting | PASS | proofs/r4river-15/river.jpg | by eye |
| 9 | Cost: upper end of the 95 % interval at most +2 % | FAIL | proofs/r4river-15/cost.txt | medians lie between -3.3 and +1.1 %. Upper end within +2 %: hills +1.8, creek +1.5, pool +0.2. Over it: river start +3.8, rock +3.1, mid river +2.3, bluff +2.1. The machine was shared, so 40 pairs leave wide intervals |
| 10 | Start and play views at 1280x720 and 390x844 | PASS | proofs/r4river-15/shapes.jpg | by eye |
| 11 | The camera moves as before | PASS | proofs/r4river-15/motion.txt | same steps, turns and tilts |
| 12 | Golden and paint did not change | PASS | proofs/r4river-15/unchanged.txt | five levels, no pixel differs |
| 13 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-15/play.txt | |
| 14 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Claims 5 and 11 were run on d6275a0. The commits after it change only shaders: rock colour, light on deep water, an early exit in the dither.
- In `shapes.jpg` the creek and pool pictures are from 2d325fb, the river ones from the commit above. Golden and paint of trail, creek and bluff are from 2d325fb, of river and pool from the commit above.
- The boats stop the dog 0.2 to 0.25 m farther out. The test still puts the dog at the old spots, which is harder than play.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap.
