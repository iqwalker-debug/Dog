# Proof report: new painted sky panorama

Commit: 53a7c283ba48d1af7a6b2f4b8373c8d982367286
Date: 2026-12-28
Checked by: the sky agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/sky-panorama/build.log | |
| 2 | The tower has crisp lobes in many sizes, white lit sides and blue (not gray) shade | PASS | proofs/sky-panorama/before-after.jpg | top row before, bottom row after: river, trail, bluff at 590x988; judged by eye against the 10 screenshots |
| 3 | The sky holds up in other directions and has no seam | PASS | proofs/sky-panorama/around.jpg | river, camera turned to azimuth 84, 174, -60 and up 62 degrees; the picture repeats every 180 degrees |
| 4 | River, trail, bluff, creek and swimming hole load | PASS | proofs/sky-panorama/levels.txt | |
| 5 | A row of small clouds recedes to the horizon as in the screenshots | FAIL | proofs/sky-panorama/before-after.jpg | they are painted, but trees and hills hide most of them |
| 6 | Rims are as fine and sharp as in the screenshots | FAIL | proofs/sky-panorama/before-after.jpg | lit lobes are broader and softer |
| 7 | Frame rate on a real phone | NOT_RUN | | same draw calls, two shader lines fewer, half the texture pixels (4096x2048 instead of 8192x2140) |

## Skipped
- 3840x2160 and a real phone: pictures are 590x988.
- Golden and paint looks: their branches were not changed; not captured again.

## Mocks and stand-ins
- Headless Chromium with software rendering (SwiftShader) instead of a real GPU.
