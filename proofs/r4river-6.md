# Proof report: motion check of five levels, boathouse landing

Commit: 1ab9c24371f5ae656676fdcfbe7baf2ac02897b4
Date: 2026-12-28
Checked by: Claude Code agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/r4river-6/build.log | |
| 2 | Creek light beams no longer fill the page and go out in 3 frames | PASS | proofs/r4river-6/beams.jpg | five consecutive frames, before and after |
| 3 | The sun's star swells and fades when leaves cross it | PASS | proofs/r4river-6/sun.jpg | |
| 4 | Flower beds no longer pop in all at once | PASS | proofs/r4river-6/flowers.jpg | seen on the bluff; the code is shared by all levels |
| 5 | Lone bright dots in the grass are gone | PASS | proofs/r4river-6/dots.jpg | |
| 6 | Far tree cards no longer show a straight sliding seam | PASS | proofs/r4river-6/seam.jpg | every sixth frame |
| 7 | The pale strip behind the river's start is closed | FAIL | proofs/r4river-6/behind-start.jpg | closed but for one small chip behind a gold tree |
| 8 | Player and friends climb the boathouse steps and the player comes back down | PASS | proofs/r4river-6/landing.txt | pictures in proofs/r4river-6/landing.jpg; the first treat lies on the deck, picking it up was not tested |
| 9 | At 590x988 the dog is framed and no text overlaps, 4 views in each of 5 levels | PASS | proofs/r4river-6/upright.jpg | judged by eye |
| 10 | No shader error or warning in any of five levels | PASS | proofs/r4river-6/console.txt | |
| 11 | Golden and paint looks did not change | PASS | proofs/r4river-6/unchanged.txt | river, creek golden, trail golden; no pixel differs |
| 12 | River and creek cost no more than before | PASS | proofs/r4river-6/cost.txt | medians: creek 1068 against 1116, river 1010 against 1006; both inside the spread of a busy machine |
| 13 | Under 250 draw calls and 700k triangles | PASS | proofs/r4river-6/draws.txt | creek has 50k triangles more than before in this count |
| 14 | Boat, dock, swimming, ball and treats work | PASS | proofs/r4river-6/play.txt | |
| 15 | A friend near the camera on the bluff no longer jumps into view | FAIL | proofs/r4river-6/bluff-friend.jpg | near (20, 8); its ground position does not jump, so the cause is in its pose or drawing; not traced, dog files belong to another agent |
| 16 | 60 fps on the MacBook or a phone | NOT_RUN | | no real GPU here |

## Skipped
- The slow turn was checked on river, creek and bluff only: trail and swimming hole have no way to set the heading from a script.
- Claims 11 and 14 and the river and creek columns of claim 9 are from the build before the last change, which only altered summer flower and grass distances in `flora.js`; the other columns of claim 9 are from an earlier build of this pass.
- Cost of trail, bluff and swimming hole was not timed on the final build. 3840x2160 capture: too slow in software.

## Mocks and stand-ins
- Headless Chromium with software rendering, a fixed clock of 1/30 s and fixed random numbers.
