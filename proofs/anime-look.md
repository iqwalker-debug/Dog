# Proof report: anime summer look, trees, greens, sky, water, grade

Commit: 25ba46ce773c11796c3e623602cc770a8e3bd65e
Date: 2026-12-27
Checked by: Claude Code, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/anime-look/build.log | |
| 2 | River and trail changed: olive to lime greens, blue shade, pale distance, torn clouds, sandy path | PASS | proofs/anime-look/before-after.jpg | before on the left (before the Blender plants too) |
| 3 | Upright phone size, 590x988: the mirrored sun is a group of glints, not a disc | PASS | proofs/anime-look/phone.jpg | |
| 4 | River draws no more than the merged Blender plants | PASS | proofs/anime-look/stat_after_river.txt | 461 calls, 1,038,234 triangles; before 462, 1,038,876 (stat_before_river.txt) |
| 5 | Trail draws no more than the merged Blender plants | PASS | proofs/anime-look/stat_after_trail.txt | 526 calls, 1,069,224 triangles; before 526, 1,071,344 (stat_before_trail.txt) |
| 6 | The golden look is unchanged | PASS | proofs/anime-look/golden.jpg | before left, after right; judged by eye, leaves are placed at random on each load |
| 7 | The paint look loads without page errors | PASS | proofs/anime-look/paint.jpg | not compared with an older capture |
| 8 | Frame rate on a real GPU | NOT_RUN | | no GPU in the cloud container |

## Skipped
- A 3840x2160 capture: software rendering is too slow beside the other workers.
- The camera in motion: tree cards turn with the camera, only stills were looked at.

## Mocks and stand-ins
- Headless Chromium with SwiftShader (counts at 640x360) instead of a real GPU.
