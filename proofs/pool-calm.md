# Proof report: calm bed, lit lawn, foam and rock garden at the swimming hole

Commit: 8283d327ca5b59540475478e1a18e48add193be3
Date: 2026-12-30
Checked by: Claude (builder r4dogs), https://claude.ai/code/session_01RTjLHdcyrtB5XnsKsGpLsP

The work is in 8283d327ca5b59540475478e1a18e48add193be3. The later commit deaeb48b6fad016939f5e94101a76de5648b5438 changes only `src/people.js`, which this level does not use; build, console and old looks were run again on it. Base for comparison: 2f97a79.

## Claims
| # | Claim | Status | Evidence | Notes |
|---|-------|--------|----------|-------|
| 1 | `npm run build` passes | PASS | proofs/pool-calm/build.log | |
| 2 | The dog reads on calm pale sand at the start and at the banks | PASS | proofs/pool-calm/before-after.jpg, proofs/pool-calm/phone.jpg | by eye; 1280x720: left before, right after; phone: top before, bottom after |
| 3 | The dog reads as well in the middle of the pool | FAIL | proofs/pool-calm/phone.jpg | glitter flecks cross its legs, brown plates begin close by |
| 4 | The south lawn is lit | PASS | proofs/pool-calm/before-after.jpg | rows 3 and 6, by eye; from the far beach (row 7) it still looks fairly dark |
| 5 | Broken white foam follows the shore | PASS | proofs/pool-calm/before-after.jpg | rows 1 and 3, by eye; thin farther off |
| 6 | The garden above the wall has large pale rocks and flowers in drifts | PASS | proofs/pool-calm/before-after.jpg | row 5, by eye; the side toward the viewer is grey, because the sun stands behind it |
| 7 | The dog is not more hidden than before | PASS | proofs/pool-calm/hidden.txt | 36 views each. 640x360: mean .776 to .772, worst .411 to .423, under half 1 to 2. 390x844: .739 to .739, .439 to .459, 1 to 1. The changes lie within the scatter of repeated runs |
| 8 | No page errors | PASS | proofs/pool-calm/counts-errors.txt | trail and swimming hole at three sizes |
| 9 | Cost at most +2 %, upper end of the 95 % interval | PASS | proofs/pool-calm/cost.txt | mean -1.8 %, upper end +0.9 %, 18 runs each; draw calls 147.5 to 141, triangles +2.4 % |
| 10 | Golden and paint looks unchanged | PASS | proofs/pool-calm/old-looks.jpg | trail and swimming hole, by eye; columns: base, base again, new |
| 11 | Matches Ian's photos | NOT_RUN | | Ian's judgment; those pictures may not be stored here |

## Skipped
- 60 fps on a phone or laptop: no such GPU in the cloud container.
- Golden and paint in the other three levels: they use none of the changed files.

## Mocks and stand-ins
- Headless Chromium with software rendering; for the pictures the player was set down at each place.
