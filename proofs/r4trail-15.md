# Proof report: joined flower drifts and a shaded band on the bluff, one-stone cliff, paler creek stones

Commit: 8d434d3a1317adbe4e07493777ece82154907c9f
Date: 2026-12-31
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

Old = a52a6b7 (the project branch before this work), unless said otherwise.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-15/build.log | |
| 2 | Bluff start: flowers join into drifts that run over the slab, low plants between, one large bare place; the phone path is grown over | PASS | proofs/r4trail-15/bluff-old-above-new-below.jpg, proofs/r4trail-15/phone-starts-old-above-new-below.jpg | by eye; a few small tufts still stand alone on the near step |
| 3 | Bluff cliff: one stone colour, no patches | PASS | proofs/r4trail-15/bluff-old-above-new-below.jpg | by eye |
| 4 | Bluff meadow: a shaded band with long grass, larger flowers in the sun, big blooms near the lens | PASS | proofs/r4trail-15/meadow-old-left-new-right.jpg | by eye |
| 5 | The meadow no longer reads as an even carpet from any side | FAIL | proofs/r4trail-15/meadow-old-left-new-right.jpg | the first row (east, looking back) is only a little better |
| 6 | Creek stones 15 to 20 % paler | FAIL | proofs/r4trail-15/numbers.txt | tops +12 to +13 %, sides +16 and +27 %; tops are near white already. Less brown everywhere; wet band and contact shadow kept |
| 7 | The four creek phone views at the limits show at least as much dog as at bfd2de5 | PASS | proofs/r4trail-15/numbers.txt | .59, .66, .78, .51 against .58, .63, .68, .48 |
| 8 | No other creek view at the limits shows less dog than at bfd2de5 | FAIL | proofs/r4trail-15/numbers.txt | nine of 280 are lower by .04 to .11; none of them is under .64. The means rose |
| 9 | No flower head lies as a flat blob against the lens where the review found one | PASS | proofs/r4trail-15/lens-bloom-old-left-new-right.jpg | plants fold away by their head too, on every level |
| 10 | The gray smear at the left of the creek's phone view is gone | FAIL | | it is the smooth shore at the waterline, not a plant; the beds were outside this work |
| 11 | Ledge ferns: the code is deleted | PASS | proofs/r4trail-15/build.log | nothing unseen is drawn |
| 12 | Cost at most +1 % on the median | PASS | proofs/r4trail-15/numbers.txt | bluff +0.3 % (-0.4 to 0.6), creek -0.2 % (-1.1 to 0.8), 40 pairs each |
| 13 | Under 250 draw calls and 700k triangles | PASS | proofs/r4trail-15/numbers.txt | highest: creek, 225.5 and 537k |
| 14 | Golden and paint looks unchanged on five levels, river and swimming hole unchanged in summer | PASS | proofs/r4trail-15/numbers.txt | 0 pixels differ at the start |
| 15 | No console errors on five levels; climb, treats, bowl, bench, swing, lamps, walk work | PASS | proofs/r4trail-15/numbers.txt | |
| 16 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Claims 12, 13, 15 and most of 14 were checked at cf2a584. After it only the creek stones changed (shoulder of four shapes, colour); the creek's older looks were compared again. The creek limits were run before the last colour change.
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost, limits and the old looks. Dogs were put down at the play, meadow and limit spots by script; the start views are untouched.
