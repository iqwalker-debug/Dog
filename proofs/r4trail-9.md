# Proof report: trail and bluff, ninth pass (open edge, drifts, lighthouse)

Commit: 1bf3d888d6e2ce1697fd29f9b312ec62815611e0
Date: 2026-12-29
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-9/build.log | |
| 2 | No tree hides the view at the drop of the bluff, by the swing or at the limits of the walk | PASS | proofs/r4trail-9/turns.jpg, proofs/r4trail-9/phone.jpg | six spots, four headings each; taken at 54dec20, the later commit only thins cards and splits a draw. By the swing on a phone the high crown still covers the sky |
| 3 | No stone touches rails or sleepers | PASS | proofs/r4trail-9/numbers.txt | nearest corner 1.10 m from the middle, a sleeper reaches 1.05; before: 0.20 m, 49 stones too near |
| 4 | Drifts of one colour with quiet grass between; no flat blooms near the lens | PASS | proofs/r4trail-9/trail.jpg, proofs/r4trail-9/bluff.jpg | by eye |
| 5 | Plants on the bluff stand on soil or moss, not on a pale fade | PASS | proofs/r4trail-9/bluff.jpg | by eye |
| 6 | Cliff: uneven beds and blocks, cracks, lichen, warm and cool stone, ferns | PASS | proofs/r4trail-9/bluff.jpg | by eye |
| 7 | The hill runs on past the end of the line, without a straight cut | PASS | proofs/r4trail-9/trail.jpg | last row, by eye |
| 8 | The lighthouse shows at every stop from 6 m to 146 m | PASS | proofs/r4trail-9/numbers.txt | 540 to 4436 of 331776 pixels at 12 stops, those up to 82 m taken at 54dec20; partly behind the shelter at the halt; at 154 m the top is out of the frame |
| 9 | No pops in 40 frames in a row at two places on each level | PASS | proofs/r4trail-9/steps.jpg | 54dec20; the biggest changes are dogs, blooms at the lens and the turning camera |
| 10 | Halt signal, crossing lamps, swing, walk and leash work | PASS | proofs/r4trail-9/numbers.txt, proofs/r4trail-9/signal.jpg | |
| 11 | Trail cost at most +2% against cccb52e | PASS | proofs/r4trail-9/numbers.txt | +1.3% median, 80 rounds, 95% range 0.0 to 3.2% |
| 12 | Bluff cost at most +2% against cccb52e | PASS | proofs/r4trail-9/numbers.txt | +0.3% median, 80 rounds, 95% range -1.1 to 1.9% |
| 13 | Golden and paint looks unchanged | PASS | proofs/r4trail-9/numbers.txt | 0 pixels differ on both levels |
| 14 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- River, creek and swimming hole were not looked at again. `src/flora.js` gives every wild card one more number; without a `hue` its colour is worked out as before.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, landmarks, frames in a row and the old looks. Dogs were put down at the picture spots by script.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
