# Proof report: trail, bluff, creek and swimming hole are cheaper to draw

Commit: 0d3b84f3618ac3865e3ec91ae4758c36543f3170
Date: 2026-12-28
Checked by: Claude (level speed agent), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/level-speed/build.log | |
| 2 | Software GPU cost per frame is 12 to 24% lower (medians) on the four levels than the code before (21c09f0) | PASS | proofs/level-speed/timing.txt | CPU time of the GPU process; first lines alternate frames in one browser, "old" = 21c09f0 |
| 3 | The four levels keep their picture | PASS | proofs/level-speed/trail.jpg, bluff.jpg, creek.jpg, swimhole.jpg | before, after, difference times 3; bluff stone mottling and the light net under water have the same look but not the same pattern |
| 4 | River, golden and paint pictures are unchanged | PASS | proofs/level-speed/pixel-difference.txt | mean difference 0.0 of 255 |
| 5 | No page errors or shader warnings | PASS | proofs/level-speed/page-errors.txt | empty brackets = none |
| 6 | The creek does not leak: 600 frames, steady textures, geometries and memory | PASS | proofs/level-speed/timing.txt | last lines |
| 7 | 60 fps on an iPhone 17 | NOT_RUN | | no phone here |

## Skipped
- Compared with the version before, not with the paintings: the goal was no visible change.
- 3840x2160 captures: the target of this round is the phone.

## Mocks and stand-ins
- Headless Chromium with software WebGL instead of a phone GPU, a frozen clock and a fixed seed; captures at 590x988 from an unminified build of the same code.
