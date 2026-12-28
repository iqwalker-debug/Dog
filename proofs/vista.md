# Proof report: the painted valley behind the trail and the bluff

Commit: d3e0c1467339b41691760175d443e3b06575f3d0
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/vista/build.log | |
| 2 | Both start views open to the valley on an upright phone | PASS | proofs/vista/start.jpg | each pair: before, after |
| 3 | Bluff: no card edge or gap from 5 spots, 4 directions each | PASS | proofs/vista/bluff-all-ways.jpg | columns = spots |
| 4 | Trail: the valley holds along the walk | PASS | proofs/vista/trail-walk.jpg | positions z -38, -79 and -126 of -150, drawn at half size |
| 5 | Fewer draw calls and triangles than before | PASS | proofs/vista/numbers.txt | |
| 6 | Golden and paint looks unchanged on both levels | PASS | proofs/vista/golden-paint.jpg | each pair: before, after; judged by eye |
| 7 | Frame rate on the iPhone is not lower | NOT_RUN | | no phone here |

## Skipped
- The trail's third-person camera; real phone and GPU timing.
- Claims 2, 3 and 6 were checked on the commit before; the only change since is how far down the trail its flowers grow.
- Re-tracing after the last change: the final shade curve was applied to the traced picture, and the same curve is now the last step of tools/blender/vista.py.
- Ian's reference photos are not in the repo; the side-by-side with them stays outside it.

## Mocks and stand-ins
- Headless Chromium with software rendering.
