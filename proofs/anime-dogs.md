# Proof report: lab, white doodle and red doodle in the anime summer style

Commit: 557787101701815bac8f72325468ac948f84793a
Date: 2026-12-27
Checked by: agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/anime-dogs/build.log | |
| 2 | Front, side, behind and face of the three dogs read as calm painted volumes: sunlit and blue-violet groups, tufts at the border, no brown contour | PASS | proofs/anime-dogs/close-ups.jpg | by eye |
| 3 | In play at 1280x720 and 590x988 | PASS | proofs/anime-dogs/in-play.jpg | |
| 4 | The lab's ears show from behind | PASS | proofs/anime-dogs/in-play.jpg | |
| 5 | The chest strap bends without a kink at a run | PASS | proofs/anime-dogs/gallop.jpg | four frames, lab only |
| 6 | Breed keys 1-0 swap | PASS | proofs/anime-dogs/checks.txt | |
| 7 | 3 main draw calls a dog near the camera | PASS | proofs/anime-dogs/counts.txt | |
| 8 | Golden and paint still show the dogs built in code | PASS | proofs/anime-dogs/golden.jpg | by eye |
| 9 | Frame rate on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- The other 8 breeds: golden, husky, collie, frenchie builds and the bernedoodle paint are drafts in tools/blender/dogs/ and are not in the game.
- Sit, lie, shake and wet fur were not looked at again after the restyle. No 4K capture.

## Mocks and stand-ins
- Headless Chromium with SwiftShader instead of a real GPU.
