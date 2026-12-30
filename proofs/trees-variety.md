# Proof report: tree variety

Commit: 501cca690adfaf0ec528df1a100ce64892d5d45a
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/trees-variety/build.log | |
| 2 | Far rows and the creek mix silhouettes and heights, and undergrowth covers most stem feet | PASS | proofs/trees-variety/before-after.jpg | by eye, eight pairs, before left and after right |
| 3 | Spruces are less dense and dark | PASS | proofs/trees-variety/before-after.jpg | by eye; tiers and gaps now |
| 4 | Every tree is open and free of repeats | FAIL | proofs/trees-variety/before-after.jpg, proofs/trees-variety/1920x1080.jpg | the big creek spruce is still a dark cone from its shaded side; the bluff's far wood is still an even wall of green; few vines can be seen at play distance |
| 5 | The dog stays in view and no tree blocks the camera | PASS | proofs/trees-variety/1920x1080.jpg, proofs/trees-variety/portrait.jpg | by eye at 15 and 16 fixed places; no walk was tested |
| 6 | Cost within 2 % of af5ad96 in five levels | PASS | proofs/trees-variety/cost.txt | with the people commit on top; mean -4.5 to +0.3 %, single runs scatter by more than 2 %, so an estimate |
| 7 | No console errors in five levels at three sizes | PASS | proofs/trees-variety/counts-errors.txt | |
| 8 | No more triangles | FAIL | proofs/trees-variety/counts-errors.txt | 1 to 2 % more, people included; the pool gave 165.5, 165.5 and 129.5 calls in three starts of the new build and 129.5 in three starts of the old one; the cause was not found |
| 9 | Golden and paint looks unchanged | PASS | proofs/trees-variety/old-looks.jpg | trail only, by eye, two captures of the base and one new |
| 10 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- Golden and paint in the other four levels.

## Mocks and stand-ins
- Headless Chromium with software rendering; the player was set down at each place, with fixed random numbers.
