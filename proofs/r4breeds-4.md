# Proof report: merge of ea9a806, friendlier bernedoodle and husky

Commit: 4692dd7026d2df48b9b50d5b1ebd5950fe03c032
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-4/build.log | |
| 2 | Golden, lab and frenchie bake byte-identical after the merge | PASS | proofs/r4breeds-4/rebake.txt | |
| 3 | Doodle bakes byte-identical to its committed files after the merge | FAIL | proofs/r4breeds-4/rebake.txt | not from the merge: ea9a806 itself bakes the light doodles and the mesh the same as the merged file. Its harness and iris changes had not been baked into the doodles; they are now. The bernedoodle also has `shine` |
| 4 | Bernedoodle no longer frowns, husky is softer and still a husky | PASS | proofs/r4breeds-4/sheet.jpg | by eye |
| 5 | River, trail and bluff run without page errors | PASS | proofs/r4breeds-4/levels.txt | pictures in proofs/r4breeds-4/levels.jpg |
| 6 | Paws do not slide, sink or float: husky, bernedoodle | PASS | proofs/r4breeds-4/gait.txt | |
| 7 | Trail cost after the merge | NOT_RUN | | last timing is in proofs/r4breeds-3/cost.txt, before the merge |
| 8 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- A new bake of bernese and collie: their files are as committed, with the older iris shading

## Mocks and stand-ins
- Headless Chromium with software rendering
