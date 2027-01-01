# Proof report: Blender plants for the summer look (Golden River)

Commit: 28c88d92a553c7429f1a88493f08bf696322c46f
Date: 2026-12-27
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/summer-plants/build.log | |
| 2 | The start view draws fewer triangles and calls than before | PASS | proofs/summer-plants/stat_after.txt | 1,536,709 to 1,038,778 triangles, 537 to 463 calls; before: stat_before.txt beside it |
| 3 | Trees, blooms and meadow changed in the start view | PASS | proofs/summer-plants/before-after.jpg | before on top |
| 4 | Plants draw correctly at 5 play positions | PASS | proofs/summer-plants/five-positions.jpg | |
| 5 | The golden and paint looks load without page errors | PASS | proofs/summer-plants/golden-and-paint.jpg | looked at, not compared pixel by pixel |
| 6 | The game starts when every plant file is blocked | PASS | proofs/summer-plants/blocked.txt | |
| 7 | Whole frame within 250 calls and 700,000 triangles | FAIL | proofs/summer-plants/stat_after.txt | plants are about 60,000 of the 1,038,778 triangles; the rest is dogs, stones and ground |
| 8 | Frame rate on a real GPU | NOT_RUN | | no GPU in the cloud container |

## Skipped
- A 3840x2160 capture: software rendering is too slow beside four other workers.
- Levels other than river: only river uses these plants.

## Mocks and stand-ins
- Headless Chromium with SwiftShader at 1280x720 (counts at 640x360) instead of a real GPU.
