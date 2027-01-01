# Proof report: trail and bluff, third pass

Commit: a3a1b9bcc829279c01fe80d7a1d412835b501260
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-3/build.log | |
| 2 | Trail: side-lit coast with cracked cliffs, one glitter patch, conifers on a raised left bank, rust and sky on the rails, lit stones, no plain ground by the camera | PASS | proofs/r4trail-3/trail.jpg, proofs/r4trail-3/trail-wide.jpg | by eye |
| 3 | Bluff: near edge of the coast picture hidden, tall meadow with flowers and shade, trees over the far hill, thin broken cracks | PASS | proofs/r4trail-3/bluff.jpg | by eye, four directions |
| 4 | Creek still looks right with the new coast picture | PASS | proofs/r4trail-3/creek.jpg | |
| 5 | The walkers' own loop reset stretched a leg before; now it does not | PASS | proofs/r4trail-3/leg.txt | 450 resets each: 40 of 150 groups stretched, now 0 |
| 6 | Walk, lamps, swing and 5 m leash work; no page errors | PASS | proofs/r4trail-3/play.txt, proofs/r4trail-3/trail-walk.jpg | |
| 7 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-3/numbers.txt | trail 184, bluff 152, creek 192 calls |
| 8 | Bluff costs no more than before | PASS | proofs/r4trail-3/numbers.txt | medians 909 and 912 ms, inside the noise; 12 more draw calls |
| 9 | Trail costs no more than before | FAIL | proofs/r4trail-3/numbers.txt | 7 to 10% more software-GPU time, with fewer calls and triangles; no single new shader explains it |
| 10 | Coast picture under 1 MB | PASS | proofs/r4trail-3/numbers.txt | 985 KB, replaces the old one |
| 11 | Golden and paint looks unchanged | PASS | proofs/r4trail-3/golden-paint.jpg | by eye, pairs before then after |
| 12 | Equal to the photo | FAIL | proofs/r4trail-3/trail.jpg | the coast stays smaller and farther than in the photo, and conifers near the camera are dark and plain |
| 13 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; they were compared outside it.
- Creek was not timed again: only its coast picture and the sea shader changed.
- At the bluff start, looking right from inside the big slab shows a thin blade of rock (second picture of bluff.jpg). It was there before this pass.

## Mocks and stand-ins
- Headless Chromium with SwiftShader on a shared machine; `?scale=0.5` for the walk, play, leg and older-look checks. The leg test moves the walkers ahead so that the game's own loop resets them.
