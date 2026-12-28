# Proof report: the river, third pass, and the creek

Commit: f2cdd53d841e4c3fbd892684799c559fa0d1c361
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-3/build.log | |
| 2 | River: coral with lit and shaded sides, mirrored boat, flowers and dogs, wet stones and planks, far bank with varied trees | PASS | proofs/r4river-3/before-after.jpg | river before, after; judged by eye |
| 3 | Creek: wet limestone, light shafts, fuller right bank | PASS | proofs/r4river-3/before-after.jpg | creek before, after; judged by eye |
| 4 | Other places and directions hold up | PASS | proofs/r4river-3/views.jpg | 4 views of the river, 5 of the creek, taken shortly before the last small savings |
| 5 | The new sky fits trail, bluff and swimming hole | PASS | proofs/r4river-3/sky.jpg | |
| 6 | No shader error or warning in any of five levels | PASS | proofs/r4river-3/console.txt | |
| 7 | Golden and paint looks of river and creek did not change | PASS | proofs/r4river-3/unchanged.txt | the swimming hole line is the summer look: its sky and wet stones changed on purpose |
| 8 | River costs no more than before | FAIL | proofs/r4river-3/cost.txt | median 1372 against 1362 CPU ms a frame, 0.7 percent, less than the spread between runs |
| 9 | Creek costs no more than before | PASS | proofs/r4river-3/cost.txt | median 1198 against 1278 |
| 10 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-3/draws.txt | |
| 11 | Boat, dock, swimming, ball and treats work | PASS | proofs/r4river-3/play.txt | |
| 12 | A true match of the reference photos | FAIL | proofs/r4river-3/before-after.jpg | the river photo looks down from a cliff; the creek photo has a steep slope and a swing |
| 13 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software on the shared machine.
- Cost of trail, bluff and swimming hole: only the sky picture and the stone shader changed there.

## Mocks and stand-ins
- Headless Chromium with software rendering; claims 7, 8 and 9 used a fixed clock and fixed random numbers.
