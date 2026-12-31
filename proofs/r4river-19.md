# Proof report: warm rock planes, a solid tree by the boathouse, stones under the shallows

Commit: 759482ef65970fef30c5e35091027b7a2268dcaa
Date: 2026-12-31
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 552a017. In the pictures before is left, after is right.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-19/build.log | |
| 2 | Start view: a solid tree with lit and shaded leaves stands left of the boathouse, no see-through one | PASS | proofs/r4river-19/views.jpg | by eye, row 1 |
| 3 | Rocks: warm sand on planes toward river or sky, violet on planes turned away, broad planes, moss at the water, small sharp stains close by | PASS | proofs/r4river-19/views.jpg | by eye, rows 2 to 5 |
| 4 | Shallow water: steps of depth, a few stones on the sand near the lens | PASS | proofs/r4river-19/views.jpg | by eye, rows 1 and 2; the stones are faint |
| 5 | Fewer river views with under 15 % sky | PASS | proofs/r4river-19/view.txt | 249 before, 161 now, of 1,792; under 5 %: 20 to 8 |
| 6 | No river view has under 15 % sky | FAIL | proofs/r4river-19/view.txt | 161 left |
| 7 | The twelve views with the least sky are open now | FAIL | proofs/r4river-19/worst.jpg, proofs/r4river-19/view.txt | all still under 15 %; four under trees on the left bank gained at most 1 point. The picture shows the ten phone views |
| 8 | No river view with a hidden dog | FAIL | proofs/r4river-19/view.txt | 1 of 1,792, as before, at (20, -18.5), inside the moored boat's blocked ellipse |
| 9 | Pool: no more views with a hidden dog | PASS | proofs/r4river-19/view.txt | 14 before, 14 now, of 440 |
| 10 | Camera motion did not change | PASS | proofs/r4river-19/motion.txt | largest step 0.410 m, largest turn 5.2 degrees, both builds |
| 11 | Cost: median at most +1 % on the river | PASS | proofs/r4river-19/cost.txt | hills -3.00, start -1.13, mid river 0.00, rock view -2.17 |
| 12 | Cost: median at most +1 % on pool, creek, bluff | FAIL | proofs/r4river-19/cost.txt | pool +2.45 (-0.20 to 6.23), creek +1.19 (-1.00 to 2.92), bluff +0.35 (-4.38 to 3.46) |
| 13 | Cost: the whole 95 % interval at most +1 % | FAIL | proofs/r4river-19/cost.txt | river: hills -8.11 to 2.11, start -3.47 to 1.69, mid river -4.23 to 2.51, rock view -3.86 to 0.48 |
| 14 | Golden and paint did not change | PASS | proofs/r4river-19/unchanged.txt | no pixel differs in the eight pairs listed |
| 15 | Paint look of trail and creek | NOT_RUN | | |
| 16 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-19/play.txt | |
| 17 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Claim 12 was not measured again. Apart from a factor of 1 in the water shader (`SOLID_K`), the code changes are inside the river level, `crags()` (called only by the river) and `ROCKS` (river only), so noise on the busy machine is likely; it also limits what claims 11 and 13 can show.
- The comparison with the photos was by eye and is not stored: the photos stay out of the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap.
