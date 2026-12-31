# Proof report: painted light on the bluff cliff, one grass mass on the slab, islands of big flowers, a pebble shore on the creek

Commit: 38d9145bc79e3465cdfa9aaa5c72a0f31ee8b25f
Date: 2026-12-31
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = 4a08f26 (the project branch before this work), unless said otherwise.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-16/build.log | |
| 2 | Cliff: warm lit faces, blue-violet sides and shade under the ledges, the shadow of the trees on top, no small blotches | PASS | proofs/r4trail-16/cliff-old-left-new-right.jpg, proofs/r4trail-16/bluff-old-above-new-below.jpg | by eye |
| 3 | Cliff: the water stains and broken corners read at the start view | FAIL | proofs/r4trail-16/bluff-old-above-new-below.jpg | both are in the code, but the stains look like more side shade and few corners can be told from joints |
| 4 | Slab at the start: one soft grass mass with a lit and a shade side, no black holes, edge melts into the rock | PASS | proofs/r4trail-16/bluff-old-above-new-below.jpg, proofs/r4trail-16/phone-starts-old-left-new-right.jpg | by eye; it is painted ground, with few standing blades |
| 5 | Meadow looking back: larger flowers in islands, quiet grass between, a shaded band with long blades | PASS | proofs/r4trail-16/meadow-old-left-new-right.jpg | by eye |
| 6 | The meadow has the flower density and near-to-far size steps of the swing photo | FAIL | proofs/r4trail-16/meadow-old-left-new-right.jpg | from the west it is still a wide violet field and its shaded band is weak; from the east short grass shows between the flowers |
| 7 | Creek shore: pebbles on sand, dark wet edge, grass over the lip | PASS | proofs/r4trail-16/shore-north-old-left-new-right.jpg, proofs/r4trail-16/shore-phone-old-left-new-right.jpg | by eye; the foam is faint and broken |
| 8 | No seed heads across the border collie in the start view | PASS | proofs/r4trail-16/bluff-old-above-new-below.jpg | none grow between the start camera and the dogs; elsewhere the stems are as thin as before |
| 9 | No new view at the limits that hides a dog | PASS | proofs/r4trail-16/numbers.txt | two of 448 views lost more than .05 (.92 to .86, .99 to .91) |
| 10 | Cost at most +1 % on the median | PASS | proofs/r4trail-16/numbers.txt | bluff +0.2 % (-1.1 to 1.0), 40 pairs; creek +0.2 % (-1.2 to 0.9), 35 pairs |
| 11 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-16/numbers.txt | highest: creek, 225.5 and 537k |
| 12 | Golden and paint looks unchanged on five levels, river unchanged in summer | PASS | proofs/r4trail-16/numbers.txt | 0 pixels differ at the start |
| 13 | Swimming hole unchanged in summer | PASS | proofs/r4trail-16/numbers.txt | 34 pixels differed in two runs of three, 0 in one; none of its code changed |
| 14 | No console errors on five levels; climb, treats, bowl, bench, swing, lamps, walk work | PASS | proofs/r4trail-16/numbers.txt | |
| 15 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Claims 9 to 14 were checked at 7169446. After it only the foam line in the creek's shader changed; creek cost (-0.3 %, 20 pairs), its older looks (0 pixels) and the two shore views were checked again at the commit above.
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and the old looks. Dogs were put down at the meadow, shore and limit spots by script; the start views are untouched.
