# Proof report: river rocks painted along their form, gardens on them, life on the water

Commit: 3823a0e
Date: 2027-01-01
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is 1427a0b. In views.jpg before is left, after is right; in hidden.jpg before is the upper row.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-20/build.log | |
| 2 | Start view keeps its look | PASS | proofs/r4river-20/views.jpg | by eye, row 1; not pixel for pixel: the far rocks changed |
| 3 | Near rocks: no straight vertical shade edges, no dark band at the right; layers, cracks, pale edges, moss, plants, a wet foot and a reflection | PASS | proofs/r4river-20/views.jpg | by eye, rows 2, 4 and 5 |
| 4 | The rock in row 4 no longer fills half the picture | PASS | proofs/r4river-20/views.jpg | by eye |
| 5 | Lily pads, petals, fish shadows and current lines on the middle of the river | PASS | proofs/r4river-20/views.jpg | by eye; faint at this size, rows 2 and 3 |
| 6 | The water to the south (row 6) is no longer plain | FAIL | proofs/r4river-20/views.jpg | hardly changed |
| 7 | The far shore lawn is planted | NOT_RUN | | left for the next round |
| 8 | The three fight places are clear and the dog is fully seen | PASS | proofs/r4river-20/open.jpg, proofs/r4river-20/view.txt | six views, 100 % seen |
| 9 | Fewer river views with a hidden dog | PASS | proofs/r4river-20/view.txt | 149 before, 131 now, of 1,792 |
| 10 | No river view got a hidden dog that had none | FAIL | proofs/r4river-20/view.txt | 23 did; in the four of them I looked at, an opened rock (3) or bank flowers (1) cover the dog |
| 11 | No dark blue hole where a rock opens before the lens | PASS | proofs/r4river-20/hidden.jpg | by eye, three views; 1427a0b had it |
| 12 | No loose leaves where a rock opens | FAIL | proofs/r4river-20/hidden.jpg | flattened leaves hang in the gap in the wide view |
| 13 | Fewer river views with under 15 % sky | PASS | proofs/r4river-20/view.txt | 579 before, 565 now; under 5 %: 138 to 135 |
| 14 | Pool: no more views with a hidden dog | PASS | proofs/r4river-20/view.txt | 25 before, 24 now, of 440; measured on 596e67b |
| 15 | Camera motion did not change | PASS | proofs/r4river-20/motion.txt | largest step 0.475 m in both; largest turn 7.8 and 8.0 degrees |
| 16 | Cost: median at most +1 % on the river | FAIL | proofs/r4river-20/cost.txt | hills +1.71 (-2.28 to 3.85), start +1.79 (0.84 to 2.95), mid river +2.07 (-0.30 to 4.13), rock view +6.17 (3.89 to 8.58) |
| 17 | Cost: median at most +1 % on pool and creek | PASS | proofs/r4river-20/cost.txt | 80 pairs: pool +0.68 (-0.23 to 1.59), creek +0.29 (-0.78 to 0.97); measured on 596e67b |
| 18 | Cost: median at most +1 % on the bluff | FAIL | proofs/r4river-20/cost.txt | 40 pairs: +1.39 (-0.56 to 2.65), measured on 596e67b |
| 19 | Golden and paint did not change | PASS | proofs/r4river-20/unchanged.txt | no pixel differs in the eight pairs listed |
| 20 | Paint look of trail and creek | NOT_RUN | | |
| 21 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-20/play.txt | |
| 22 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Pool, creek and bluff were not measured again on 3823a0e. It changes the river level and `seedGrass()` only behind a new flag that only the river sets.
- The comparison with the photos was by eye and is not stored: the photos stay out of the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle. Bandits and friends move, so single views differ a little from run to run.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap. The tool's own PASS or FAIL line uses another rule: the upper end at most 2 %.
