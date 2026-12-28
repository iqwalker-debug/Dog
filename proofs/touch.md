# Proof report: scenery reacts to the dogs (summer look)

Commit: 1c13fe64497b853e98d0c9b7c8d466e3e349c8a5
Date: 2026-12-27
Checked by: the "touch" agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/touch/build.log | |
| 2 | Meadow plants lean away from a dog, stay down behind a running dog and stand up again | PASS | proofs/touch/meadow.jpg | left before, right after; rows: standing, running, a moment later, dog gone |
| 3 | Boat rocks when idle, more when a dog passes or lands in it | PASS | proofs/touch/numbers.txt | pictures in boat-steps.jpg |
| 4 | Boat still meets its mirror image at the waterline | PASS | proofs/touch/boat.jpg | left before, right after |
| 5 | No added draw calls or triangles | PASS | proofs/touch/numbers.txt | |
| 6 | Other levels load with no page errors | PASS | proofs/touch/numbers.txt | loads only; the bend was not pictured there. Trail and swimhole were reloaded after their one-line hook |
| 7 | Golden and paint river unchanged | PASS | proofs/touch/numbers.txt | within run-to-run variation; levels.jpg rows 3-4 |
| 8 | Butterflies rise from a running dog | NOT_RUN | | shader runs without errors, the motion was not captured |
| 9 | Frame rate on the iPhone 17 or any real GPU | NOT_RUN | | software rendering only |

## Skipped
- Dock dip: the code runs, its movement was not measured.
- 3840x2160 captures: pictures are 560x400 and 480x300.
- Comparison with a reference painting: the change is motion; it was compared with the build before it.
- Shadows of sunflowers and hibiscus do not bend with the plant.

## Mocks and stand-ins
- Headless Chromium with software rendering (SwiftShader) instead of a real GPU; dogs were placed and driven by script.
