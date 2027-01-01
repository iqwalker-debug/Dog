# Proof report: trail and bluff, second pass beside the photos

Commit: 388788477e62a328b7793d3048f973b5ddfd4e07
Date: 2026-12-28
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-2/build.log | |
| 2 | Trail start: land with cliffs and surf on the left, sea on the right with one sun patch, haze at a bowed horizon, a lone cloud tower with streaks, the line bending away downhill, rounder ballast with blue flowers | PASS | proofs/r4trail-2/trail.jpg, proofs/r4trail-2/trail-wide.jpg | by eye; first of four places |
| 3 | Bluff: slabs with broken ledges and dark cracks; the left view shows woods, no neon hill | PASS | proofs/r4trail-2/bluff.jpg | four directions |
| 4 | Creek still looks right with the new coast picture | PASS | proofs/r4trail-2/creek.jpg | four directions |
| 5 | Walk, lamps, swing and the 5 m leash work on the steeper line; no page errors | PASS | proofs/r4trail-2/play.txt, proofs/r4trail-2/trail-walk.jpg | the walk pictures used the half-size bake of the coast |
| 6 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-2/numbers.txt | trail 199, bluff 135, creek 186 calls |
| 7 | At most 5% more software-GPU time than f04f410 | PASS | proofs/r4trail-2/numbers.txt | means: trail -9%, bluff -6%, creek 0% over six runs (its first three gave +5%); noisy |
| 8 | Coast picture under 1 MB | PASS | proofs/r4trail-2/numbers.txt | 912 KB, replaces the old one |
| 9 | Golden and paint looks unchanged | PASS | proofs/r4trail-2/golden-paint.jpg | by eye, pairs before then after |
| 10 | Equal to the photo | FAIL | proofs/r4trail-2/trail.jpg | the slope beside the line has fewer dark trees, the coast is flatter in light, the far hill at the bluff's left is still soft |
| 11 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photo is not in this repo by the owner's rule; it was compared outside it.
- A person who jumps along the trail stretches a leg for one stride (seen after the test's `__game.go`, third place in trail.jpg). The code that sends walkers back to the start of their loop may do the same; that was not tested or changed here.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; `?scale=0.5` for the walk, play and older-look checks.
