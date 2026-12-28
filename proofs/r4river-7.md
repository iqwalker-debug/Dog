# Proof report: river and creek, grass that closes over the ground

Commit: 343e613f5334f28f704723ba1c968dd5f2e7fb33
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-7/build.log | |
| 2 | River banks: no smooth bare ground between the tufts | PASS | proofs/r4river-7/river-banks.jpg | before left, after right; judged by eye |
| 3 | Creek banks: the same | PASS | proofs/r4river-7/creek-banks.jpg | thin patches remain on the upper bank, but on painted grass |
| 4 | River foam is thin broken lines, not a lattice | PASS | proofs/r4river-7/foam.jpg | |
| 5 | The pale chip behind the river's start is gone | PASS | proofs/r4river-7/chip.jpg | in the view where it was found |
| 6 | Grass fills in gradually while running, no sudden bed | PASS | proofs/r4river-7/walk.jpg | consecutive frames; river in proofs/r4river-7/run-river.jpg (before the last creek-only change), turning in proofs/r4river-7/turn.jpg |
| 7 | Holds at 590x988 | PASS | proofs/r4river-7/upright.jpg | rows: river before, after, creek before, after |
| 8 | Cost at most +5 % per level | PASS | proofs/r4river-7/cost.txt | medians: creek 1010 against 1032, river 1018 against 1026; single runs spread by 10 % or more |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-7/draws.txt | |
| 10 | No shader error or warning in any of five levels | PASS | proofs/r4river-7/console.txt | |
| 11 | Golden and paint looks did not change | PASS | proofs/r4river-7/unchanged.txt | river and creek, no pixel differs |
| 12 | Trail, bluff and swimming hole did not change | PASS | proofs/r4river-7/unchanged.txt | first run differed on two of them; repeats show it is loading order |
| 13 | Boat, dock, swimming, ball, treats and boathouse steps work | PASS | proofs/r4river-7/play.txt | |
| 14 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software. The comparison beside the target photos is kept out of the repo, because the photos may not be copied into it.

## Mocks and stand-ins
- Headless Chromium with software rendering; for claims 6, 8, 11 and 12 a fixed clock and fixed random numbers.
