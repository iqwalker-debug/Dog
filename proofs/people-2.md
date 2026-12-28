# Proof report: summer people, second pass

Commit: ef476573c9e63d0ff140f885e24c9a9bb33940cf
Date: 2026-12-28
Checked by: Claude (builder r4people), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-2/build.log | |
| 2 | Loose wind-blown locks break the outline of both short-haired adults | PASS | proofs/people-2/close.jpg, proofs/people-2/trail-phone.jpg | the windward side stays smooth |
| 3 | From behind, the yellow shirt shows a yoke seam, folds, rolled sleeves and a blown hem in the game | PASS | proofs/people-2/trail-phone.jpg, proofs/people-2/trail-wide.jpg | V camera |
| 4 | Finer eyes with highlight and lashes, nose shadow, softer cheeks | PASS | proofs/people-2/close.jpg | |
| 5 | The skirt leans and swings while walking; no leg shows through | PASS | proofs/people-2/walk.jpg | four moments of one walk |
| 6 | Planted feet do not slide | PASS | proofs/people-2/foot-slide.txt | |
| 7 | Under 6,000 triangles each, picture under 300 KB | PASS | proofs/people-2/cost.txt | 5,657, 5,480 and 5,667; 283 KB |
| 8 | At most 5% more software-GPU time than 277de56 | PASS | proofs/people-2/cost.txt | median of nine runs each: 1062 before, 1053 after; single runs spread by 20% |
| 9 | Matches Ian's photos and the key art | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Golden and paint were not captured again: this pass changed only files the summer look loads.
- 60 fps on a phone: no phone GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. Claims 2, 4, 5 and 6 also used a throwaway studio page that is not in the repo.
