# Proof report: swimming hole, play views

Commit: e33e9195b368f4e985eb423fd983c9da165756cc
Date: 2026-12-28
Checked by: Claude agent, https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/swimhole-play/build.log | |
| 2 | The bare mound and the cyan triangles are gone | PASS | proofs/swimhole-play/before-after.jpg | top: the reviewer's shots, below the line: now, near the same spots, not the same camera |
| 3 | Steep pool sides show rock, the reef lies only on the flat bed | PASS | proofs/swimhole-play/before-after.jpg | second picture of each half |
| 4 | Woods readable, with light patches, in 18 play views | PASS | proofs/swimhole-play/views.jpg | judged by eye by the agent that built it; the east woods (left column of row 6, right of row 5) stay the darkest |
| 5 | No regular ripples in the sand | PASS | proofs/swimhole-play/views.jpg | row 4, right |
| 6 | Swimming, climbing out both sides, splash key, stop at the lip | PASS | proofs/swimhole-play/play.txt | real keys |
| 7 | The start view on a phone-shaped window holds | PASS | proofs/swimhole-play/phone.jpg | 590x988 |
| 8 | At most 5% dearer than the original build | PASS | proofs/swimhole-play/cost.txt | 1157 to 1112 ms; 12% dearer than the speed pass (996); single runs scatter by 15% |
| 9 | Under 250 draw calls and 700k triangles | PASS | proofs/swimhole-play/cost.txt | 5 views, worst 165 and 245k |
| 10 | Golden and paint looks unchanged | PASS | proofs/swimhole-play/pixels.txt | swimming hole, 2 window sizes |
| 11 | No console errors, 5 levels in 3 looks | PASS | proofs/swimhole-play/console.txt | |
| 12 | A new score from the independent reviewer | NOT_RUN | | the reviewer has not played this build |
| 13 | 60 fps on a real phone or MacBook | NOT_RUN | | no such device here |

## Skipped
- The capture at 3840x2160.

## Mocks and stand-ins
- Headless Chromium with software rendering; the 18 views are set by `__game.go` with a faked clock, at 960x540.
