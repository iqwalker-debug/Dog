# Proof report: shared grass and the bluff (one slope, few crags, gravel to the lens)

Commit: 0959d0f9373698b564ed673b124c5ca2c540f573
Date: 2026-12-30
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-11/build.log | |
| 2 | Grass reads more as one slope of long blades with dark gaps and broad colour bands, in every level | PASS | proofs/r4trail-11/grass.jpg, proofs/r4trail-11/bluff.jpg | left 5ecf610, right new; by eye. Clear on the bluff and the creek, small on trail, river and pool. Single tufts can still be told apart on the bluff |
| 3 | Bluff rock stands in fewer groups, darker and sharper, with cracks, chips and lichen, and meadow between | PASS | proofs/r4trail-11/bluff.jpg | by eye |
| 4 | The start of the bluff keeps its sandy playground | PASS | proofs/r4trail-11/bluff.jpg | fourth row |
| 5 | On a phone the space below the dog holds gravel, cracks and grass, no blurred bare rock | PASS | proofs/r4trail-11/phone.jpg | top 5ecf610, bottom new; by eye. Rocks right at the lens show large plain faces |
| 6 | Cost at most +2% against 5ecf610: bluff, trail, river, swimming hole | PASS | proofs/r4trail-11/numbers.txt | medians -0.3, +0.3, +0.9 and -1.1%; the 95% ranges of trail and river reach slightly past +2% |
| 7 | Cost at most +2% against 5ecf610: creek | PASS | proofs/r4trail-11/numbers.txt | exactly at the limit: median +2.0%, paired +2.2%, 95% range 0.6 to 2.9% |
| 8 | Golden and paint looks unchanged | PASS | proofs/r4trail-11/numbers.txt | 0 pixels differ on all five levels |
| 9 | At the limits of bluff, creek, river and pool the dog is seen as well as before, both screen shapes | PASS | proofs/r4trail-11/numbers.txt | never fewer good views than before; on the creek 41 of 140 wide views are still poor (43 before) |
| 10 | No console errors or warnings on five levels | PASS | proofs/r4trail-11/numbers.txt | |
| 11 | Rock climb, treats, bowl, bench, swing, crossing lamps and walk still work | PASS | proofs/r4trail-11/numbers.txt | |
| 12 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The trail has no free walk, so it has no limit test.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost and the old looks. Dogs were put down at the picture spots by script.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
