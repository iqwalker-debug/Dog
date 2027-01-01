# Proof report: the rope hangs from a leaning oak by the beach

Commit: bba6ad7fd534d0657016a7f0afb3d61f3a980892
Date: 2027-01-01
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Base for comparison: 5894d21.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/pool-rope-tree-15/build.log | run as `vite build` with another output folder |
| 2 | No bare mast in the start view of the swimming hole at 1280, 1920 and 390 x 844 | PASS | proofs/pool-rope-tree-15/start-base-new.jpg | by eye; base left, new right |
| 3 | The rope hangs from a limb of a leaning tree with a leafy crown by the beach, over the water | PASS | proofs/pool-rope-tree-15/tree.jpg | by eye, four places |
| 4 | The rope swings when the dog swims into it | PASS | proofs/pool-rope-tree-15/rope.jpg | by eye; six pictures in order |
| 5 | Golden and paint looks of the swimming hole unchanged: 0 px | PASS | proofs/pool-rope-tree-15/old-looks.txt | start view |
| 6 | Cost at most +1 % | NOT_RUN | | comes with round 17 |
| 7 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- The other four levels: they use `flora.js` too, but nothing there calls the new function.

## Mocks and stand-ins
- Headless Chromium with software rendering. A script put the dog in place and pressed the keys.
