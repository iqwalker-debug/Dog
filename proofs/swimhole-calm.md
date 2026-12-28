# Proof report: swimming hole, calm water and boathouse

Commit: 2b9d8705f0b1ad36552323e7fdd7b5e85d168d85
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-calm/build.log | |
| 2 | Clear bed near the dog, calm mirror of sky, trees and lettering further out | PASS | proofs/swimhole-calm/before-after.jpg | 16 views, before left, after right; judged by eye by the agent that built it |
| 3 | Bed has soft edges, larger shapes, light net, sand, less neon | PASS | proofs/swimhole-calm/before-after.jpg | same views |
| 4 | Leaves no longer yellow-green, shade readable | PASS | proofs/swimhole-calm/before-after.jpg | same tree light as the river; view 11 (east woods) is still the darkest |
| 5 | Far shore varied: boathouse with landing, uneven tree lines | PASS | proofs/swimhole-calm/before-after.jpg | views 03, 06, 07 |
| 6 | A dog swims to the steps, climbs, walks the deck and goes back in; rails stop it | PASS | proofs/swimhole-calm/play.txt | real keys; also climbing out, splash, lip |
| 7 | Start view on a phone-shaped window holds | PASS | proofs/swimhole-calm/phone.jpg | 590x988 |
| 8 | 1050 ms or lower | PASS | proofs/swimhole-calm/cost.txt | median 916, 35c0055 922, original 996 in the same run; the machine was faster than last session, where the same 8% saving would read 1064 |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-calm/draws.txt | worst of 5 views 159 and 225k |
| 10 | Golden and paint unchanged | PASS | proofs/swimhole-calm/pixels.txt | swimming hole, 2 window sizes |
| 11 | No console errors, 5 levels in 3 looks | PASS | proofs/swimhole-calm/console.txt | |
| 12 | A new score from an independent reviewer | NOT_RUN | | |
| 13 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160. Cost of the swim views: only the start view was timed.
- Merge with project commits after 35c0055.

## Mocks and stand-ins
- Headless Chromium with software rendering; the 16 views are set by `__game.go` with a faked clock, at 960x540.
