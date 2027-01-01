# Proof report: trail and bluff, eighth pass (the shared painted meadow)

Commit: f3e257daf38d07b404fff4d8e8c28ad6f11e8762
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-8/build.log | |
| 2 | Trail and bluff use `turf()` of src/flora.js; no smooth green at the left edge of the trail's start view | PASS | proofs/r4trail-8/trail.jpg, proofs/r4trail-8/bluff.jpg | by eye; left 850c8fe, right this pass. The seventh pass is in the right column too, since 850c8fe did not have it |
| 3 | The merge keeps the seated person and the halt; the person shows from the track | PASS | proofs/r4trail-8/trail.jpg | last row; from some steps a post covers part of the person |
| 4 | Tall phone view (590x988) holds | PASS | proofs/r4trail-8/phone.jpg | 4111dd3, before the bank lost a third of its extra plants |
| 5 | No pops in 40 frames in a row at two places on each level | PASS | proofs/r4trail-8/steps.jpg | 4111dd3; the biggest changes looked at by eye: moving dogs, screen edges |
| 6 | A landmark is in view at every stop of one route on each level | PASS | proofs/r4trail-8/numbers.txt | weak on the trail: the halt is 130 to 203 of 331776 pixels up to 50 m |
| 7 | Halt signal, crossing lamps, swing, walk and leash work | PASS | proofs/r4trail-8/numbers.txt | |
| 8 | Bluff cost at most +2% against 850c8fe | PASS | proofs/r4trail-8/numbers.txt | -0.2% mean, -1.8% median, 20 rounds. The first version cost 7 to 9% and was cut down |
| 9 | Trail cost at most +2% against 850c8fe | NOT_RUN | proofs/r4trail-8/numbers.txt | measured but not settled: -1.3% mean, +2.5% median, 26 rounds, with noise over 10% a round |
| 10 | Golden and paint looks unchanged | PASS | proofs/r4trail-8/numbers.txt | 0 pixels differ, at 4111dd3; the later commit only changes a number in the summer code |
| 11 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, landmarks, frames in a row and the old looks. Dogs were put down at the picture spots by script.
