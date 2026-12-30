# Proof report: dense meadows from the lens out, tiny far, cloud shade aslant

Commit: a4edf82d5aab3216daadd000d33036ca282337cb
Date: 2026-12-30
Checked by: Claude (builder r4trail), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

This replaces the report on 2c10486, whose quiet slopes were poorer than the project branch and were not merged.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4trail-12/build.log | |
| 2 | At 1920x1080 the start view and the play views of bluff, creek and trail are at least as rich in flowers as d23f81d | PASS | proofs/r4trail-12/bluff.jpg, proofs/r4trail-12/creek.jpg, proofs/r4trail-12/trail.jpg | left d23f81d, right new; by eye. Third row of the bluff is level, not richer; the others are richer |
| 3 | The same at 390x844 | FAIL | proofs/r4trail-12/bluff-phone.jpg, proofs/r4trail-12/creek-phone.jpg, proofs/r4trail-12/trail-phone.jpg | top d23f81d, bottom new. One exception: second picture of the bluff has lost the pink bank below the dog, where plants now stand low; more flowers in the middle ground |
| 4 | No combed furrows on the slopes | PASS | proofs/r4trail-12/bluff.jpg | by eye |
| 5 | The start views are lit for the first 60 seconds | PASS | proofs/r4trail-12/first-two-minutes.jpg | cloud clock set to 0, 15, 30, 60, 120 s |
| 6 | The cliff keeps its warm colour in the shade | PASS | proofs/r4trail-12/bluff.jpg, proofs/r4trail-12/first-two-minutes.jpg | by eye |
| 7 | At the limits the dog is seen as well as in d23f81d or better, both screen shapes | PASS | proofs/r4trail-12/numbers.txt | poor views, wide and phone: bluff 3 to 1 and 5 to 1, creek 4 to 3 and 18 to 8, river 10 to 10 and 13 to 13, pool 4 to 3 and 6 to 3 |
| 8 | Cost at most +2% against d23f81d on all five levels | PASS | proofs/r4trail-12/numbers.txt | by medians and by the least of each start; the scatter is wide, see there |
| 9 | Golden and paint looks unchanged | PASS | proofs/r4trail-12/numbers.txt | 0 pixels differ on all five levels |
| 10 | River and swimming hole keep their composition | PASS | proofs/r4trail-12/river-pool.jpg | they share the shader |
| 11 | No console errors or warnings on five levels | PASS | proofs/r4trail-12/numbers.txt | |
| 12 | Rock climb, treats, bowl, bench, swing, crossing lamps and walk still work | PASS | proofs/r4trail-12/numbers.txt | |
| 13 | 60 fps on real GPUs | NOT_RUN | | none in the container |

## Skipped
- 3840x2160 screenshots: too slow on the software GPU.
- The trail has no free walk, so it has no limit test.
- The photos are not in this repo by the owner's rule; the comparison beside them was made outside it.

## Mocks and stand-ins
- Headless Chromium with SwiftShader; fixed clock and seeded random for cost and the old looks. Dogs were put down at the play spots by script; the start views are untouched.
- The pictures of creek and trail come from 110cb58; the later commit changes src/levels/bluff.js only.
- Cost is processor time of the software GPU, measured while other programs ran on the machine.
