# Proof report: husky and bernese in the drawn style

Commit: afe2edd9af47c7b3e24cc5e9cbe3a21ed6bb0506
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds/build.log | |
| 2 | Husky reads as a husky from six views | PASS | proofs/r4breeds/husky.jpg | river; a few dark dashes stay on the white behind the cheek |
| 3 | Bernese reads as a Bernese from six views | PASS | proofs/r4breeds/bernese.jpg | river; brow dots are a little too round, collar edge is frayed by locks |
| 4 | Both match the quality of the reference people and cats | NOT_RUN | | a matter for the owner's eye; the references are not copied here |
| 5 | Color maps under 200 KB | PASS | proofs/r4breeds/size.txt | |
| 6 | Paws do not slide, sink or float | PASS | proofs/r4breeds/gait.txt | |
| 7 | Trail costs at most 3 % more | PASS | proofs/r4breeds/cost.txt | -0.9 % over 34 swapped rounds; a shorter, noisier run before it said +8.2 % |
| 8 | Golden keeps its look | PASS | proofs/r4breeds/golden.jpg | by eye |
| 9 | Older looks still draw | PASS | proofs/r4breeds/looks.jpg | same calls and triangles on the golden trail |
| 10 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- Bernese on the trail: no trail dog uses it

## Mocks and stand-ins
- Headless Chromium with software rendering, 640x480 pictures; a fixed random seed for the cost
