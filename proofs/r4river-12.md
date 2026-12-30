# Proof report: the horizon stays in the picture, soft far fields, crisp river rock

Commit: 25b95fcabaacd0368a4b75de6a255fca01371618
Date: 2026-12-30
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

"Before" is af5ad96. The camera is commit 21d1f3c, the river 25b95fc.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-12/build.log | |
| 2 | The lens looks at most 25 degrees down on creek, river, bluff and swimming hole | PASS | proofs/r4river-12/view.txt | 1,864 settled views at 1280x720 and 390x844: 100 over 25 degrees before, 0 now; most 17.1 (desktop) and 22.4 (phone) |
| 3 | The horizon stays in the frame | PASS | proofs/r4river-12/view.txt | at least 7.9 degrees of picture above it; trees can still stand in front of the sky |
| 4 | Not more blocked views | PASS | proofs/r4river-12/view.txt | dog under 60 % seen or over 35 % near: 246 before, 105 now; no level and shape is worse. 13 single views got worse, 9 of them on the creek |
| 5 | The view is never blocked | FAIL | proofs/r4river-12/view.txt | the worst is a phone view on the river's east bank with 9 % of the dog seen, as before |
| 6 | The camera does not jump, and holds the limit in motion | PASS | proofs/r4river-12/motion.txt | creek and river, running and turning beside the stones: largest step 0.44 m a frame (before 0.44), largest turn 5.8 degrees (before 6.0), most 17.1 degrees down (before 69) |
| 7 | River hills: small pale houses, soft fields, blue air, no stripes, no red roofs | PASS | proofs/r4river-12/picture.jpg | by eye |
| 8 | River rock: chips, pebbles and stains with hard borders, no moss, no blurred picture | PASS | proofs/r4river-12/picture.jpg | by eye |
| 9 | Start, play and turned views at three shapes | PASS | proofs/r4river-12/shapes.jpg | by eye; the sheet shows 1920x1080 and 390x844 |
| 10 | Cost within 2 % | PASS | proofs/r4river-12/cost.txt | medians of 16 rounds: river -0.9 %, creek -0.2 %, bluff -4.1 %, swimming hole 0 %; before the hills 0 %, beside the rock +0.6 % |
| 11 | No console error or warning in five levels | PASS | proofs/r4river-12/play.txt | |
| 12 | Golden and paint did not change | PASS | proofs/r4river-12/unchanged.txt | five levels, no pixel differs |
| 13 | Boat, dock, swimming, rock, ball and treats work | PASS | proofs/r4river-12/play.txt | |
| 14 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software.
- Trail cost: not measured. It has its own camera and none of the river's props.
- Motion was measured on creek and river only.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock and fixed random numbers. The dog is put down at each spot and the camera gets 60 frames to settle.
- In picture.jpg the creek and hill pairs show nearly the same spot, not the same frame.
