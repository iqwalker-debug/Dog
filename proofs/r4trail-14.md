# Proof report: lens blooms removed, one stone colour on the bluff, worn slabs in the creek

Commit: 4d6ee561ae4116d83417d82e8d68bad67c100a48
Date: 2026-12-30
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = 82ee44a (the project branch before this work).

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-14/build.log | |
| 2 | No blurred daisies on any level; `lensBlooms` and its four calls are deleted | PASS | proofs/r4trail-14/bluff.jpg, proofs/r4trail-14/phone-starts-old-above-new-below.jpg, proofs/r4trail-14/other-starts-old-left-new-right.jpg | bluff, creek, river, trail |
| 3 | Bluff start: small mixed flowers and grass in the lower corners, wide and phone, none in front of a dog | PASS | proofs/r4trail-14/bluff.jpg, proofs/r4trail-14/phone-starts-old-above-new-below.jpg | by eye; plants of the meadow. Companions move, so later one can walk behind a plant |
| 4 | Bluff rocks: one stone colour, light top, cool side, a few cracks, moss at the edge of a step | PASS | proofs/r4trail-14/bluff.jpg, proofs/r4trail-14/play-views.jpg | by eye |
| 5 | Creek stones: five broken outlines, each also turned half round, worn edges, at most one step and that off centre; moss and wet band kept | PASS | proofs/r4trail-14/creek.jpg, proofs/r4trail-14/play-views.jpg | by eye |
| 6 | Ferns on the cliff ledges show | FAIL | | with a real distance they are drawn, but stay unseen even four times as large, most likely inside the rock; not a small change, so left as it was |
| 7 | Cost at most +2 % on the median, bluff and creek | PASS | proofs/r4trail-14/numbers.txt | bluff +1.1 % (0.3 to 2.3), creek +1.3 % (-1.7 to 4.5); the upper ends are over 2 % and the machine was not quiet |
| 8 | At the limits the dog is seen no worse in any single view | FAIL | proofs/r4trail-14/numbers.txt | four of 280 creek views, all phone: 0.68 to 0.55, 0.58 to 0.47, 0.63 to 0.56, 0.48 to 0.41. Old here is an earlier measurement, at bfd2de5 |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-14/numbers.txt | highest: creek, 225.5 and 538k |
| 10 | Golden and paint looks unchanged on five levels, swimming hole unchanged in summer | PASS | proofs/r4trail-14/numbers.txt | 0 pixels differ; the summer river differs because its blooms are gone |
| 11 | No console errors on five levels; climb, treats, bowl, bench, swing, lamps, walk work | PASS | proofs/r4trail-14/numbers.txt | |
| 12 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Checked at 674f28b, not again at the final commit: the play views, claims 9 and 11, the creek at the limits, and the older looks of the other four levels. The final commit only takes two hibiscus from the bluff start and undoes the fern try.
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost and the old looks. Dogs were put down at the play spots by script; the start views are untouched.
