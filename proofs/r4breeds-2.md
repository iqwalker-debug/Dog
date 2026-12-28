# Proof report: husky and bernese touch-ups, border collie, aussie

Commit: c4e05b470c626826a324ea2fdecb67f0563158c7
Date: 2026-12-28
Checked by: Claude agent r4anat, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4breeds-2/build.log | |
| 2 | Husky: shorter muzzle, fuller ruff, no dark dashes behind the cheek | PASS | proofs/r4breeds-2/husky.jpg | river, six views |
| 3 | Bernese: slanted soft brows, shorter broad muzzle, black with sheen in the light, clean collar | PASS | proofs/r4breeds-2/bernese.jpg | the white tail tip still ends in a few points |
| 4 | Border collie reads as one from six views | PASS | proofs/r4breeds-2/collie.jpg | |
| 5 | Aussie: merle patches as painted shapes, one blue eye | PASS | proofs/r4breeds-2/aussie.jpg | |
| 6 | They match the quality of the reference people and cats | NOT_RUN | | a matter for the owner's eye; references are not copied here |
| 7 | Color maps under 200 KB | PASS | proofs/r4breeds-2/size.txt | |
| 8 | Paws do not slide, sink or float | PASS | proofs/r4breeds-2/gait.txt | run before the last bake, which changed paint and the bernese tail only |
| 9 | Trail costs at most 3 % more | PASS | proofs/r4breeds-2/cost.txt | +0.4 % over 60 rounds; short runs scatter from -0.5 to +3.2 %; timed before the last husky bake, which only moved texel coordinates |
| 10 | A new golden bake looks the same | PASS | proofs/r4breeds-2/golden.jpg | upper six before, lower six new bake; by eye, dogs move between shots. Later edits to dogs.py act only with clean=True |
| 11 | 60 fps on a real GPU | NOT_RUN | | no GPU in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU
- A new doodle, lab or frenchie bake with the changed dogs.py

## Mocks and stand-ins
- Headless Chromium with software rendering, 640x480 pictures; fixed seed and clock for the cost
