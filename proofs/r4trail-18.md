# Proof report: real blades on the bluff slab and the trail, rich cliff, three places kept open

Commit: 2542f13dc11475440cc75365fe08cf0298e0ca33
Date: 2026-12-31
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = adf48ce (the project branch before this work). Changed: `src/levels/bluff.js`, `src/levels/trail.js`, `src/levels/sward.js` (new), two options in `src/flora.js`.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-18/build.log | |
| 2 | Slab: blades of mixed height, clover, small flowers, dirt path with broken edge, half-buried stones, bare warm stone in patches | PASS | proofs/r4trail-18/start-old-above-new-below.jpg | by eye |
| 3 | The straight card end at the lower right is gone | PASS | proofs/r4trail-18/start-old-above-new-below.jpg | by eye |
| 4 | Slab nowhere reads as painted ground | FAIL | proofs/r4trail-18/paws-1920-1280-390.jpg | blades are sparse in the shade before the doodle; there the printed grass still shows |
| 5 | Big whole blooms near the lens at the sides, none over a dog at the start | PASS | proofs/r4trail-18/start-old-above-new-below.jpg | by eye; at the lower left |
| 6 | Near blooms as many and as varied as in the swing photo | FAIL | proofs/r4trail-18/start-old-above-new-below.jpg | mostly pink at the left, and none at the right |
| 7 | Cliff: colour and surface detail back, top bed without near-vertical joints, rounder broken corners | PASS | proofs/r4trail-18/cliff-old-left-new-right.jpg | by eye |
| 8 | Bush cast shadows on the cliff show clearly | FAIL | proofs/r4trail-18/cliff-old-left-new-right.jpg | stronger than before, still short; read only from near |
| 9 | Clearings no longer look printed | PASS | proofs/r4trail-18/meadow-old-left-new-right.jpg | by eye; short flat green stays between the tufts in the western shade |
| 10 | Paw shade sits under the paws, dark and neutral; warm rim on blade tips | PASS | proofs/r4trail-18/paws-1920-1280-390.jpg | by eye; the rim is soft |
| 11 | Trail walked every 20 m; weakest places (20 m, 60 and 80 m, 160 m) and the bare pebbles between the rails improved | PASS | proofs/r4trail-18/trail-walk-old-left-new-right.jpg | by eye |
| 12 | Three open places: no stones, dry, walkable within 5 m | PASS | proofs/r4trail-18/open-places-new.jpg, proofs/r4trail-18/numbers.txt | steepest climb in a 1 m cell .41 m, at (-22, 11) |
| 13 | Cost at most +1 % on the median | PASS | proofs/r4trail-18/numbers.txt | bluff -3.7 % (-6.1 to -1.8), trail -2.1 % (-3.5 to -1.2), 20 pairs each |
| 14 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-18/numbers.txt | |
| 15 | Bluff camera clear at the limits, wide and phone | PASS | proofs/r4trail-18/numbers.txt | 0 of 168 views bad; ten phone views lost more than .05, the lowest of them still shows .80 |
| 16 | Trail camera at the limits | NOT_RUN | | the walk pictures are the only check |
| 17 | Golden and paint looks unchanged on five levels; creek, river and swimming hole unchanged in summer | PASS | proofs/r4trail-18/numbers.txt | creek summer differed by 2613 pixels in one pair, then 0 in three more |
| 18 | No console errors on five levels; climb, treat, bowl, bench, swing, lamps, walk work | PASS | proofs/r4trail-18/numbers.txt | |
| 19 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and pixel checks. The dog was put down at the meadow and trail spots by script; the start views are untouched.
- Other jobs ran on the machine during the cost runs; old and new were measured in turn.
