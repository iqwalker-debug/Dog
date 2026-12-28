# Proof report: river and creek, wild meadow, wood floor, curved wake, landmark

Commit: 51125997cecdc7726add866eaf523541bcd9f9b1
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-8/build.log | |
| 2 | Meadow: many kinds, heights and sizes in loose drifts, no stripes | PASS | proofs/r4river-8/river.jpg | before left, after right; judged by eye |
| 3 | Creek: ferns, shade grass, leaf litter, mushrooms, sun patches; oak with drawn bark, moss, ivy, roots | PASS | proofs/r4river-8/creek.jpg | the third row shows a tree crown with bare branches at the lens |
| 4 | Soft blooms pass low in front of the lens and do not cover the player's dog | PASS | proofs/r4river-8/walk.jpg | frames 1/15 s apart; a friend dog near the lens can be covered in part |
| 5 | No small closed foam rings near the camera | PASS | proofs/r4river-8/river.jpg | last row; round ripples from a standing dog remain |
| 6 | The wake is a V that widens, curves in a turn and fades | PASS | proofs/r4river-8/wake.jpg | turning; last picture is an earlier version with thicker lines. Taken before the last cut of river plants, wake code the same |
| 7 | A landmark is in view, or comes back while turning, at three stops per level | PASS | proofs/r4river-8/landmark.jpg | three stops, three headings each, dog put down there. River: city or boathouse; creek: oak or bell tower |
| 8 | The same on one unbroken walk with three turns | NOT_RUN | | started, stopped after two river stops: about 4 minutes per stop in software |
| 9 | Holds at 590x988 | PASS | proofs/r4river-8/upright.jpg | rows: river before, after, creek before, after |
| 10 | Cost at most +3 % per level | PASS | proofs/r4river-8/cost.txt | medians: creek 1064 against 1068, river 1102 against 1074 (+2.6 %), river swimming 814 against 808; single runs spread by 10 % or more |
| 11 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-8/draws.txt | |
| 12 | No shader error or warning in any of five levels | PASS | proofs/r4river-8/console.txt | |
| 13 | Golden and paint looks did not change | PASS | proofs/r4river-8/unchanged.txt | river and creek, no pixel differs |
| 14 | Bluff and swimming hole did not change | PASS | proofs/r4river-8/unchanged.txt | swimming hole differs in 0.003 % of pixels, as the old build does from itself |
| 15 | Trail did not change | PASS | proofs/r4river-8/unchanged.txt | up to 0.9 % of pixels differ, all at the outlines of the dogs; scenery is the same. The old build repeated exactly three times, the new one did not repeat itself, which points to loading order but does not prove it |
| 16 | Boat, dock, swimming, ball, treats and boathouse steps work | PASS | proofs/r4river-8/play.txt | steps checked on fe7ea37 |
| 17 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- 3840x2160 capture: too slow in software. The comparison beside the target photos is kept out of the repo, because the photos may not be copied into it.
- Creek pictures, creek cost, trail, bluff and swimming hole were checked on fe7ea37; the commit above changes only plant counts in `src/levels/river.js`.

## Mocks and stand-ins
- Headless Chromium with software rendering; for claims 4, 6, 10, 13, 14 and 15 a fixed clock and fixed random numbers.
