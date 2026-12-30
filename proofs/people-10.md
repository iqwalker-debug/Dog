# Proof report: summer people, tenth pass

Commit: deaeb48b6fad016939f5e94101a76de5648b5438
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 8283d327ca5b59540475478e1a18e48add193be3 and deaeb48b6fad016939f5e94101a76de5648b5438. Base for comparison: 2f97a79.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/people-10/build.log | |
| 2 | The orange strap has no teeth at a raised arm | PASS | proofs/people-10/before-after.jpg, proofs/people-10/studio.jpg | by eye; rows 1 and 3 before, 2 and 4 after |
| 3 | The striped shirt has no kink at the armpit | PASS | proofs/people-10/before-after.jpg, proofs/people-10/studio.jpg | by eye, front and back; under the arm the stripes end in a seam, with a small white patch |
| 4 | Hair ends do not break into dots at about 5 m | PASS | proofs/people-10/hair-ends.jpg, proofs/people-10/motion.jpg | by eye in six walking frames, 640 lines high; first row 8283d32, second row this commit; a single bright pixel is left at a few tips |
| 5 | Yellow and white shirts show two or three large folds in full sun | PASS | proofs/people-10/studio.jpg | by eye on the plain ground |
| 6 | The same folds read in the game | FAIL | proofs/people-10/before-after.jpg | faint on the white blouse; the yellow shirt was not caught in the game pictures |
| 7 | White cloth is neutral in cloud shade | PASS | proofs/people-10/before-after.jpg | by eye, in the shed's shade and the meadow; it leans slightly warm |
| 8 | Wave and walk do not stretch the body | PASS | proofs/people-10/motion.jpg | six frames of each, by eye |
| 9 | No page errors on trail and swimming hole at three sizes | PASS | proofs/people-10/counts-errors.txt | bluff, creek and river checked at one size, at 8283d32 |
| 10 | Cost at most +2 % on the trail, upper end of the 95 % interval | FAIL | proofs/people-10/cost.txt | not shown: mean -1.3 %, upper end +3.9 %, 18 runs each; draw calls and triangles are the same |
| 11 | Golden and paint looks unchanged | PASS | proofs/people-10/old-looks.jpg | trail and swimming hole, by eye; columns: base, base again, new |
| 12 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- Golden and paint in the other three levels: people stand only on the trail.
- 60 fps on a phone or laptop: no such GPU in the cloud container.

## Mocks and stand-ins
- Headless Chromium with software rendering. The plain-ground pictures come from a throwaway studio page that is not in the repo.
