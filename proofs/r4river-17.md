# Proof report: broken rock tops, a lens that goes round rocks, whole rails, softer mirror, real quay trees

Commit: ea9b836b6ceadea5f19b5db8992b2bac93b95fcb
Date: 2026-12-31
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is a52a6b7.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-17/build.log | |
| 2 | The river rocks end in broken, slanted blocks with stains and hard shadow; no flat lime top; moss only in gaps | PASS | proofs/r4river-17/named.jpg | by eye, the reviewer's own script and spots; more rocks in rocks.jpg |
| 3 | At the three named camera spots the sky is back and the dog is whole | PASS | proofs/r4river-17/named.jpg | by eye, wide and phone |
| 4 | Views tilted over 25 degrees | PASS | proofs/r4river-17/view.txt | 0 before and after: the lens limit is 17 wide, 22 phone. Over 12 degrees: 164 before, 5 now, of 1,792 |
| 5 | Fewer views with under 15 % sky | PASS | proofs/r4river-17/view.txt | 752 before, 641 now, of 1,792 |
| 6 | No river view has under 15 % sky | FAIL | proofs/r4river-17/view.txt | 641 left. Most of those looked at face the near wood, whose trees fill the picture |
| 7 | Fewer river views with a hidden dog | PASS | proofs/r4river-17/view.txt | 43 before, 5 now |
| 8 | No new river view with a hidden dog | FAIL | proofs/r4river-17/view.txt | two: (11.9, -49.9) wide, 62 to 54 % seen; (25, -33.7) phone, 68 to 59 % |
| 9 | A rail hides together with its posts; no stones through the boathouse deck | PASS | proofs/r4river-17/parts.jpg | by eye, first row |
| 10 | Tree reflections are soft masses, not large pixels | PASS | proofs/r4river-17/parts.jpg | by eye, second row |
| 11 | Quay trees have boughs, ragged crowns and leaves | PASS | proofs/r4river-17/parts.jpg | by eye, third row: the painted picture itself |
| 12 | Cost: median at most +1 % | PASS | proofs/r4river-17/cost.txt | medians: river start -0.17, hills +0.75, rock view -2.77, mid river +0.77, pool -0.44, creek +0.19 (40 or 30 pairs). Bluff: runs of 30, 50 and 60 pairs gave +2.02, +0.82, -0.23; together n 140 median 0.00% 95% -0.23 to 0.68 |
| 13 | Cost: the whole 95 % interval at most +1 % | FAIL | proofs/r4river-17/cost.txt | upper ends over 1: hills +1.50, mid river +1.28, bluff +4.27 and +4.01 in its two noisy runs. Shared machine |
| 14 | Golden and paint did not change | PASS | proofs/r4river-17/unchanged.txt | no pixel differs in the eight pairs listed |
| 15 | Paint look of trail and creek | NOT_RUN | | |
| 16 | The camera moves no more abruptly | FAIL | proofs/r4river-17/motion.txt | largest step in a frame 0.38 to 0.45 m, 99 % of steps under 0.36 to 0.38 m; largest turn 5.6 to 5.7 degrees. It swings round rocks instead of diving |
| 17 | No console error or warning in five levels; boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-17/play.txt | |
| 18 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- The view grids, console and play were run on c504f62, the motion test and named.jpg on 2070708. Golden and paint were compared again on the final commit. After c504f62 only the size and filter of the mirror picture changed; c504f62 itself changed which small blocks fold away.
- The side-by-side with the harbor photo was by eye and is not stored: the photos stay out of the repo.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers (named.jpg: real keys and clock). The dog is put down at each spot and the camera gets 60 frames to settle.
- Cost is the CPU time of the browser's GPU process, both builds in turns on a machine shared with other programs; 95 % interval of the median difference by bootstrap.
