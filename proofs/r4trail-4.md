# Proof report: trail and bluff, fourth pass (play views)

Commit: 403230b782997079c2f46f44ff2e35c0f7a1a584
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-4/build.log | |
| 2 | Clouds stay along the whole trail | PASS | proofs/r4trail-4/trail.jpg | corrected in the fifth pass: the walk ends at s 154, so the views named 170 and 199 show that same place; 11 places, s 1 to 154 |
| 3 | Sky and water mirror still right in creek, river and swimming hole | PASS | proofs/r4trail-4/sky.jpg | by eye, one or two views each |
| 4 | Bluff: no floating trees or sawn trunks, one modelled rock face, grass and flowers to the walk limit | PASS | proofs/r4trail-4/bluff.jpg | by eye, 14 views, all four limits |
| 5 | Trail: no cut ledge at s30, planted slopes at s60 and s130, four conifer shapes | PASS | proofs/r4trail-4/trail.jpg | by eye |
| 6 | Trail holds up from the walker camera (V) while drifting left and right | PASS | proofs/r4trail-4/trail.jpg | last three pictures |
| 7 | Walk, lamps, swing and 5 m leash work; no page errors | PASS | proofs/r4trail-4/play.txt | `pawGap` in this log is the height of the dogs, not a gap |
| 8 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-4/numbers.txt | 191 and 169 calls |
| 9 | Frame time at or under the last pass | FAIL | proofs/r4trail-4/numbers.txt | means are 1% higher on both levels; runs differ by up to 13%, so this shows no clear change, not a saving. Bluff draws 11% more triangles |
| 10 | Golden and paint looks unchanged | PASS | proofs/r4trail-4/golden-paint-walk.jpg | by eye, pairs before then after; wind and dogs move, so pixels differ |
| 11 | Equal to the photos | FAIL | proofs/r4trail-4/trail.jpg | near conifers still read as stylised cards; the rock face is blocky up close |
| 12 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- Cost was timed at the start views only, not at every play view.
- Portrait views: only the trail walk (last two pictures of golden-paint-walk.jpg).
- The trail camera always faces along the rails, so there is no view back to check.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader. The dog was put down at each spot by script, then the real follow camera settled. `?scale=0.5` for the play, walk and older-look checks.
- sky.jpg: creek and river were taken before the last bluff-only edits; `makeSky` did not change after them.
