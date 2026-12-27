# Proof report: summer dogs from Blender (lab, white doodle, red doodle)

Commit: 2ed1c632e30bf46063da20d220bb6bc61e7af396
Date: 2026-12-27
Checked by: agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/blender-dogs/build.log | |
| 2 | Each dog is 3 draw calls and 18-24k triangles near the camera, 1 call and about 4k in the shadow | PASS | proofs/blender-dogs/counts.txt | was 50-57 calls and 143-179k |
| 3 | Start view reads as intended from behind at 3840x2160 | PASS | proofs/blender-dogs/start-4k-crop.jpg | software rendering |
| 4 | Stand, sit, lie, sniff, walk, run and swim hold together on the lab | PASS | proofs/blender-dogs/poses.jpg | |
| 5 | Paws meet flat and bumpy ground in the gait test | PASS | proofs/blender-dogs/gait.jpg | front strap kinks a little at full stride |
| 6 | Breed keys 1-9 and 0 swap, `?showroom` loads, blocked files fall back to the built dog, slow files do not stop the game | PASS | proofs/blender-dogs/checks.txt | |
| 7 | Golden look unchanged | PASS | proofs/blender-dogs/golden-paint.jpg | left before, middle after, by eye; dog draw calls identical |
| 8 | Paint look unchanged | NOT_RUN | proofs/blender-dogs/golden-paint.jpg | right: it loads and keeps the built dogs, but no before picture was taken |
| 9 | Frame rate on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- The shake pose was not caught in a still; sit, lie and swim were not looked at on the doodles; wet fur was not compared side by side.
- Close views (proofs/blender-dogs/views.jpg) and claims 6 and 7 were taken before a last change to the lab's sheen and rim color.
- No comparison with a painting in `reference/`: the summer look has its own target, which is someone else's work and is not stored here.

## Mocks and stand-ins
- Headless Chromium with SwiftShader instead of a real GPU.
