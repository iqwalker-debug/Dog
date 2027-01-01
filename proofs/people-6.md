# Proof report: summer people, sixth pass

Commit: 09c3d2213f127f39771473b36ff0ff04a7fd087e
Date: 2026-12-29
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-6/build.log | |
| 2 | The seated wave leaves the face free | PASS | proofs/people-6/before-after.jpg, proofs/people-6/studio.jpg | at 7 m and 2 m on the trail, and from three sides on plain ground |
| 3 | Folds have smooth edges | PASS | proofs/people-6/before-after.jpg | by eye at 2 m |
| 4 | Shoulders are round | FAIL | proofs/people-6/studio.jpg | they slope now and the box corner is gone, but the striped shirt still shows a slight corner |
| 5 | No page errors on five levels | PASS | proofs/people-6/errors.txt | |
| 6 | Cost within 2 % of 5ecf610 in five levels | PASS | proofs/people-6/cost.txt | together with the trees; an estimate |
| 7 | Golden and paint looks unchanged | PASS | proofs/people-6/old-looks.jpg | by eye, trail, with both commits, against two captures of the base; the dogs are caught in other steps of the walk |
| 8 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- The upper row of before-after.jpg is from the fifth pass, before the new trail planting. studio.jpg was taken before one last paint change (where the white chest band of the blue shirt ends).
- The hiker (blue shirt) has no 7 m picture: a shelter board stood before the test camera.
- Portrait shape for the people; walking from all sides was not photographed again.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo.
