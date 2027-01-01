# Proof report: trail and bluff, tenth pass (headland, clear start, places to rest)

Commit: 2b1f897cbf9e9cb36863ac0755b02b3588717a4a
Date: 2026-12-29
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-10/build.log | |
| 2 | The cape is a natural headland joined to the hill: uneven outline, sloping turf, broken ledges; the lighthouse is lower and smaller | PASS | proofs/r4trail-10/trail.jpg | last row, by eye |
| 3 | From 28 to 75 m cape and lighthouse have the haze of the coast beside them, no pale ghost | PASS | proofs/r4trail-10/trail.jpg | rows 2 to 4, by eye |
| 4 | The lighthouse shows at the stops measured from 6 to 146 m | PASS | proofs/r4trail-10/numbers.txt | 267 to 1404 of 331776 pixels, smaller than before as asked; at the halt (s 96.5) the shelter hides it |
| 5 | All buddies show at the start of the bluff | PASS | proofs/r4trail-10/bluff.jpg | first row, by eye |
| 6 | Drifts mix tones, buds, other flowers and heights | PASS | proofs/r4trail-10/trail.jpg, proofs/r4trail-10/bluff.jpg | by eye |
| 7 | Bark on the bluff tree is long vertical plates, no scales | PASS | proofs/r4trail-10/bluff.jpg | fifth row; made by the river pass (bee2761) |
| 8 | The rock can be climbed and its treat taken, dogs drink at the bowl, the bench stops a dog | PASS | proofs/r4trail-10/numbers.txt, proofs/r4trail-10/play.jpg | |
| 9 | No pops in 40 frames in a row at two places on each level | PASS | proofs/r4trail-10/steps.jpg | the biggest changes are dogs, blooms at the lens and the turning camera |
| 10 | Halt signal, crossing lamps, swing, walk and leash work | PASS | proofs/r4trail-10/numbers.txt, proofs/r4trail-10/signal.jpg | |
| 11 | The lens is never inside a tree on the bluff | PASS | proofs/r4trail-10/turns.jpg, proofs/r4trail-10/phone.jpg | six spots, four headings each; by the swing on a phone the high crown still covers much of the sky |
| 12 | Trail cost at most +2% against cd38175 | PASS | proofs/r4trail-10/numbers.txt | -1.9% median, 80 rounds, 95% range -2.9 to 0.1% |
| 13 | Bluff cost at most +2% against cd38175 | PASS | proofs/r4trail-10/numbers.txt | -0.3% median, 80 rounds, 95% range -1.9 to 1.4% |
| 14 | Golden and paint looks unchanged | PASS | proofs/r4trail-10/numbers.txt | 0 pixels differ on both levels |
| 15 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- River, creek and swimming hole were not looked at again. `src/cinema.js` has one new uniform whose default changes nothing; the tones in `src/flora.js` reach every level that plants spots with a `hue`.
- The photos are not in this repo by the owner's rule.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, landmarks, frames in a row and the old looks. Dogs were put down at the picture spots by script.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
