# Proof report: tree crowns

Commit: cb2bb8418633c2be052f92146a52fcdd456011c4
Date: 2026-12-29
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/trees-crowns/build.log | |
| 2 | Crowns show limbs, sky holes and lit clumps in all five levels, near, middle and far | PASS | proofs/trees-crowns/before-after.jpg | by eye, 14 pairs, before left and after right |
| 3 | Every tree is open and light | FAIL | proofs/trees-crowns/before-after.jpg | spruces are still dense dark cones, and the wood seen from its shaded side (river east) is still dark behind the lit bush |
| 4 | No more triangles or draw calls | PASS | proofs/trees-crowns/counts-errors.txt | calls equal; triangles 3 to 8 % lower in each level |
| 5 | Cost within 2 % of 5ecf610 in five levels | PASS | proofs/trees-crowns/cost.txt | measured with the people commit on top; six runs each side, noisy, so an estimate |
| 6 | No console errors on five levels, both screen shapes | PASS | proofs/trees-crowns/counts-errors.txt | |
| 7 | Both screen shapes look right | PASS | proofs/trees-crowns/portrait.jpg | by eye |
| 8 | The dog stays visible under trees | PASS | proofs/trees-crowns/before-after.jpg, proofs/trees-crowns/portrait.jpg | by eye at these places; the hooks in `src/sight.js` are untouched; limits were not measured by script |
| 9 | Golden and paint looks unchanged | PASS | proofs/trees-crowns/old-looks.jpg | trail, against two captures of the base |
| 10 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- Overdraw was not measured by itself: near trees have fewer leaf cards, and claim 5 includes it.

## Mocks and stand-ins
- Headless Chromium with software rendering; the player was set down at each place, with fixed random numbers.
