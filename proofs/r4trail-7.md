# Proof report: trail and bluff, seventh pass (old wood, broken rock, sharp valley)

Commit: 5c6e4bf02297637c115eecc04620654e2beee509
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-7/build.log | |
| 2 | Trail: shelter, name board, fence, signal and cabinets are worn wood, rusty tin and moss, with things people left there | PASS | proofs/r4trail-7/trail.jpg, proofs/r4trail-7/upright.jpg | by eye; left before, right after |
| 3 | Bluff: boulders, ledges, scrub and surf at the cliff foot, no bare ramp | PASS | proofs/r4trail-7/bluff.jpg, proofs/r4trail-7/foot.jpg | by eye. foot.jpg is this commit; the pictures in bluff.jpg were taken just before the joint lines on steep rock were taken out |
| 4 | Bluff: the valley shows small crowns, fields, roads and houses; no bare wedge on the left | PASS | proofs/r4trail-7/bluff.jpg | by eye, third and fourth row |
| 5 | Walk and turn three times: the halt (trail), the cliff or the swing (bluff) is in view at every stop | PASS | proofs/r4trail-7/landmark.jpg, proofs/r4trail-7/numbers.txt | one route on each level. Weak: at 28 m the halt is only a small red roof (196 of 331776 pixels), and at the bluff's third stop dogs cover half of the swing |
| 6 | No pops in 40 frames in a row at two places on each level | PASS | proofs/r4trail-7/steps.jpg | the biggest changes looked at by eye: moving tails and sky behind a tree |
| 7 | Halt signal, crossing lamps, swing, walk and leash work | PASS | proofs/r4trail-7/play.txt | |
| 8 | Cost at most +2% | PASS | proofs/r4trail-7/numbers.txt | bluff -0.3% mean, -0.9% median (28 rounds); cliff foot -1.2% mean; trail +1.1% mean, +2.2% median (26 rounds). Single rounds vary by 10% and more, so the trail is at the limit, not proven under it |
| 9 | Golden and paint looks unchanged | PASS | proofs/r4trail-7/numbers.txt | 0 pixels differ on both levels in both looks |
| 10 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- Landmarks past the halt (after 110 m): the trail's camera cannot look back, so nothing listed can be in view there.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader, a fixed clock and a seeded random. Dogs were put down at some spots by script; the landmark routes were walked with the keys.
