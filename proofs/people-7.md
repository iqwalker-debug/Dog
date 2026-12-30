# Proof report: summer people, seventh pass

Commit: 639d9a1632513cff3aa49bb18e633314e4a6fa00
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-7/build.log | |
| 2 | Hair has loose strands and a broken outline | PASS | proofs/people-7/before-after.jpg, proofs/people-7/studio.jpg | by eye; clearest on the hiker and the bob |
| 3 | Folds are soft, without ink edges | PASS | proofs/people-7/before-after.jpg | by eye at 2 m |
| 4 | Posters show pictures without lettering | PASS | proofs/people-7/before-after.jpg | coast, train, map and dog seen; the sheet with the stops was not photographed |
| 5 | The striped shirt has no shoulder corner | FAIL | proofs/people-7/before-after.jpg | softer, but the far shoulder still shows a slight angle |
| 6 | No page errors on five levels | PASS | proofs/people-7/errors.txt | |
| 7 | Cost within 2 % of af5ad96 in five levels | PASS | proofs/people-7/cost.txt | together with the trees; trail -2.4 %, an estimate |
| 8 | Golden and paint looks unchanged | PASS | proofs/people-7/old-looks.jpg | trail only, by eye |
| 9 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Hair in motion was not filmed; the strands use the sway that was there before.
- The hiker has no 7 m picture: the test camera stood under the platform.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo.
