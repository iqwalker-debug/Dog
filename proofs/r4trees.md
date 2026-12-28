# Proof report: summer trees, bushes and treelines, round 4

Commit: fcfd1519a04f4a5c4348ca40d2f63bb302440422
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trees/build.log | |
| 2 | Five levels load with no page errors | PASS | proofs/r4trees/levels.txt | the river's two lines are the software driver's screenshot notice |
| 3 | Trees have dark cool shade, sunlit leaves at the top and rim, leaf outlines against the sky, mixed kinds and heights | PASS | proofs/r4trees/start.jpg | pairs: before, after; river, swimming hole, trail, creek. Steps: proofs/r4trees/rounds.jpg. Pictures used: proofs/r4trees/atlas.jpg |
| 4 | A tree holds up from 3 m, with bark, limbs and single leaves | PASS | proofs/r4trees/near.jpg | river, then trail; from 11 m: proofs/r4trees/eleven-metres.jpg |
| 5 | No card edge or gap in four directions on river, creek and swimming hole | PASS | proofs/r4trees/directions.jpg | judged by eye; landscape: proofs/r4trees/wide.jpg |
| 6 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trees/numbers.txt | |
| 7 | At most 5% more software-GPU time | PASS | proofs/r4trees/numbers.txt | river +2.5% by the mean, creek +0.8%, the others not higher |
| 8 | Golden and paint looks unchanged | PASS | proofs/r4trees/golden-paint.jpg | river and creek, each pair: before, after; judged by eye |
| 9 | Far trees on the trail sit in the valley's colors | FAIL | proofs/r4trees/start.jpg | two conifers past the hill turn pale blue in the distance haze, in front of a more colorful valley |
| 10 | 60 fps on the iPhone 17 | NOT_RUN | | no phone here |

## Skipped
- Swimming, ball, treats and plants bending were not played again; their code was not changed.
- Ian's reference photos are not in the repo; the comparison with them stays outside it.
- A 3840x2160 screenshot; the phone view was the target.

## Mocks and stand-ins
- Headless Chromium with software rendering; the camera was placed by script for claims 4 and 5.
