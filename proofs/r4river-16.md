# Proof report: wooden barrels, soft grass, clean cutaways, planted shore, calmer rocks

Commit: 23fe5a235ade475ce97dc1c2f2f1a6c923ea8550
Date: 2026-12-31
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 3d154fc.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-16/build.log | |
| 2 | Barrels have staves, iron hoops, a lid, a light and a shaded side; posts a cap and a band; stone stays warm | PASS | proofs/r4river-16/cutaway.jpg | by eye, first two rows; fine grain is weak close up |
| 3 | At the start no dry grass crosses a dog; the ears are slim with clean edges | PASS | proofs/r4river-16/start.jpg | by eye, third row |
| 4 | No dots on dock post, dock boards, parasol edge and river rock at 1280x720 | PASS | proofs/r4river-16/cutaway.jpg | by eye; rock in rocks.jpg. Rails can end in the air where their post is hidden |
| 5 | White squiggles on the phone and white specks near the lens are gone | PASS | proofs/r4river-16/start.jpg | by eye |
| 6 | Shore walls broken up by ivy, stains, shade and trees | PASS | proofs/r4river-16/start.jpg | by eye, second row |
| 7 | Rocks beside the lens show larger planes and less speckle | PASS | proofs/r4river-16/rocks.jpg | by eye |
| 8 | No new view with a hidden dog | PASS | proofs/r4river-16/view.txt | 17 before, 11 now of 2,056. One that was hidden before got worse: pool 44.0, dog put down on the barrels, 49 to 29 % wide, 47 to 28 % phone. The barrels now stop the dog there |
| 9 | Cost: median at most +1 % | PASS | proofs/r4river-16/cost.txt | medians -1.02 to +0.44 % in seven places, 40 pairs each |
| 10 | Cost: the whole 95 % interval at most +1 % | FAIL | proofs/r4river-16/cost.txt | only bluff (-0.98 to +0.74). Upper ends: mid river +3.27, hills +2.84, rock view +2.69, river start +2.11, pool +2.09, creek +1.61. Shared machine |
| 11 | Golden and paint did not change | PASS | proofs/r4river-16/unchanged.txt | no pixel differs in the eight pairs listed |
| 12 | Paint look of trail and creek | NOT_RUN | | |
| 13 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-16/play.txt | |
| 14 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Cost and the creek views were run on 745d7f7. The commit after it changes one number in the vertex shader and where the dog may walk at the pool.
- The camera's own movement code did not change, so the motion test was not repeated.
- The side-by-side with the river photo was by eye and is not stored: the photos stay out of the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap.
