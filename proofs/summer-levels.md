# Proof report: anime summer look for swimming hole, trail, creek and bluff

Commit: 40833162c00fe477e7cec8638c5cf944baf85554
Date: 2026-12-27
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/summer-levels/build.log | |
| 2 | Each start view shows the cloud, flowers in front and a clear way, wide and on an upright phone | PASS | proofs/summer-levels/start-views.jpg | 1280x720 and 590x988; flowers are only at the edges on the phone |
| 3 | The four levels changed | PASS | proofs/summer-levels/before-after.jpg | before on top |
| 4 | Swimming-hole bank, bluff right side and trail third person draw correctly | PASS | proofs/summer-levels/other-positions.jpg | the creek picture there shows a crown over the camera; trees were then moved 4 m back and that spot was not taken again |
| 5 | Golden and paint looks kept | PASS | proofs/summer-levels/golden-and-paint.jpg | rows: golden before, after, paint before, after; compared by eye |
| 6 | Draw calls and triangles no higher than before | PASS | proofs/summer-levels/stat.txt | swimming hole calls are level (385) |
| 7 | 250 draw calls and 700,000 triangles | FAIL | proofs/summer-levels/stat.txt | only the swimming hole is under 700,000; the dogs alone are 270 to 383 calls |
| 8 | Frame rate on a real GPU | NOT_RUN | | no GPU in the cloud container |

## Skipped
- A 3840x2160 capture: software rendering is too slow beside the other workers.
- A full play-through (treats, fetch, breed swap): the code for them was not changed.

## Mocks and stand-ins
- Headless Chromium with SwiftShader instead of a real GPU; counts at 640x360.
