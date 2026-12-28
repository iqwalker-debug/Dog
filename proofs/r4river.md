# Proof report: the river as a coral reef

Commit: 162bca2c23cb84945b60f8fec090b60e03b41cc1
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river/build.log | |
| 2 | Start view and boat, before and after: reef hues, foam, glitter, headlands, bridge, sharper skyline, dry boat floor | PASS | proofs/r4river/before-after.jpg | pairs: start, then boat; judged by eye |
| 3 | No gap or card edge in four directions, upright and wide | PASS | proofs/r4river/views.jpg, proofs/r4river/wide.jpg | still pictures at a few places, not a full walk |
| 4 | Costs less than before: median 1334 against 1450 CPU ms a frame | PASS | proofs/r4river/cost.txt | software GPU, 6 runs each on a busy machine; single runs spread by 15 percent |
| 5 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river/stat.txt | 108 calls, 313k triangles (before: 105 and 205k) |
| 6 | Golden and paint looks of the river did not change | PASS | proofs/r4river/unchanged.txt | pixel-identical |
| 7 | Creek, swim hole and bluff did not change | PASS | proofs/r4river/unchanged.txt | creek identical; bluff differs less than it does from itself |
| 8 | Boat gives under a dog, dock holds, dog swims and walks, ball flies, a treat is collected, no page errors | PASS | proofs/r4river/play.txt | |
| 9 | A true match of the reference photo | FAIL | proofs/r4river/before-after.jpg | close in color and depth; foam is less lacy, near stone and its shadows are plainer, and the camera is lower |
| 10 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- Trail level: it has no planar water and none of its files changed.
- Plants bending under a dog on this build: the code was not touched, and it was not measured again.
- 3840x2160 capture: too slow in software on the shared machine.
- The reference photo is not in the repo, so the side-by-side with it is not saved here.

## Mocks and stand-ins
- Headless Chromium with software rendering. Pictures at `scale=1`; claims 6 and 7 used a fixed clock and fixed random numbers.
