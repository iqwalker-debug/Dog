# Proof report: trail and bluff, round 4

Commit: cf36d8acbf75eedd653bed050a2575938c88b089
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail/build.log | |
| 2 | Trail: old railway over a bay with cliffs, town, glitter and a bowed horizon, at four places, upright and wide | PASS | proofs/r4trail/trail.jpg, proofs/r4trail/trail-wide.jpg | judged by eye |
| 3 | Bluff: cracked limestone with plants in the joints, a swing, the coast behind; four directions | PASS | proofs/r4trail/bluff.jpg | before: proofs/r4trail/bluff-before.jpg |
| 4 | Creek looks over the same coast | PASS | proofs/r4trail/creek.jpg | four directions |
| 5 | River and swimming hole still draw after the merge and the `flora.js` edits | PASS | proofs/r4trail/all-levels.jpg | one view each, before the final picture of the coast |
| 6 | Swing answers wind and dog; lamps blink near and rest far; the walk runs; dogs stay inside the 5 m leash; no page errors | PASS | proofs/r4trail/play.txt, proofs/r4trail/trail-walk.jpg | |
| 7 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail/numbers.txt | trail 189, bluff 118, creek 178 calls |
| 8 | At most 5% more software-GPU time | PASS | proofs/r4trail/numbers.txt | means: trail -3% (+4% in an earlier run), bluff -6%, creek -1%; noise is about as large |
| 9 | One new texture under 1 MB | PASS | proofs/r4trail/numbers.txt | coast.webp 833 KB |
| 10 | Golden and paint looks unchanged on both levels | PASS | proofs/r4trail/golden-paint.jpg | by eye, pairs before then after; not a pixel test |
| 11 | Matches the owner's photos | FAIL | proofs/r4trail/trail.jpg, proofs/r4trail/bluff.jpg | closer, not equal: plants and near stone are simpler, the far inland hill is soft |
| 12 | 60 fps on the MacBook and RTX 3070 | NOT_RUN | | no such GPU in the container |

## Skipped
- 3840x2160 screenshots: the software GPU is too slow; views are 590x988 and 1280x720.
- The owner's photos are not in this repo by their rule, so the comparison was made outside it.
- A test that jumps along the trail (`__game.go`) can catch a dog mid-step with a stretched leg; walking there does not show it.

## Mocks and stand-ins
- Headless Chromium with SwiftShader in place of a real GPU and Safari; `?scale=0.5` for the walk, play and older-look checks.
