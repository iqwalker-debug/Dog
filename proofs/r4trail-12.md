# Proof report: meadows as one picture (quiet slopes, flower bands, tiny far, cloud shade)

Commit: 2c10486b28d8ea87202ea58002436dfb4aad7e1a
Date: 2026-12-30
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-12/build.log | |
| 2 | Bluff play views have large quiet slopes, flowers in few bands, a shaded and a lit side | PASS | proofs/r4trail-12/bluff.jpg | left af5ad96, right new; by eye. The shade drifts, so another moment lights other places; the start can lie wholly in shade |
| 3 | The creek and the trail are composed the same way | PASS | proofs/r4trail-12/creek-trail.jpg | by eye. Clear on the creek; the trail keeps flowers nearly everywhere, in larger bands |
| 4 | Flowers fall in size with distance | PASS | proofs/r4trail-12/bluff.jpg, proofs/r4trail-12/creek-trail.jpg | half size at 36 m, set in the shader |
| 5 | Single tufts no longer show on the bluff | FAIL | proofs/r4trail-12/large.jpg | tufts now join into rows; on wide quiet slopes the rows read as combed furrows |
| 6 | Rocks near the lens have detail in their faces | PASS | proofs/r4trail-12/large.jpg | bottom row; by eye. Large flat faces remain in shape |
| 7 | Views hold at 1920x1080 and 390x844 | PASS | proofs/r4trail-12/large.jpg, proofs/r4trail-12/phone.jpg | phone: top af5ad96, bottom new; by eye |
| 8 | River and swimming hole keep their composition | PASS | proofs/r4trail-12/river-pool.jpg | they share the shader: far flowers smaller, near ones a little lower |
| 9 | Cost at most +2% against af5ad96 on all five levels | PASS | proofs/r4trail-12/numbers.txt | medians -0.3 to -2.0%; the 95% range of the swimming hole reaches +2.2% |
| 10 | Golden and paint looks unchanged | PASS | proofs/r4trail-12/numbers.txt | 0 pixels differ on all five levels |
| 11 | At the limits the dog is seen as well as before or better, both screen shapes | PASS | proofs/r4trail-12/numbers.txt | poor views, wide and phone: bluff 6 to 1 and 8 to 1, creek 28 to 11 and 36 to 27, river 14 to 13 and 18 to 18, pool 12 to 8 and 17 to 14 |
| 12 | No console errors or warnings on five levels | PASS | proofs/r4trail-12/numbers.txt | |
| 13 | Rock climb, treats, bowl, bench, swing, crossing lamps and walk still work | PASS | proofs/r4trail-12/numbers.txt | |
| 14 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The trail has no free walk, so it has no limit test.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.
- The planned cost run of 60 rounds was stopped early, see numbers.txt.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost and the old looks. Dogs were put down at the picture spots by script.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
