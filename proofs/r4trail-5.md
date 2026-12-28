# Proof report: trail and bluff, fifth pass (trees, a varied line, the rock face)

Commit: f19f014135f6a199210a96589fdc63514fedf528
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-5/build.log | |
| 2 | Trail conifers: three shapes with sagging boughs, sky between them, a visible trunk; most trees are now round and leafy | PASS | proofs/r4trail-5/trail.jpg | by eye |
| 3 | The line changes along the way: sea, wood, flower cutting, halt with fence, open bend | PASS | proofs/r4trail-5/trail.jpg | by eye, 14 places from s 2 to 154, then the signal and three walker-camera views |
| 4 | At the halt, stopping and pressing Space seats the dogs and clears the signal; it falls back 25 m on; Space elsewhere does not move it | PASS | proofs/r4trail-5/play.txt | |
| 5 | Bluff rock: rounded beds, cracks, plants on the ledges, cool shade | PASS | proofs/r4trail-5/bluff.jpg | by eye, 14 views, all four limits |
| 6 | Far woods: tree sizes and tones vary in patches, bluer with distance | PASS | proofs/r4trail-5/bluff.jpg | by eye; at the far left the picture is still coarse |
| 7 | Creek and swimming hole still look right with the new coast picture | PASS | proofs/r4trail-5/coast-elsewhere.jpg | by eye |
| 8 | Walk, lamps, swing and 5 m leash work; no page errors | PASS | proofs/r4trail-5/play.txt | `pawGap` is the height of the dogs |
| 9 | Under 250 draw calls and 700k triangles; coast picture under 1 MB | PASS | proofs/r4trail-5/numbers.txt | 206 and 166 calls |
| 10 | Frame time at or under the last pass | FAIL | proofs/r4trail-5/numbers.txt | means are 2 to 3% higher; single readings differ by up to 20%, so this shows no clear change, not a saving |
| 11 | Golden and paint looks unchanged | PASS | proofs/r4trail-5/golden-paint-walk.jpg | by eye, pairs before then after |
| 12 | Leafy branches close over the rails, with dappled light | FAIL | proofs/r4trail-5/trail.jpg | the crowns stand on both sides but leave a gap of sky; closing it cost about 20% more frame time |
| 13 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- Cost on the final code was timed at the trail start, the wood and the bluff start only.
- The trail camera always faces along the rails, so there is no view back to check.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader. Dogs were put down at each spot by script, then the real camera settled. `?scale=0.5` for the play, walk and older-look checks.
