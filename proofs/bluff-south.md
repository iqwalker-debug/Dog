# Proof report: the bluff's south wood

Commit: 100b6b03deda668e18c70fbba032081e98392cc5
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 1c6f420675442a579c6f4db100fc9dd5a1746c67, ea8ea393341922e5ac3d28f08dc67458651a88ff and e7afe13242791b2df6c49bc65b5afd44f6c8e6a5. Checks ran on 100b6b03deda668e18c70fbba032081e98392cc5, which adds only people. Base for comparison: e8ee187.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/bluff-south/build.log | |
| 2 | The south wood has depth layers and sky gaps | PASS | proofs/bluff-south/before-after.jpg | first three rows, by eye, before left and after right; no light beams there, because the sun is behind the viewer |
| 3 | The west, north-west and east views did not change | PASS | proofs/bluff-south/before-after.jpg | last three rows, by eye |
| 4 | At most 160 draw calls | PASS | proofs/bluff-south/counts-errors.txt | 163 to 156, at the start view, over four frames |
| 5 | Only rows that nobody sees were removed | PASS | proofs/bluff-south/seen.txt | at most .024 % of the page from any of 160 places |
| 6 | The dog stays in view at the fixed places | PASS | proofs/bluff-south/1920x1080.jpg, proofs/bluff-south/portrait.jpg | by eye; no walk was tested |
| 7 | Cost at most +1 % on the bluff | FAIL | proofs/bluff-south/cost.txt | not shown: mean +0.1 %, but median +3.3 % and standard error 2.1 %, 30 runs each; other jobs shared the machine |
| 8 | Creek, river and swimming hole cost the same | PASS | proofs/bluff-south/counts-errors.txt, proofs/bluff-south/cost.txt | the change touches no file they use, and draw calls and triangles are identical; the measured +3.0, -3.6 and -0.5 % show the scatter of this method |
| 9 | No console errors in five levels at three sizes | PASS | proofs/bluff-south/counts-errors.txt | |
| 10 | Golden and paint looks unchanged | PASS | proofs/bluff-south/old-looks.jpg | trail and bluff, by eye; columns: base, base again, new |
| 11 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- Golden and paint in the other three levels.

## Mocks and stand-ins
- Headless Chromium with software rendering; the player was set down at each place, with fixed random numbers.
